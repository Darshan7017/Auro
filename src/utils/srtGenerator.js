const fs = require('fs-extra');
const path = require('path');

class PremiumSubtitleGenerator {
    constructor() {
        this.wordsPerChunk = 2;
    }

    generateASS(text, audioDuration = null) {
        const words = text.split(/\s+/).filter(w => w.length > 0);
        const chunks = this.createSmartChunks(words);

        const totalWords = words.length;
        const estimatedDuration = audioDuration || 30;

        const timePerWord = estimatedDuration / totalWords;

        let events = '';
        let currentTime = 0.2;

        chunks.forEach((chunk, index) => {
            const duration = chunk.length * timePerWord;

            const startTime = this.formatASSTime(currentTime);
            const endTime = this.formatASSTime(currentTime + duration);

            const style = this.getChunkStyle(chunk, index);
            const displayText = this.formatASSText(chunk, index);

            events += `Dialogue: 0,${startTime},${endTime},${style},,0,0,0,,${displayText}\n`;
            currentTime += duration + 0.01;
        });

        return this.generateASSFile(events);
    }

    generateASSFile(events) {
        return `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,68,&H00FFFFFF,&H0000FFFF,&H80000000,&H80000000,-1,0,0,0,100,100,0,0,1,4,2,2,40,40,120,1
Style: Highlight,Arial,76,&H0000FFFF,&H00FF00FF,&H80000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,3,2,40,40,120,1
Style: Emphasis,Arial,82,&H0000FF00,&H00FFFF00,&H80000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,3,2,40,40,120,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${events}`;
    }

    getChunkStyle(chunk, index) {
        const highlightWords = ['amazing', 'incredible', 'believe', 'secret', 'truth', 'never', 'always', 'shocking', 'mind', 'blowing', 'insane', 'crazy', 'wow'];
        const emphasisWords = ['never', 'always', 'secret', 'truth', 'amazing', 'incredible', 'believe', 'shocking', 'insane'];

        const hasHighlight = chunk.some(w => highlightWords.includes(w.toLowerCase().replace(/[.!?,]/g, '')));
        const hasEmphasis = chunk.some(w => emphasisWords.includes(w.toLowerCase().replace(/[.!?,]/g, '')));

        if (hasEmphasis) return 'Emphasis';
        if (hasHighlight) return 'Highlight';
        return 'Default';
    }

    formatASSText(chunk, index) {
        const emphasisWords = ['never', 'always', 'secret', 'truth', 'amazing', 'incredible', 'believe', 'shocking', 'insane', 'crazy'];

        return chunk.map(word => {
            const cleanWord = word.toLowerCase().replace(/[.!?,]/g, '');
            if (emphasisWords.includes(cleanWord)) {
                return `{\\c&H0000FF&\\fs82}${word}{\\c&HFFFFFF&\\fs68}`;
            }
            return word;
        }).join(' ');
    }

    createSmartChunks(words) {
        const chunks = [];
        let currentChunk = [];

        for (let i = 0; i < words.length; i++) {
            currentChunk.push(words[i]);

            const shouldBreak =
                currentChunk.length >= this.wordsPerChunk ||
                this.isPunctuation(words[i]) ||
                i === words.length - 1;

            if (shouldBreak) {
                chunks.push([...currentChunk]);
                currentChunk = [];
            }
        }

        return chunks;
    }

    isPunctuation(word) {
        return /[.!?]$/.test(word);
    }

    formatASSTime(seconds) {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        const centisecs = Math.floor((seconds % 1) * 100);

        return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${centisecs.toString().padStart(2, '0')}`;
    }
}

function generateSRT(text, audioDuration = null) {
    const generator = new PremiumSubtitleGenerator();
    return generator.generateASS(text, audioDuration);
}

function generateASS(text, audioDuration = null) {
    const generator = new PremiumSubtitleGenerator();
    return generator.generateASS(text, audioDuration);
}

module.exports = { generateSRT, generateASS, PremiumSubtitleGenerator };
