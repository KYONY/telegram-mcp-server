import { ScrapeResult } from '../types/telegram.types.js';
export declare class MarkdownFormatter {
    format(result: ScrapeResult): string;
    private formatHeader;
    private formatChannelInfo;
    private formatSummary;
    private formatPosts;
    private formatPost;
    private formatFooter;
    private groupPostsByDate;
    private getDateRange;
    private calculateStats;
}
//# sourceMappingURL=markdown-formatter.d.ts.map