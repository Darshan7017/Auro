const axios = require('axios');
const chalk = require('chalk');

class TrendingService {
    constructor() {}

    async getTrendingTopics() {
        console.log(chalk.blue("Fetching current trending topics..."));

        const topics = await this.fetchGoogleTrends();
        if (topics.length > 0) {
            return topics;
        }

        console.log(chalk.yellow("Using curated viral topics..."));
        return this.getCuratedTopics();
    }

    async fetchGoogleTrends() {
        const topics = [];

        try {
            const response = await axios.get('https://trends.google.com/trends/trendingsearches/daily?geo=US&hl=en-US', {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'en-US,en;q=0.9',
                    'Accept-Encoding': 'gzip, deflate, br',
                    'Connection': 'keep-alive'
                },
                timeout: 15000,
                decompress: true
            });

            const html = response.data;

            const patterns = [
                /"query"\s*:\s*"([^"]{5,80})"/g,
                /class="mZ3RIc[^"]*"[^>]*>([^<]+)</g,
                /<div[^>]*class="[^"]*title[^"]*"[^>]*>([^<]+)</g,
                /<a[^>]*>([A-Z][^<]{10,60})<\/a>/g
            ];

            for (const pattern of patterns) {
                let match;
                while ((match = pattern.exec(html)) !== null) {
                    let title = match[1].trim();
                    title = title.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');

                    if (title && title.length > 8 && title.length < 80 &&
                        !topics.includes(title) &&
                        !title.includes('Google') &&
                        !title.includes('Sign in') &&
                        !title.includes('Settings')) {
                        topics.push(title);
                        if (topics.length >= 10) break;
                    }
                }
                if (topics.length >= 5) break;
            }
        } catch (error) {
            console.log(chalk.gray(`Google Trends error: ${error.message}`));
        }

        if (topics.length < 3) {
            try {
                const searchResponse = await axios.get('https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx1YlY4U0FucG9HZ0pEVGlnQVAB?hl=en-US&gl=US&ceid=US:en', {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                    },
                    timeout: 10000
                });

                const rssData = searchResponse.data;
                const titleMatches = rssData.matchAll(/<title><!\[CDATA\[([^\]]+)\]\]><\/title>/gi);

                for (const match of titleMatches) {
                    let title = match[1].trim();
                    if (title && title.length > 10 && title.length < 100 && !topics.includes(title)) {
                        topics.push(title);
                        if (topics.length >= 10) break;
                    }
                }

                if (topics.length < 3) {
                    const simpleMatches = rssData.matchAll(/<title>([^<]+)<\/title>/gi);
                    for (const match of simpleMatches) {
                        let title = match[1].trim();
                        title = title.replace(/ - Google News$/i, '').trim();
                        if (title && title.length > 10 && title.length < 100 && !topics.includes(title) && !title.includes('Headlines')) {
                            topics.push(title);
                            if (topics.length >= 10) break;
                        }
                    }
                }
            } catch (error) {
                console.log(chalk.gray(`Google News RSS error: ${error.message}`));
            }
        }

        return topics.slice(0, 10);
    }

    getCuratedTopics() {
        const topics = [
            "Elon Musk first trillionaire",
            "AI taking over jobs 2025",
            "SpaceX Mars mission update",
            "New iPhone features leaked",
            "Climate change shocking facts",
            "Crypto market crash reasons",
            "Celebrity scandal revealed",
            "New scientific discovery 2025",
            "Social media addiction truth",
            "Future technology predictions"
        ];

        const shuffled = topics.sort(() => 0.5 - Math.random());
        return shuffled.slice(0, 10);
    }

    getSearchTerms(topic) {
        const baseTerms = [topic];
        const keywords = topic.toLowerCase().split(' ').filter(w => w.length > 3);

        if (keywords.length > 0) {
            baseTerms.push(keywords.slice(0, 2).join(' '));
            baseTerms.push(keywords[0]);
        }

        const categoryMap = {
            'space': 'galaxy stars universe rocket',
            'history': 'ancient castle historical ruins',
            'science': 'laboratory experiment scientist',
            'tech': 'computer technology futuristic robot',
            'nature': 'nature landscape wildlife ocean',
            'animal': 'animal wildlife nature cute',
            'food': 'cooking food kitchen delicious',
            'travel': 'travel landscape city aerial',
            'music': 'music concert performance singer',
            'sport': 'sports athletic action stadium',
            'mystery': 'mysterious dark suspense scary',
            'psychology': 'brain mind thinking human',
            'future': 'futuristic technology sci-fi robot',
            'money': 'money cash luxury wealth',
            'ai': 'artificial intelligence robot future'
        };

        const lowerTopic = topic.toLowerCase();
        for (const [key, terms] of Object.entries(categoryMap)) {
            if (lowerTopic.includes(key)) {
                baseTerms.push(terms);
                break;
            }
        }

        return baseTerms;
    }
}

module.exports = TrendingService;
