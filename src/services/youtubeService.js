const { google } = require('googleapis');
const express = require('express');
const open = require('open');
const chalk = require('chalk');
const { saveConfig, loadConfig } = require('../config/configManager');

const SCOPES = ['https://www.googleapis.com/auth/youtube.upload'];

class YouTubeService {
    constructor(config) {
        this.config = config;
        this.oauth2Client = null;
    }

    async init() {
        if (this.config.youtube && this.config.youtube.client_id) {
            this.oauth2Client = new google.auth.OAuth2(
                this.config.youtube.client_id,
                this.config.youtube.client_secret,
                'http://localhost:3000/oauth2callback'
            );

            if (this.config.youtube.tokens) {
                this.oauth2Client.setCredentials(this.config.youtube.tokens);
            }
        }
    }

    async authenticate() {
        return new Promise((resolve, reject) => {
            const app = express();
            const server = app.listen(3000, async () => {
                const authUrl = this.oauth2Client.generateAuthUrl({
                    access_type: 'offline',
                    scope: SCOPES,
                });
                console.log(chalk.cyan('\n---------------------------------------------------------'));
                console.log(chalk.cyan('YOUTUBE AUTHENTICATION REQUIRED'));
                console.log(chalk.cyan('---------------------------------------------------------'));
                console.log(chalk.yellow('If the browser does not open automatically, please copy and paste this URL into your browser:'));
                console.log(chalk.white(`\n${authUrl}\n`));
                console.log(chalk.cyan('---------------------------------------------------------\n'));
                
                try {
                    await open(authUrl);
                } catch (err) {
                    console.log(chalk.gray('Automatic browser open failed. Please use the manual link above.'));
                }
            });

            app.get('/oauth2callback', async (req, res) => {
                const { code } = req.query;
                try {
                    const { tokens } = await this.oauth2Client.getToken(code);
                    this.oauth2Client.setCredentials(tokens);
                    
                    const config = await loadConfig();
                    config.youtube.tokens = tokens;
                    await saveConfig(config);

                    res.send('Authentication successful! You can close this window.');
                    server.close();
                    resolve(tokens);
                } catch (error) {
                    res.send('Authentication failed.');
                    server.close();
                    reject(error);
                }
            });
        });
    }

    async uploadVideo(videoPath, title, description, tags) {
        if (!this.oauth2Client) throw new Error('YouTube not authenticated');

        const youtube = google.youtube({ version: 'v3', auth: this.oauth2Client });

        const res = await youtube.videos.insert({
            part: 'snippet,status',
            requestBody: {
                snippet: {
                    title,
                    description,
                    tags,
                    categoryId: '22', // People & Blogs
                },
                status: {
                    privacyStatus: 'public',
                    selfDeclaredMadeForKids: false,
                },
            },
            media: {
                body: require('fs').createReadStream(videoPath),
            },
        });

        return res.data;
    }
}

module.exports = YouTubeService;
