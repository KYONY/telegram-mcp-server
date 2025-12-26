import { TelegramChannel, TelegramPost } from '../types/telegram.types.js';
export declare class DataParser {
    private $;
    constructor(html: string);
    parseChannelInfo(): TelegramChannel;
    parsePosts(): TelegramPost[];
    private parsePost;
    private extractPostContent;
    private parseReactions;
    private detectMediaTypes;
    private parseSubscriberCount;
    private parseNumber;
    private extractUsername;
    private isUIElement;
    private parseAuthenticatedPost;
}
//# sourceMappingURL=data-parser.d.ts.map