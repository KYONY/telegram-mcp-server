import { ScrapeOptions, ScrapeResult } from '../types/telegram.types.js';
export declare class TelegramScraper {
    private browserManager;
    private cookieManager;
    private useAuth;
    constructor(useAuth?: boolean);
    scrape(options: ScrapeOptions): Promise<ScrapeResult>;
    private isValidTelegramUrl;
    private navigateToChannel;
    private scrollAndCollectPosts;
    private scrollDown;
    private saveToFile;
    close(): Promise<void>;
}
//# sourceMappingURL=telegram-scraper.d.ts.map