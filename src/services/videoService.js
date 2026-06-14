const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs-extra');
const chalk = require('chalk');

class VideoService {
    constructor() {}

    async generatePremiumShort(backgroundVideoPath, audioPath, subtitlePath, outputPath, options = {}) {
        const { audioDuration = 30 } = options;

        return new Promise((resolve, reject) => {
            const escapedSub = subtitlePath.replace(/'/g, "\\'").replace(/:/g, '\\:');

            const fadeOutStart = Math.max(0, audioDuration - 2);

            const vf = [
                'scale=1080:1920:force_original_aspect_ratio=increase',
                'crop=1080:1920',
                'eq=brightness=0.05:saturation=1.4:contrast=1.15',
                'unsharp=5:5:1.0',
                'fade=t=in:st=0:d=1',
                `fade=t=out:st=${fadeOutStart}:d=2`
            ];

            if (subtitlePath.endsWith('.ass')) {
                vf.push(`ass=${escapedSub}`);
            } else {
                vf.push(`subtitles=${escapedSub}`);
            }

            const filterStr = vf.join(',');

            ffmpeg()
                .input(backgroundVideoPath)
                .inputOptions(['-stream_loop', '-1'])
                .input(audioPath)
                .output(outputPath)
                .videoFilters(filterStr)
                .outputOptions([
                    '-map 0:v:0',
                    '-map 1:a:0',
                    '-t', String(audioDuration),
                    '-c:v libx264',
                    '-preset fast',
                    '-crf 22',
                    '-c:a aac',
                    '-b:a 128k',
                    '-y'
                ])
                .on('start', (cmdline) => {
                    console.log(chalk.gray('FFmpeg started'));
                })
                .on('progress', (progress) => {
                    if (progress.percent) {
                        process.stdout.write(`\r${chalk.cyan('Progress:')} ${progress.percent.toFixed(1)}%`);
                    }
                })
                .on('error', (err) => {
                    console.error(chalk.red('\nFFmpeg error:'), err.message);
                    reject(err);
                })
                .on('end', () => {
                    console.log(chalk.green('\nVideo rendered!'));
                    resolve(outputPath);
                })
                .run();
        });
    }

    async generateShort(backgroundVideoPath, audioPath, subtitlePath, outputPath) {
        return this.generatePremiumShort(backgroundVideoPath, audioPath, subtitlePath, outputPath);
    }

    async createThumbnail(videoPath, outputPath, timestamp = '00:00:01') {
        return new Promise((resolve, reject) => {
            ffmpeg()
                .input(videoPath)
                .output(outputPath)
                .outputOptions([
                    '-ss', timestamp,
                    '-vframes', '1',
                    '-vf', 'scale=1280:720',
                    '-y'
                ])
                .on('end', () => resolve(outputPath))
                .on('error', reject)
                .run();
        });
    }
}

module.exports = VideoService;
