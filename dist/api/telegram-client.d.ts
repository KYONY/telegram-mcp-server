import { TelegramApiConfig } from './telegram-config.js';
export declare class TelegramApiClient {
    private client;
    private config;
    private sessionPath;
    constructor(config: TelegramApiConfig);
    private getDataPath;
    initialize(): Promise<void>;
    getChannelInfo(channelUsername: string): Promise<any>;
    getChannelMessages(channelUsername: string, limit?: number, offsetId?: number): Promise<any[]>;
    getAllChannelMessages(channelUsername: string): Promise<any[]>;
    searchInChannel(channelUsername: string, query: string, limit?: number): Promise<any[]>;
    private getMediaType;
    private parseReactions;
    private downloadPhoto;
    disconnect(): Promise<void>;
    isConnected(): boolean;
}
//# sourceMappingURL=telegram-client.d.ts.map