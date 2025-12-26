import { TelegramApiClient } from './telegram-client.js';
import { logger } from '../utils/logger.js';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { MarkdownFormatter } from '../formatters/markdown-formatter.js';
export class TelegramApiScraper {
    client;
    formatter;
    constructor(config) {
        this.client = new TelegramApiClient(config);
        this.formatter = new MarkdownFormatter();
    }
    async initialize() {
        await this.client.initialize();
    }
    async scrape(options) {
        logger.info(`Starting API scrape for: ${options.url}`);
        try {
            const channelUsername = this.extractUsername(options.url);
            if (!channelUsername) {
                throw new Error('Invalid Telegram URL');
            }
            const channelInfo = await this.client.getChannelInfo(channelUsername);
            const channel = {
                name: channelInfo.title,
                username: channelInfo.username,
                description: channelInfo.about || '',
                subscriberCount: channelInfo.participantsCount,
                photoUrl: channelInfo.photo,
                verified: false
            };
            let messages;
            if (options.maxPosts === 0) {
                messages = await this.client.getAllChannelMessages(channelUsername);
            }
            else {
                messages = await this.client.getChannelMessages(channelUsername, options.maxPosts || 100);
            }
            const posts = messages
                .filter(msg => msg.message)
                .map(msg => ({
                id: msg.id.toString(),
                date: new Date(msg.date * 1000),
                content: msg.message,
                views: msg.views,
                reactions: msg.reactions || [],
                hasMedia: !!msg.mediaType,
                mediaTypes: msg.mediaType ? [msg.mediaType] : [],
                channelName: channel.name
            }));
            let filteredPosts = posts;
            if (options.dateFrom) {
                filteredPosts = filteredPosts.filter(post => post.date >= options.dateFrom);
            }
            if (options.dateTo) {
                filteredPosts = filteredPosts.filter(post => post.date <= options.dateTo);
            }
            filteredPosts.sort((a, b) => b.date.getTime() - a.date.getTime());
            const result = {
                channel,
                posts: filteredPosts,
                scrapedAt: new Date(),
                totalPosts: filteredPosts.length
            };
            await this.saveToFile(result, channel.username);
            logger.info(`API scraping complete. Total posts: ${result.totalPosts}`);
            return result;
        }
        catch (error) {
            logger.error('API scraping failed:', error);
            return {
                channel: {
                    name: 'Unknown',
                    username: 'unknown',
                    description: ''
                },
                posts: [],
                scrapedAt: new Date(),
                totalPosts: 0,
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
    async search(channelUrl, query, limit = 100) {
        try {
            const channelUsername = this.extractUsername(channelUrl);
            if (!channelUsername) {
                throw new Error('Invalid Telegram URL');
            }
            const channelInfo = await this.client.getChannelInfo(channelUsername);
            const channel = {
                name: channelInfo.title,
                username: channelInfo.username,
                description: channelInfo.about || '',
                subscriberCount: channelInfo.participantsCount,
                photoUrl: channelInfo.photo,
                verified: false
            };
            const messages = await this.client.searchInChannel(channelUsername, query, limit);
            const posts = messages.map(msg => ({
                id: msg.id.toString(),
                date: new Date(msg.date * 1000),
                content: msg.message,
                views: msg.views,
                reactions: [],
                hasMedia: !!msg.mediaType,
                mediaTypes: msg.mediaType ? [msg.mediaType] : [],
                channelName: channel.name
            }));
            return {
                channel,
                posts,
                scrapedAt: new Date(),
                totalPosts: posts.length
            };
        }
        catch (error) {
            logger.error('Search failed:', error);
            throw error;
        }
    }
    extractUsername(url) {
        const patterns = [
            /t\.me\/([^/?]+)/,
            /telegram\.me\/([^/?]+)/,
            /^@?([a-zA-Z0-9_]+)$/
        ];
        for (const pattern of patterns) {
            const match = url.match(pattern);
            if (match && match[1]) {
                return match[1];
            }
        }
        return null;
    }
    async saveToFile(result, channelName) {
        try {
            const markdown = this.formatter.format(result);
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            const filename = `${channelName}_${timestamp}_api.md`;
            const basePath = '/mnt/c/Users/User/AppData/Roaming/Claude/telegram_scraped_data';
            const filepath = join(basePath, filename);
            await mkdir(basePath, { recursive: true });
            await writeFile(filepath, markdown, 'utf8');
            logger.info(`Saved to: ${filepath}`);
            const jsonFilename = `${channelName}_${timestamp}_api.json`;
            const jsonFilepath = join(basePath, jsonFilename);
            await writeFile(jsonFilepath, JSON.stringify(result, null, 2), 'utf8');
        }
        catch (error) {
            logger.error('Failed to save to file:', error);
        }
    }
    async disconnect() {
        await this.client.disconnect();
    }
    isConnected() {
        return this.client.isConnected();
    }
}
//# sourceMappingURL=api-scraper.js.map