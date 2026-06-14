const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

class CartesiaService {
    constructor(config) {
        this.config = config;
        this.apiKey = config.api_keys['cartesia'];
        this.voiceId = config.cartesia_voice_id || '630ed21c-2c5c-41cf-9d82-10a7fd668370';
    }

    async synthesize(text, outputPath) {
        if (!this.apiKey) throw new Error("Cartesia API Key missing. Please run onboarding.");

        try {
            const response = await axios({
                method: 'post',
                url: 'https://api.cartesia.ai/tts/bytes',
                data: {
                    model_id: 'sonic-3.5',
                    transcript: text,
                    voice: {
                        mode: 'id',
                        id: this.voiceId
                    },
                    output_format: {
                        container: 'mp3',
                        sample_rate: 44100,
                        bit_rate: 192000
                    },
                    _experimental: {
                        emotion: 'excited',
                        speed: 1.1
                    }
                },
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Cartesia-Version': '2026-03-01',
                    'Content-Type': 'application/json'
                },
                responseType: 'stream'
            });

            const writer = fs.createWriteStream(outputPath);
            response.data.pipe(writer);

            return new Promise((resolve, reject) => {
                writer.on('finish', resolve);
                writer.on('error', reject);
            });
        } catch (error) {
            if (error.response && error.response.data) {
                const errorBody = await this.streamToString(error.response.data);
                console.error('Cartesia API Error Body:', errorBody);
                throw new Error(`Cartesia API Error (${error.response.status}): ${errorBody}`);
            }
            console.error('Cartesia Synthesis failed:', error.message);
            throw error;
        }
    }

    async streamToString(stream) {
        return new Promise((resolve, reject) => {
            let body = '';
            stream.on('data', chunk => body += chunk);
            stream.on('end', () => resolve(body));
            stream.on('error', reject);
        });
    }

    async getVoices() {
        try {
            const response = await axios.get('https://api.cartesia.ai/voices', {
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Cartesia-Version': '2026-03-01'
                }
            });
            return response.data.data || [];
        } catch (error) {
            if (error.response && error.response.status === 401) {
                console.error(chalk.red('\n[Cartesia] Error 401: Unauthorized. Your API Key is likely invalid or has expired.'));
            } else {
                console.error('Failed to fetch Cartesia voices:', error.message);
            }
            return [];
        }
    }

    getExcitedVoices() {
        return [
            { id: '630ed21c-2c5c-41cf-9d82-10a7fd668370', name: 'Excited Male', description: 'Enthusiastic male voice for viral content' },
            { id: 'a0e8915e-fca5-40e0-a2fb-29c0bb5a73f4', name: 'Energetic Female', description: 'High-energy female voice' },
            { id: 'db6b0ed5-d5d3-463d-ae85-518a07d3c2b4', name: 'Skylar - Friendly Guide', description: 'Approachable American female' }
        ];
    }
}

module.exports = CartesiaService;
