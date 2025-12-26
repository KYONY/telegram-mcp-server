import { BrowserManager } from '../scraper/browser-manager.js';
import { CookieManager } from './cookie-manager.js';
import { logger } from '../utils/logger.js';
export class TelegramAuth {
    browserManager;
    cookieManager;
    constructor() {
        this.browserManager = new BrowserManager();
        this.cookieManager = new CookieManager();
    }
    async login(phoneNumber) {
        let browser = null;
        let page = null;
        try {
            logger.info('Starting Telegram Web authentication...');
            browser = await this.browserManager.launch(false);
            page = await browser.newPage();
            await page.setViewport({ width: 1280, height: 800 });
            page.setDefaultTimeout(120000);
            logger.info('Navigating to Telegram Web...');
            try {
                await page.goto('https://web.telegram.org/a/', {
                    waitUntil: 'networkidle2',
                    timeout: 60000
                });
                logger.info('Loaded Telegram Web A version');
            }
            catch {
                try {
                    logger.info('Trying Telegram Web Z version...');
                    await page.goto('https://web.telegram.org/z/', {
                        waitUntil: 'networkidle2',
                        timeout: 60000
                    });
                    logger.info('Loaded Telegram Web Z version');
                }
                catch {
                    logger.info('Trying Telegram Web K version...');
                    await page.goto('https://web.telegram.org/k/', {
                        waitUntil: 'networkidle2',
                        timeout: 60000
                    });
                    logger.info('Loaded Telegram Web K version');
                }
            }
            await new Promise(resolve => setTimeout(resolve, 2000));
            const isLoggedIn = await this.checkIfLoggedIn(page);
            if (isLoggedIn) {
                logger.info('Already logged in! Saving cookies...');
                await this.cookieManager.saveCookies(page);
                await new Promise(resolve => setTimeout(resolve, 3000));
                return true;
            }
            logger.info('Waiting for login form...');
            try {
                await page.waitForSelector('canvas#qr-canvas, .input-wrapper, .login-container, .qr-container', {
                    timeout: 30000
                });
                logger.info('Login form found');
            }
            catch {
                logger.warn('Could not find login form selectors, continuing anyway...');
            }
            if (phoneNumber) {
                logger.info('Entering phone number...');
                await this.enterPhoneNumber(page, phoneNumber);
            }
            else {
                logger.info('='.repeat(60));
                logger.info('MANUAL LOGIN REQUIRED');
                logger.info('Please complete login in the browser window:');
                logger.info('1. Scan the QR code with your mobile Telegram app');
                logger.info('2. OR click "Log in by phone number" and enter your details');
                logger.info('3. Complete any verification steps');
                logger.info('='.repeat(60));
            }
            logger.info('Waiting for login completion (this may take a few minutes)...');
            const loginSuccess = await this.waitForLoginWithProgress(page);
            if (loginSuccess) {
                logger.info('Login detected! Waiting for page to fully load...');
                await new Promise(resolve => setTimeout(resolve, 5000));
                try {
                    logger.info('Testing session by navigating to a channel...');
                    const currentUrl = page.url();
                    if (currentUrl.includes('/a/')) {
                        await page.goto('https://web.telegram.org/a/#@durov', {
                            waitUntil: 'networkidle2',
                            timeout: 30000
                        });
                    }
                    else if (currentUrl.includes('/z/')) {
                        await page.goto('https://web.telegram.org/z/#@durov', {
                            waitUntil: 'networkidle2',
                            timeout: 30000
                        });
                    }
                    else {
                        await page.goto('https://web.telegram.org/k/#@durov', {
                            waitUntil: 'networkidle2',
                            timeout: 30000
                        });
                    }
                    await new Promise(resolve => setTimeout(resolve, 3000));
                    await page.goto(currentUrl, {
                        waitUntil: 'networkidle2',
                        timeout: 30000
                    });
                    await new Promise(resolve => setTimeout(resolve, 2000));
                }
                catch {
                    logger.warn('Could not navigate to test channel, continuing anyway...');
                }
                logger.info('Saving authentication data...');
                await this.cookieManager.saveCookies(page);
                logger.info('✅ Authentication data saved!');
                logger.info('Note: Telegram Web K uses IndexedDB for auth, not cookies.');
                logger.info('The authentication should work even if no cookies were found.');
                await new Promise(resolve => setTimeout(resolve, 5000));
                return true;
            }
            else {
                logger.error('Login timeout - no login detected within time limit');
                return false;
            }
        }
        catch (error) {
            logger.error('Authentication error:', error);
            if (error instanceof Error) {
                logger.error('Error details:', error.message);
                logger.error('Stack trace:', error.stack);
            }
            return false;
        }
        finally {
            if (page || browser) {
                logger.info('Closing browser in 5 seconds...');
                await new Promise(resolve => setTimeout(resolve, 5000));
            }
            if (page)
                await page.close();
            if (browser)
                await browser.close();
        }
    }
    async checkIfLoggedIn(page) {
        try {
            const loggedInSelectors = [
                '.chat-list',
                '.chatlist',
                '.dialogs',
                '#column-left',
                '.sidebar-left',
                '.dialogs-list',
                '.im_dialogs_wrap',
                '.im_page_wrap',
                '[data-testid="chat-list"]',
                '.messages-container',
                '.chats-container'
            ];
            for (const selector of loggedInSelectors) {
                const element = await page.$(selector);
                if (element) {
                    logger.debug(`Found logged in indicator: ${selector}`);
                    return true;
                }
            }
            const hasChatElements = await page.evaluate(() => {
                return document.querySelector('[class*="chat"]') !== null ||
                    document.querySelector('[class*="dialog"]') !== null ||
                    document.querySelector('[class*="message"]') !== null;
            });
            if (hasChatElements) {
                logger.debug('Found chat-related elements, likely logged in');
                return true;
            }
            return false;
        }
        catch (error) {
            logger.debug('Error checking login state:', error);
            return false;
        }
    }
    async enterPhoneNumber(page, phoneNumber) {
        const phoneLoginButton = await page.$('button[ng-click*="phoneLogin"]');
        if (phoneLoginButton) {
            await phoneLoginButton.click();
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        const phoneInput = await page.waitForSelector('input[name="phone_number"], .input-field-phone input', {
            timeout: 10000
        });
        if (phoneInput) {
            await phoneInput.click({ clickCount: 3 });
            await phoneInput.type(phoneNumber);
            const nextButton = await page.$('button[type="submit"], .btn-primary');
            if (nextButton) {
                await nextButton.click();
            }
            logger.info('Phone number submitted. You will receive a code via Telegram.');
        }
    }
    async waitForLoginWithProgress(page, timeout = 300000) {
        const startTime = Date.now();
        const checkInterval = 5000;
        let lastCheck = 0;
        while (Date.now() - startTime < timeout) {
            try {
                const isLoggedIn = await this.checkIfLoggedIn(page);
                if (isLoggedIn) {
                    logger.info('✅ Login successful!');
                    return true;
                }
                const elapsed = Date.now() - startTime;
                if (elapsed - lastCheck > 30000) {
                    lastCheck = elapsed;
                    const remaining = Math.ceil((timeout - elapsed) / 1000);
                    logger.info(`Still waiting for login... (${remaining}s remaining)`);
                }
                const errorElement = await page.$('.error-message, .alert-error');
                if (errorElement) {
                    const errorText = await errorElement.evaluate(el => el.textContent);
                    logger.error(`Login error detected: ${errorText}`);
                }
                await new Promise(resolve => setTimeout(resolve, checkInterval));
            }
            catch (error) {
                logger.debug('Error during login check:', error);
            }
        }
        return false;
    }
    async logout() {
        await this.cookieManager.clearCookies();
        logger.info('Logged out (cookies cleared)');
    }
    async isAuthenticated() {
        const hasCookies = await this.cookieManager.hasCookies();
        if (hasCookies) {
            logger.debug('Authentication data found');
            return true;
        }
        return false;
    }
    async getCookieManager() {
        return this.cookieManager;
    }
}
//# sourceMappingURL=telegram-auth.js.map