const axios = require('axios');
const nodemailer = require('nodemailer');
const chalk = require('chalk');
const fs = require('fs-extra');
const path = require('path');

class OutreachService {
    constructor(config) {
        this.config = config;
    }

    async extractEmail(website) {
        try {
            const { data } = await axios.get(website, { timeout: 5000 });
            const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,7}\b/g;
            const matches = data.match(emailPattern);
            return matches ? matches[0] : null;
        } catch (error) {
            return null;
        }
    }

    async sendEmail(to, subject, body) {
        const transporter = nodemailer.createTransport({
            host: this.config.email.smtp_server,
            port: this.config.email.smtp_port,
            secure: this.config.email.smtp_port === 465,
            auth: {
                user: this.config.email.username,
                pass: this.config.email.password
            }
        });

        await transporter.sendMail({
            from: this.config.email.username,
            to,
            subject,
            text: body
        });
    }

    async start() {
        console.log(chalk.blue("Starting Outreach Process..."));
        
        // Note: Real Google Maps scraping usually requires a complex setup or API.
        // For this port, we'll assume the results already exist or provide instructions.
        const resultsPath = path.join(process.cwd(), '.mp', 'outreach_results.csv');
        
        if (!await fs.pathExists(resultsPath)) {
            console.log(chalk.yellow(`Results file not found at ${resultsPath}.`));
            console.log(chalk.blue("Please use a Google Maps scraper to generate a CSV of business leads first."));
            return;
        }

        // Logic to read CSV and send emails would go here
        console.log(chalk.green("Outreach service ready."));
    }
}

module.exports = OutreachService;
