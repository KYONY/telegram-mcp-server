export declare class TelegramMCPServer {
    private server;
    private scraper;
    private authScraper;
    private formatter;
    private auth;
    constructor();
    private setupLogLevel;
    private setupHandlers;
    private getTools;
    private handleScrapeChannel;
    private handleScrapeGroup;
    private handleGetChannelInfo;
    private handleScrapeDateRange;
    private handleScrapeChannelFull;
    run(): Promise<void>;
    shutdown(): Promise<void>;
    private handleTelegramLogin;
    private handleTelegramLogout;
    private handleAuthStatus;
    private handleScrapeChannelAuthenticated;
    private handleManualScrape;
    private handleApiLogin;
    private handleApiScrapeChannel;
    private handleApiSearchChannel;
    private handleApiGetChannelInfo;
    private handleApiLogout;
}
//# sourceMappingURL=server.d.ts.map