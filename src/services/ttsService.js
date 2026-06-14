const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');

class TTSService {
    constructor() {}

    async synthesize(text, outputPath) {
        // Split text into chunks of 150 characters to be safer
        const chunks = this.splitText(text, 150);
        const tempFiles = [];

        try {
            for (let i = 0; i < chunks.length; i++) {
                const tempPath = `${outputPath}.part${i}.mp3`;
                await this.downloadChunk(chunks[i], tempPath);
                tempFiles.push(tempPath);
                // 1 second delay between chunks to avoid rate limiting
                if (i < chunks.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }

            if (tempFiles.length === 1) {
                await fs.move(tempFiles[0], outputPath, { overwrite: true });
            } else {
                await this.mergeAudioFiles(tempFiles, outputPath);
            }

            // Cleanup temp part files
            for (const f of tempFiles) {
                if (await fs.pathExists(f)) await fs.remove(f);
            }

        } catch (error) {
            console.error('TTS Synthesis failed:', error.message);
            throw error;
        }
    }

    splitText(text, maxLength) {
        const chunks = [];
        let currentChunk = "";
        const words = text.split(/\s+/);

        for (const word of words) {
            if ((currentChunk + word).length < maxLength) {
                currentChunk += (currentChunk ? " " : "") + word;
            } else {
                if (currentChunk) chunks.push(currentChunk);
                currentChunk = word;
            }
        }
        if (currentChunk) chunks.push(currentChunk);
        return chunks;
    }

    async downloadChunk(text, tempPath) {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=en&client=tw-ob`;
        const response = await axios({
            method: 'get',
            url: url,
            responseType: 'stream',
            headers: {
                'Referer': 'http://translate.google.com/',
                'User-Agent': 'stagefright/1.2 (Linux;Android 5.0)'
            }
        });

        const writer = fs.createWriteStream(tempPath);
        response.data.pipe(writer);

        return new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });
    }

    async mergeAudioFiles(files, outputPath) {
        return new Promise((resolve, reject) => {
            const command = ffmpeg();
            files.forEach(f => command.input(f));
            command
                .on('error', reject)
                .on('end', resolve)
                .mergeToFile(outputPath, path.dirname(outputPath));
        });
    }
}

module.exports = TTSService;
