import { Page, Browser } from 'puppeteer';
import { ScrapeOptions, ScrapeResult } from '../types/telegram.types.js';
export declare class ManualTelegramScraper {
    private browserManager;
    private cookieManager;
    constructor();
    loginAndWaitForChannel(): Promise<{
        browser: Browser;
        page: Page;
    }>;
    scrapeCurrentChannel(page: Page, options?: Partial<ScrapeOptions>): Promise<ScrapeResult>;
    private scrollAndCollectPosts;
    private scrollUp;
    close(browser: Browser): Promise<void>;
}
//# sourceMappingURL=manual-scraper.d.ts.map