export declare const config: {
    browser: {
        headless: boolean;
        userAgent: string;
        viewport: {
            width: number;
            height: number;
        };
        timeout: number;
        executablePath: string | undefined;
    };
    scraping: {
        scrollDelay: number;
        maxScrollAttempts: number;
        defaultMaxPosts: number;
        waitForSelector: number;
    };
    server: {
        name: string;
        version: string;
    };
    debug: {
        logLevel: string;
        saveScreenshots: boolean;
        screenshotPath: string;
    };
};
//# sourceMappingURL=config.d.ts.map