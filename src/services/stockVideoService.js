const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

class StockVideoService {
    constructor(config) {
        this.config = config;
        this.pexelsApiKey = config.api_keys['pexels'];
    }

    async getTopicRelevantVideo(topic, outputPath) {
        if (!this.pexelsApiKey) {
            console.log(chalk.yellow("Pexels API Key missing, using default background."));
            return false;
        }

        const searchQueries = this.generateSearchQueries(topic);

        for (const query of searchQueries) {
            console.log(chalk.gray(`Searching: "${query}"`));
            const result = await this.searchAndDownload(query, outputPath);
            if (result) {
                console.log(chalk.green(`Found relevant video for: "${query}"`));
                return true;
            }
        }

        console.log(chalk.yellow("No matching video found with specific queries, trying broader search..."));
        const broadResult = await this.searchAndDownload(topic.split(' ')[0], outputPath);
        return broadResult;
    }

    async getRandomBackground(query, outputPath) {
        return this.getTopicRelevantVideo(query, outputPath);
    }

    generateSearchQueries(topic) {
        const queries = [];
        const words = topic.toLowerCase().split(' ').filter(w => w.length > 3);

        queries.push(topic);

        if (words.length >= 2) {
            queries.push(words.slice(0, 2).join(' '));
        }

        if (words.length >= 1) {
            queries.push(words[0]);
        }

        const topicKeywords = {
            'space': ['galaxy', 'stars', 'universe', 'cosmos', 'nebula'],
            'history': ['ancient', 'castle', 'ruins', 'historical'],
            'science': ['laboratory', 'microscope', 'experiment', 'research'],
            'technology': ['computer', 'coding', 'futuristic', 'digital'],
            'nature': ['forest', 'ocean', 'mountain', 'wildlife'],
            'psychology': ['brain', 'mind', 'thinking', 'human'],
            'mystery': ['dark', 'suspense', 'mysterious', 'unknown'],
            'future': ['futuristic', 'robot', 'ai', 'cyber'],
            'facts': ['amazing', 'incredible', 'mind blowing', 'wow']
        };

        for (const [key, values] of Object.entries(topicKeywords)) {
            if (topic.toLowerCase().includes(key)) {
                queries.push(...values.slice(0, 3));
                break;
            }
        }

        return queries;
    }

    async searchAndDownload(query, outputPath) {
        try {
            const response = await axios.get('https://api.pexels.com/videos/search', {
                params: {
                    query: query,
                    per_page: 15,
                    orientation: 'portrait',
                    size: 'medium'
                },
                headers: {
                    'Authorization': this.pexelsApiKey
                },
                timeout: 15000
            });

            if (!response.data.videos || response.data.videos.length === 0) {
                return false;
            }

            const video = this.selectBestVideo(response.data.videos);
            const videoUrl = this.getBestVideoFile(video);

            if (!videoUrl) return false;

            await this.downloadVideo(videoUrl, outputPath);
            return true;

        } catch (error) {
            if (error.response && error.response.status === 401) {
                console.error(chalk.red('\n[Pexels] Error 401: Invalid API Key.'));
                console.error(chalk.yellow('Get a valid key at: https://www.pexels.com/api/'));
            }
            return false;
        }
    }

    selectBestVideo(videos) {
        const scored = videos.map(video => {
            let score = 0;

            if (video.duration >= 10 && video.duration <= 30) {
                score += 50;
            } else if (video.duration > 5 && video.duration < 60) {
                score += 30;
            }

            if (video.video_files) {
                const hasHD = video.video_files.some(f => f.width >= 1080);
                const hasPortrait = video.video_files.some(f => f.height > f.width);
                if (hasHD) score += 20;
                if (hasPortrait) score += 15;
            }

            if (video.url) score += 5;

            score += Math.random() * 10;

            return { video, score };
        });

        scored.sort((a, b) => b.score - a.score);
        return scored[0].video;
    }

    getBestVideoFile(video) {
        if (!video.video_files || video.video_files.length === 0) {
            return video.url || null;
        }

        const hdPortrait = video.video_files.find(f =>
            f.width >= 1080 && f.height >= 1920 && f.file_type === 'video/mp4'
        );
        if (hdPortrait) return hdPortrait.link;

        const hd = video.video_files.find(f =>
            f.width >= 1080 && f.file_type === 'video/mp4'
        );
        if (hd) return hd.link;

        const mp4 = video.video_files.find(f => f.file_type === 'video/mp4');
        if (mp4) return mp4.link;

        return video.video_files[0].link;
    }

    async downloadVideo(url, outputPath) {
        const response = await axios({
            method: 'get',
            url: url,
            responseType: 'stream',
            timeout: 60000
        });

        const writer = fs.createWriteStream(outputPath);
        response.data.pipe(writer);

        return new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });
    }
}

module.exports = StockVideoService;
