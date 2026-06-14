const axios = require('axios');
const cheerio = require('cheerio');
const chalk = require('chalk');
const TwitterService = require('./twitterService');
const { generateScript } = require('./llmRunner');

class AffiliateService {
    constructor(config, product) {
        this.config = config;
        this.product = product;
    }

    async scrapeAmazon(url) {
        console.log(chalk.blue(`Scraping Amazon product: ${url}`));
        try {
            const { data } = await axios.get(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                }
            });
            const $ = cheerio.load(data);
            const title = $('#productTitle').text().trim();
            const features = $('#feature-bullets').text().trim();
            return { title, features };
        } catch (error) {
            console.error(chalk.red("Failed to scrape Amazon:"), error.message);
            return null;
        }
    }

    async generatePitch(productInfo) {
        const apiKey = this.config.api_keys[this.config.llm_provider.toLowerCase()];
        const prompt = `Generate a brief, persuasive sales pitch for this product: 
        Title: ${productInfo.title}
        Features: ${productInfo.features}
        
        Return only the pitch text, max 200 characters.`;
        
        let pitch = await generateScript(this.config.llm_provider, this.config.llm_model, apiKey, prompt);
        return `${pitch.trim()}\n\nCheck it out here: ${this.product.affiliate_link}`;
    }

    async run(twitterAccount) {
        const productInfo = await this.scrapeAmazon(this.product.affiliate_link);
        if (!productInfo) return;

        const pitch = await this.generatePitch(productInfo);
        console.log(chalk.green("Generated Pitch:"), pitch);

        const twitter = new TwitterService(this.config, twitterAccount);
        await twitter.post(pitch);
    }
}

module.exports = AffiliateService;
