import { TelegramChannel, TelegramPost } from '../types/telegram.types.js';
export declare class AuthDataParser {
    constructor();
    parseWebMessages(html: string): TelegramPost[];
    private parseWebMessage;
    private extractWebContent;
    private parseWebReactions;
    private detectWebMediaTypes;
    parseChannelInfo(html: string): TelegramChannel;
    private parseNumber;
}
//# sourceMappingURL=auth-data-parser.d.ts.map