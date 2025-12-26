import { writeFile, readFile, access, mkdir } from 'fs/promises';
import { dirname, join } from 'path';
import { homedir } from 'os';
import { logger } from '../utils/logger.js';
export class CookieManager {
    cookieFilePath;
    constructor() {
        const dataPath = this.getDataPath();
        this.cookieFilePath = join(dataPath, 'telegram_cookies.json');
    }
    getDataPath() {
        if (process.env.TELEGRAM_DATA_PATH) {
            return process.env.TELEGRAM_DATA_PATH;
        }
        const platform = process.platform;
        const home = homedir();
        if (platform === 'win32') {
            return join(home, 'AppData', 'Roaming', 'telegram-mcp-data');
        }
        else if (platform === 'darwin') {
            return join(home, 'Library', 'Application Support', 'telegram-mcp-data');
        }
        else {
            return join(home, '.config', 'telegram-mcp-data');
        }
    }
    async saveCookies(page) {
        try {
            const currentUrl = page.url();
            logger.debug(`Getting cookies from URL: ${currentUrl}`);
            let allCookies = [];
            const pageCookies = await page.cookies();
            allCookies = [...pageCookies];
            try {
                const cookiesFromAllUrls = await page.cookies('https://web.telegram.org', 'https://telegram.org');
                allCookies = [...allCookies, ...cookiesFromAllUrls];
            }
            catch {
            }
            const uniqueCookies = Array.from(new Map(allCookies.map(c => [`${c.name}-${c.domain}`, c])).values());
            logger.info(`Found ${uniqueCookies.length} total cookies`);
            await mkdir(dirname(this.cookieFilePath), { recursive: true });
            try {
                const authData = await page.evaluate(() => {
                    const data = {};
                    for (let i = 0; i < localStorage.length; i++) {
                        const key = localStorage.key(i);
                        if (key) {
                            data[key] = localStorage.getItem(key);
                        }
                    }
                    data._indexedDB = 'Check browser DevTools for IndexedDB data';
                    const sessionData = {};
                    for (let i = 0; i < sessionStorage.length; i++) {
                        const key = sessionStorage.key(i);
                        if (key) {
                            sessionData[key] = sessionStorage.getItem(key) || '';
                        }
                    }
                    if (Object.keys(sessionData).length > 0) {
                        data._sessionStorage = sessionData;
                    }
                    return data;
                });
                if (Object.keys(authData).length > 0) {
                    const authPath = this.cookieFilePath.replace('telegram_cookies.json', 'telegram_auth_data.json');
                    await writeFile(authPath, JSON.stringify(authData, null, 2), 'utf8');
                    logger.info(`✅ Saved auth data with ${Object.keys(authData).length} items to ${authPath}`);
                    const localStoragePath = this.cookieFilePath.replace('.json', '_localStorage.json');
                    await writeFile(localStoragePath, JSON.stringify(authData, null, 2), 'utf8');
                }
            }
            catch (error) {
                logger.error('Could not save auth data:', error);
            }
            await writeFile(this.cookieFilePath, JSON.stringify(uniqueCookies, null, 2), 'utf8');
            if (uniqueCookies.length === 0) {
                logger.warn('⚠️ No cookies found - Telegram Web K uses localStorage/IndexedDB for auth');
                logger.info('✅ Authentication data has been saved in auth_data.json');
            }
        }
        catch (error) {
            logger.error('Failed to save auth data:', error);
            throw error;
        }
    }
    async loadCookies(page) {
        try {
            await access(this.cookieFilePath);
            const cookieData = await readFile(this.cookieFilePath, 'utf8');
            const cookies = JSON.parse(cookieData);
            for (const cookie of cookies) {
                try {
                    await page.setCookie(cookie);
                }
                catch (error) {
                    logger.debug(`Failed to set cookie ${cookie.name}:`, error);
                }
            }
            logger.info(`Loaded ${cookies.length} cookies from ${this.cookieFilePath}`);
            try {
                const localStoragePath = this.cookieFilePath.replace('.json', '_localStorage.json');
                await access(localStoragePath);
                const localStorageData = await readFile(localStoragePath, 'utf8');
                const localStorage = JSON.parse(localStorageData);
                await page.evaluate((data) => {
                    Object.entries(data).forEach(([key, value]) => {
                        try {
                            localStorage.setItem(key, value);
                        }
                        catch (e) {
                            console.error('Failed to set localStorage item:', key, e);
                        }
                    });
                }, localStorage);
                logger.info(`Loaded localStorage data with ${Object.keys(localStorage).length} items`);
            }
            catch {
                logger.debug('No localStorage data found');
            }
            return true;
        }
        catch (error) {
            logger.info('No existing cookies found or failed to load');
            return false;
        }
    }
    async clearCookies() {
        let clearedAny = false;
        try {
            await access(this.cookieFilePath);
            await writeFile(this.cookieFilePath, '[]', 'utf8');
            clearedAny = true;
        }
        catch {
        }
        const authPath = this.cookieFilePath.replace('telegram_cookies.json', 'telegram_auth_data.json');
        try {
            await access(authPath);
            await writeFile(authPath, '{}', 'utf8');
            clearedAny = true;
        }
        catch {
        }
        const localStoragePath = this.cookieFilePath.replace('.json', '_localStorage.json');
        try {
            await access(localStoragePath);
            await writeFile(localStoragePath, '{}', 'utf8');
            clearedAny = true;
        }
        catch {
        }
        if (clearedAny) {
            logger.info('Cleared stored authentication data');
        }
        else {
            logger.info('No authentication data to clear');
        }
    }
    async hasCookies() {
        try {
            const authPath = this.cookieFilePath.replace('telegram_cookies.json', 'telegram_auth_data.json');
            logger.debug(`Checking auth path: ${authPath}`);
            try {
                await access(authPath);
                const authData = await readFile(authPath, 'utf8');
                const auth = JSON.parse(authData);
                if (Object.keys(auth).length > 0) {
                    logger.info(`Found auth_data.json with ${Object.keys(auth).length} keys`);
                    return true;
                }
            }
            catch (error) {
                logger.debug(`Auth file check failed: ${error}`);
            }
            await access(this.cookieFilePath);
            const cookieData = await readFile(this.cookieFilePath, 'utf8');
            const cookies = JSON.parse(cookieData);
            if (Array.isArray(cookies) && cookies.length === 0) {
                const localStoragePath = this.cookieFilePath.replace('.json', '_localStorage.json');
                try {
                    await access(localStoragePath);
                    const lsData = await readFile(localStoragePath, 'utf8');
                    const localStorage = JSON.parse(lsData);
                    return Object.keys(localStorage).length > 0;
                }
                catch {
                }
            }
            return Array.isArray(cookies) && cookies.length > 0;
        }
        catch {
            return false;
        }
    }
}
//# sourceMappingURL=cookie-manager.js.map