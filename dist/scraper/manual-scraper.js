import { BrowserManager } from './browser-manager.js';
import { DataParser } from './data-parser.js';
import { logger } from '../utils/logger.js';
import { CookieManager } from '../auth/cookie-manager.js';
export class ManualTelegramScraper {
    browserManager;
    cookieManager;
    constructor() {
        this.browserManager = new BrowserManager();
        this.cookieManager = new CookieManager();
    }
    async loginAndWaitForChannel() {
        logger.info('Opening browser for manual login and navigation...');
        const browser = await this.browserManager.launch(false);
        const page = await browser.newPage();
        await page.setViewport({ width: 1280, height: 800 });
        await this.cookieManager.loadCookies(page);
        logger.info('Navigating to Telegram Web...');
        await page.goto('https://web.telegram.org/a/', {
            waitUntil: 'networkidle2',
            timeout: 60000
        });
        logger.info('='.repeat(60));
        logger.info('MANUAL NAVIGATION REQUIRED');
        logger.info('1. Log in to Telegram if needed');
        logger.info('2. Navigate to the channel you want to scrape');
        logger.info('3. Make sure the channel messages are visible');
        logger.info('4. Press Enter here when ready to start scraping');
        logger.info('='.repeat(60));
        await new Promise(resolve => {
            process.stdin.once('data', () => {
                resolve();
            });
        });
        await this.cookieManager.saveCookies(page);
        return { browser, page };
    }
    async scrapeCurrentChannel(page, options = {}) {
        logger.info('Starting to scrape current channel...');
        try {
            const currentUrl = page.url();
            logger.info(`Current URL: ${currentUrl}`);
            const channelHtml = await page.content();
            const parser = new DataParser(channelHtml);
            let channel = parser.parseChannelInfo();
            if (channel.name === 'Unknown Channel') {
                const pageTitle = await page.title();
                if (pageTitle && pageTitle !== 'Telegram') {
                    channel.name = pageTitle;
                }
            }
            const urlMatch = currentUrl.match(/#@?([^/?]+)$/);
            if (urlMatch && urlMatch[1] && channel.username === 'unknown') {
                channel.username = urlMatch[1].replace('-', '');
            }
            logger.info(`Scraping channel: ${channel.name} (@${channel.username})`);
            const posts = await this.scrollAndCollectPosts(page, options);
            logger.info(`Scraping complete. Total posts: ${posts.length}`);
            return {
                channel,
                posts,
                scrapedAt: new Date(),
                totalPosts: posts.length
            };
        }
        catch (error) {
            logger.error('Scraping failed:', error);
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
    async scrollAndCollectPosts(page, options) {
        logger.info('Starting to scroll and collect posts');
        const posts = new Map();
        let scrollAttempts = 0;
        let lastPostCount = 0;
        let noNewPostsCount = 0;
        const maxScrollAttempts = options.maxPosts ? Math.min(50, Math.ceil(options.maxPosts / 20)) : 50;
        while (scrollAttempts < maxScrollAttempts) {
            const html = await page.content();
            const parser = new DataParser(html);
            const currentPosts = parser.parsePosts();
            for (const post of currentPosts) {
                if (!posts.has(post.id)) {
                    posts.set(post.id, post);
                    if (posts.size % 20 === 0) {
                        logger.info(`Collected ${posts.size} posts so far...`);
                    }
                }
            }
            if (options.maxPosts && posts.size >= options.maxPosts) {
                logger.info(`Reached maxPosts limit: ${options.maxPosts}`);
                break;
            }
            if (posts.size === lastPostCount) {
                noNewPostsCount++;
                if (noNewPostsCount >= 3) {
                    logger.info('No new posts found after 3 attempts, stopping');
                    break;
                }
            }
            else {
                noNewPostsCount = 0;
                lastPostCount = posts.size;
            }
            await this.scrollUp(page);
            await new Promise(resolve => setTimeout(resolve, 2000));
            scrollAttempts++;
        }
        logger.info(`Scrolling complete. Total posts collected: ${posts.size}`);
        let sortedPosts = Array.from(posts.values()).sort((a, b) => b.date.getTime() - a.date.getTime());
        if (options.maxPosts && sortedPosts.length > options.maxPosts) {
            sortedPosts = sortedPosts.slice(0, options.maxPosts);
        }
        return sortedPosts;
    }
    async scrollUp(page) {
        await page.evaluate(() => {
            const container = document.querySelector('.bubbles-inner, .messages-container, .bubbles, .im_history_scrollable');
            if (container) {
                container.scrollTop = 0;
            }
            else {
                const scrollables = document.querySelectorAll('[class*="scroll"], [class*="messages"], [class*="chat"]');
                for (let i = 0; i < scrollables.length; i++) {
                    const el = scrollables[i];
                    if (el.scrollHeight > el.clientHeight) {
                        el.scrollTop = 0;
                        break;
                    }
                }
            }
        });
    }
    async close(browser) {
        await browser.close();
    }
}
//# sourceMappingURL=manual-scraper.js.map