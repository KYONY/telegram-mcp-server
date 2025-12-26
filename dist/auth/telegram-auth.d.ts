import { CookieManager } from './cookie-manager.js';
export declare class TelegramAuth {
    private browserManager;
    private cookieManager;
    constructor();
    login(phoneNumber?: string): Promise<boolean>;
    private checkIfLoggedIn;
    private enterPhoneNumber;
    private waitForLoginWithProgress;
    logout(): Promise<void>;
    isAuthenticated(): Promise<boolean>;
    getCookieManager(): Promise<CookieManager>;
}
//# sourceMappingURL=telegram-auth.d.ts.map