import { TelegramApiConfig } from './telegram-config.js';
import { ScrapeOptions, ScrapeResult } from '../types/telegram.types.js';
export declare class TelegramApiScraper {
    private client;
    private formatter;
    constructor(config: TelegramApiConfig);
    initialize(): Promise<void>;
    scrape(options: ScrapeOptions): Promise<ScrapeResult>;
    search(channelUrl: string, query: string, limit?: number): Promise<ScrapeResult>;
    private extractUsername;
    private saveToFile;
    disconnect(): Promise<void>;
    isConnected(): boolean;
}
//# sourceMappingURL=api-scraper.d.ts.map