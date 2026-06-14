const puppeteer = require('puppeteer');
const chalk = require('chalk');
const fs = require('fs-extra');
const path = require('path');
const { generateScript } = require('./llmRunner');

class TwitterService {
    constructor(config, account) {
        this.config = config;
        this.account = account;
    }

    async generatePost() {
        const apiKey = this.config.api_keys[this.config.llm_provider.toLowerCase()];
        const prompt = `Generate a short, engaging Twitter post (max 280 characters) about: ${this.account.topic}. Avoid hashtags if possible, and make it sound natural.`;
        let post = await generateScript(this.config.llm_provider, this.config.llm_model, apiKey, prompt);
        
        // Cleanup
        post = post.replace(/["*]/g, '').trim();
        if (post.length > 280) post = post.substring(0, 277) + "...";
        return post;
    }

    async post(text = null) {
        const postContent = text || await this.generatePost();
        console.log(chalk.blue(`Posting to Twitter: ${postContent.substring(0, 50)}...`));

        const browser = await puppeteer.launch({ 
            headless: this.config.headless !== false,
            userDataDir: this.account.firefox_profile // Reusing the path, though Puppeteer uses Chromium
        });

        try {
            const page = await browser.newPage();
            await page.goto('https://x.com/compose/post', { waitUntil: 'networkidle2' });

            // Check if login is needed
            if (page.url().includes('login')) {
                console.log(chalk.red("Error: You are not logged into Twitter in this profile. Please login manually first."));
                await browser.close();
                return;
            }

            await page.waitForSelector('div[data-testid="tweetTextarea_0"]', { timeout: 10000 });
            await page.type('div[data-testid="tweetTextarea_0"]', postContent);

            await page.click('button[data-testid="tweetButtonInline"]');
            
            console.log(chalk.green("Posted to Twitter successfully!"));
            
            // Log to cache
            await this.logPost(postContent);

        } catch (error) {
            console.error(chalk.red("Twitter posting failed:"), error.message);
        } finally {
            await browser.close();
        }
    }

    async logPost(content) {
        const cachePath = path.join(process.cwd(), '.mp', 'twitter_cache.json');
        let cache = { accounts: [] };
        if (await fs.pathExists(cachePath)) {
            cache = await fs.readJson(cachePath);
        }

        let acc = cache.accounts.find(a => a.id === this.account.id);
        if (!acc) {
            acc = { id: this.account.id, posts: [] };
            cache.accounts.push(acc);
        }
        acc.posts.push({ content, date: new Date().toISOString() });

        await fs.writeJson(cachePath, cache, { spaces: 4 });
    }
}

module.exports = TwitterService;
