import { Page } from 'puppeteer';
export declare class CookieManager {
    private cookieFilePath;
    constructor();
    private getDataPath;
    saveCookies(page: Page): Promise<void>;
    loadCookies(page: Page): Promise<boolean>;
    clearCookies(): Promise<void>;
    hasCookies(): Promise<boolean>;
}
//# sourceMappingURL=cookie-manager.d.ts.map