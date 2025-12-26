import * as cheerio from 'cheerio';
import { logger } from '../utils/logger.js';
export class AuthDataParser {
    constructor() { }
    parseWebMessages(html) {
        const $ = cheerio.load(html);
        const posts = [];
        const messageSelectors = [
            '.message',
            '.bubbles-group-item',
            '[data-mid]',
            '.bubble'
        ];
        for (const selector of messageSelectors) {
            $(selector).each((_, element) => {
                try {
                    const post = this.parseWebMessage($, $(element));
                    if (post) {
                        posts.push(post);
                    }
                }
                catch (error) {
                    logger.error('Error parsing web message:', error);
                }
            });
            if (posts.length > 0)
                break;
        }
        return posts;
    }
    parseWebMessage($, element) {
        const idAttr = element.attr('data-mid') ||
            element.attr('data-message-id') ||
            element.find('[data-mid]').attr('data-mid');
        let id = idAttr ?? '';
        if (!id) {
            const timestampLink = element.find('.time, .message-time').attr('href') || '';
            const match = timestampLink.match(/\/(\d+)$/);
            id = (match && match[1]) || "";
        }
        if (!id)
            return null;
        const timeElement = element.find('.time, .message-time, time');
        const dateStr = timeElement.attr('datetime') ||
            timeElement.attr('title') ||
            timeElement.text() || '';
        const date = dateStr ? new Date(dateStr) : new Date();
        const content = this.extractWebContent($, element);
        const viewsText = element.find('.views, .post-views').text() || '0';
        const views = this.parseNumber(viewsText);
        const reactions = this.parseWebReactions($, element);
        const hasMedia = element.find('img, video, .media, .document').length > 0;
        const mediaTypes = this.detectWebMediaTypes($, element);
        return {
            id,
            date,
            content,
            views,
            reactions,
            hasMedia,
            mediaTypes,
            channelName: ''
        };
    }
    extractWebContent($, element) {
        const textSelectors = [
            '.message-text',
            '.text-content',
            '.bubble-content',
            '.message',
            '.text'
        ];
        for (const selector of textSelectors) {
            const textElement = element.find(selector);
            if (textElement.length > 0) {
                const cloned = textElement.clone();
                cloned.find('br').replaceWith('\n');
                cloned.find('pre').each((_, pre) => {
                    const code = $(pre).text();
                    $(pre).replaceWith(`\n\`\`\`\n${code}\n\`\`\`\n`);
                });
                let content = cloned.text().trim();
                textElement.find('a').each((_, link) => {
                    const href = $(link).attr('href');
                    const text = $(link).text();
                    if (href && text) {
                        content = content.replace(text, `[${text}](${href})`);
                    }
                });
                if (content)
                    return content;
            }
        }
        const caption = element.find('.caption, .media-caption').text().trim();
        if (caption)
            return caption;
        const forwarded = element.find('.forwarded, .forward-from').text().trim();
        if (forwarded)
            return `[Forwarded from ${forwarded}]`;
        if (element.find('img, video, .media').length > 0) {
            const mediaTypes = this.detectWebMediaTypes($, element);
            return `[Media: ${mediaTypes.join(', ')}]`;
        }
        return '[No content]';
    }
    parseWebReactions($, element) {
        const reactions = [];
        element.find('.reaction, .reactions-item').each((_, item) => {
            const emoji = $(item).find('.reaction-emoji').text().trim();
            const countText = $(item).find('.reaction-count').text().trim();
            const count = this.parseNumber(countText);
            if (emoji && count > 0) {
                reactions.push({ emoji, count });
            }
        });
        return reactions;
    }
    detectWebMediaTypes(_$, element) {
        const types = [];
        if (element.find('img:not(.emoji)').length > 0)
            types.push('photo');
        if (element.find('video').length > 0)
            types.push('video');
        if (element.find('audio, .audio').length > 0)
            types.push('audio');
        if (element.find('.document, .file').length > 0)
            types.push('document');
        if (element.find('.poll').length > 0)
            types.push('poll');
        if (element.find('.location, .geo').length > 0)
            types.push('location');
        return types;
    }
    parseChannelInfo(html) {
        const $ = cheerio.load(html);
        const name = $('.chat-info-name').text().trim() ||
            $('.peer-title').text().trim() ||
            $('.chatlist-chat-title').text().trim() ||
            $('h1').first().text().trim() ||
            'Unknown Channel';
        const description = $('.chat-info-description').text().trim() ||
            $('.peer-description').text().trim() ||
            '';
        const urlMatch = html.match(/@([a-zA-Z0-9_]+)/);
        const username = (urlMatch && urlMatch[1]) || "unknown";
        let subscriberCount;
        const subscriberText = $('.chat-info-subscribers').text() ||
            $('.peer-subscribers').text() ||
            '';
        if (subscriberText) {
            subscriberCount = this.parseNumber(subscriberText);
        }
        return {
            name,
            description,
            username,
            subscriberCount,
            verified: $('.verified').length > 0,
            photoUrl: undefined
        };
    }
    parseNumber(text) {
        const cleaned = text.replace(/[^\d.KM]/gi, '');
        if (cleaned.includes('K')) {
            return Math.round(parseFloat(cleaned.replace('K', '')) * 1000);
        }
        else if (cleaned.includes('M')) {
            return Math.round(parseFloat(cleaned.replace('M', '')) * 1000000);
        }
        return parseInt(cleaned) || 0;
    }
}
//# sourceMappingURL=auth-data-parser.js.map