import { Browser, Page } from 'puppeteer';
export declare class BrowserManager {
    private browser;
    launch(headless?: boolean): Promise<Browser>;
    createPage(): Promise<Page>;
    close(): Promise<void>;
    screenshot(page: Page, name: string): Promise<void>;
}
//# sourceMappingURL=browser-manager.d.ts.map