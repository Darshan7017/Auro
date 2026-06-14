const chalk = require('chalk');
const inquirer = require('inquirer');
const { loadConfig } = require('./config/configManager');
const { startOnboarding } = require('./cli/onboarding');
const path = require('path');
const fs = require('fs-extra');
const ffmpeg = require('fluent-ffmpeg');

const llmRunner = require('./services/llmRunner');
const TTSService = require('./services/ttsService');
const CartesiaService = require('./services/cartesiaService');
const StockVideoService = require('./services/stockVideoService');
const VideoService = require('./services/videoService');
const YouTubeService = require('./services/youtubeService');
const TrendingService = require('./services/trendingService');
const { generateSRT } = require('./utils/srtGenerator');

const VERSION = "2.0.0";

async function main() {
    console.log(chalk.cyan(`
    ╔══════════════════════════════════════════╗
    ║          AURO PRO v${VERSION}                ║
    ║     Premium YouTube Shorts Creator       ║
    ╚══════════════════════════════════════════╝
    `));

    let config = await loadConfig();

    if (!config.onboarding_complete) {
        config = await startOnboarding(config);
    }

    console.log(chalk.green(`Welcome back! Using LLM: ${config.llm_provider} (${config.llm_model})`));

    showMainMenu(config);
}

async function showMainMenu(config) {
    const { action } = await inquirer.prompt([
        {
            type: 'list',
            name: 'action',
            message: 'Main Menu',
            choices: [
                { name: ' YouTube Shorts Automater (Premium)', value: 'YouTube Shorts Automater' },
                { name: ' Instagram (Coming Soon)', value: 'Instagram (Coming Soon)' },
                { name: ' Settings', value: 'Settings' },
                { name: ' Exit', value: 'Exit' }
            ]
        }
    ]);

    switch (action) {
        case 'YouTube Shorts Automater':
            await startYTShorts(config);
            break;
        case 'Instagram (Coming Soon)':
            console.log(chalk.magenta("Instagram integration is coming soon!"));
            await showMainMenu(config);
            break;
        case 'Settings':
            const newConfig = await startOnboarding(config);
            await showMainMenu(newConfig);
            break;
        case 'Exit':
            process.exit(0);
    }
}

async function startYTShorts(config) {
    console.log(chalk.blue("\n--- YouTube Shorts Automater (Premium Mode) ---"));

    const { mode } = await inquirer.prompt([
        {
            type: 'list',
            name: 'mode',
            message: 'Choose topic source:',
            choices: [
                { name: ' Auto Trending (fetch trending topics)', value: 'trending' },
                { name: ' Manual Input (enter your own topic)', value: 'manual' }
            ]
        }
    ]);

    let topic;

    if (mode === 'trending') {
        const trendingService = new TrendingService();
        const topics = await trendingService.getTrendingTopics();

        if (topics.length > 0) {
            const { selectedTopic } = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'selectedTopic',
                    message: 'Select a trending topic:',
                    choices: topics.map(t => ({ name: t, value: t }))
                }
            ]);
            topic = selectedTopic;
        } else {
            console.log(chalk.yellow("Could not fetch trending topics."));
        }
    }

    if (!topic) {
        const { niche } = await inquirer.prompt([
            {
                type: 'input',
                name: 'niche',
                message: 'Enter the topic/niche for your video:',
                default: 'Interesting Facts'
            }
        ]);
        topic = niche;
    }

    console.log(chalk.green(`Selected: ${topic}`));

    await createPremiumVideo(config, topic);
}

async function createPremiumVideo(config, topic) {
    try {
        const tempDir = path.join(process.cwd(), '.mp', 'temp');
        await fs.ensureDir(tempDir);

        console.log(chalk.yellow("\n[1/6] Generating premium script..."));
        const script = await generatePremiumScript(config, topic);

        if (!script || script.length < 10) {
            throw new Error("Generated script is too short. Please try again.");
        }

        console.log(chalk.gray("Script preview: " + script.substring(0, 100) + "..."));

        console.log(chalk.yellow("\n[2/6] Synthesizing excited voice..."));
        const audioPath = path.join(tempDir, 'audio.mp3');
        await synthesizeAudio(config, script, audioPath);

        const audioDuration = await getAudioDuration(audioPath);
        console.log(chalk.gray(`Audio duration: ${audioDuration.toFixed(1)}s`));

        console.log(chalk.yellow("\n[3/6] Finding topic-relevant background..."));
        const bgPath = await findRelevantBackground(config, topic, tempDir);

        console.log(chalk.yellow("\n[4/6] Generating colorful subtitles..."));
        const subPath = path.join(tempDir, 'subs.ass');
        const subContent = generateSRT(script, audioDuration);
        await fs.writeFile(subPath, subContent);

        console.log(chalk.yellow("\n[5/6] Creating background music..."));
        const bgMusicPath = path.join(tempDir, 'bgmusic.mp3');
        await createBackgroundMusic(audioDuration, bgMusicPath);

        const mixedAudioPath = path.join(tempDir, 'mixed_audio.mp3');
        await mixAudioWithMusic(audioPath, bgMusicPath, mixedAudioPath);

        console.log(chalk.yellow("\n[6/6] Assembling premium video..."));
        const outputPath = path.join(tempDir, 'final_video.mp4');
        await assembleVideo(bgPath, mixedAudioPath, subPath, outputPath, topic, audioDuration);

        console.log(chalk.yellow("\n[7/7] Generating thumbnail..."));
        const thumbnailPath = path.join(tempDir, 'thumbnail.jpg');
        const videoService = new VideoService();
        await videoService.createThumbnail(outputPath, thumbnailPath);

        console.log(chalk.green(`\nVideo created: ${outputPath}`));

        const { upload } = await inquirer.prompt([{
            type: 'confirm',
            name: 'upload',
            message: 'Upload to YouTube?',
            default: true
        }]);

        if (upload) {
            await uploadToYouTube(config, outputPath, topic, script);
        }

    } catch (error) {
        console.error(chalk.red("\nError:"), error.message);
    }

    await showMainMenu(config);
}

async function generatePremiumScript(config, topic) {
    const apiKey = config.api_keys[config.llm_provider.toLowerCase()];

    const prompt = `You are a viral YouTube Shorts scriptwriter. Write a 30-second script about: "${topic}"

REQUIREMENTS:
- Start with a HOOK that grabs attention in the first 2 seconds
- Use conversational, excited tone like you're telling a friend an amazing fact
- Include 1-2 mind-blowing facts or surprising information
- End with a punchline or call to action
- Keep it under 80 words for natural pacing
- Make it feel like a conversation, not a lecture

OUTPUT FORMAT:
- ONLY the spoken words
- NO stage directions, labels, brackets, emojis, or timestamps
- NO markdown formatting
- Just clean, spoken text ready for voice synthesis`;

    let rawScript = await llmRunner.generateScript(
        config.llm_provider,
        config.llm_model,
        apiKey,
        prompt
    );

    let script = rawScript
        .replace(/\[.*?\]/g, '')
        .replace(/\(.*?\)/g, '')
        .replace(/\d{1,2}:\d{2}\s*[-–—]\s*\d{1,2}:\d{2}/g, '')
        .replace(/^[a-zA-Z\s#0-9-]+:\s*/gm, '')
        .replace(/\*\*[a-zA-Z\s#0-9-]+:\*\*/g, '')
        .replace(/[^\x00-\x7F]/g, "")
        .replace(/[*_~`#]/g, '')
        .trim()
        .replace(/\s+/g, ' ');

    return script;
}

async function getAudioDuration(audioPath) {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(audioPath, (err, metadata) => {
            if (err) {
                console.log(chalk.yellow('Could not get audio duration, using estimate'));
                resolve(30);
            } else {
                resolve(metadata.format.duration || 30);
            }
        });
    });
}

async function createBackgroundMusic(duration, outputPath) {
    return new Promise((resolve, reject) => {
        const cmd = `ffmpeg -f lavfi -i "sine=frequency=220:duration=${duration}" -af "volume=0.15,afade=t=in:st=0:d=2,afade=t=out:st=${Math.max(0, duration - 2)}:d=2" -y "${outputPath}"`;
        
        require('child_process').exec(cmd, (err) => {
            if (err) {
                console.log(chalk.yellow('BG music creation failed, using voice only'));
                resolve(null);
            } else {
                resolve(outputPath);
            }
        });
    });
}

async function mixAudioWithMusic(voicePath, musicPath, outputPath) {
    if (!musicPath || !await fs.pathExists(musicPath)) {
        console.log(chalk.yellow('No background music, using voice only'));
        return voicePath;
    }

    return new Promise((resolve, reject) => {
        const cmd = `ffmpeg -i "${voicePath}" -i "${musicPath}" -filter_complex "[0:a]volume=1.0[voice];[1:a]volume=0.25[music];[voice][music]amix=inputs=2:duration=first:dropout_transition=2" -y "${outputPath}"`;
        
        require('child_process').exec(cmd, (err) => {
            if (err) {
                console.log(chalk.yellow('Audio mix failed, using voice only'));
                resolve(voicePath);
            } else {
                resolve(outputPath);
            }
        });
    });
}

async function synthesizeAudio(config, script, audioPath) {
    if (config.api_keys.cartesia) {
        console.log(chalk.blue("Using Cartesia with excited voice..."));
        const cartesia = new CartesiaService(config);
        await cartesia.synthesize(script, audioPath);
    } else {
        console.log(chalk.gray("Cartesia key missing. Using standard TTS..."));
        const tts = new TTSService();
        await tts.synthesize(script, audioPath);
    }
}

async function findRelevantBackground(config, topic, tempDir) {
    const defaultBg = path.join(process.cwd(), 'assets', 'background.mp4');

    if (config.api_keys.pexels) {
        console.log(chalk.blue(`Searching for "${topic}" footage...`));
        const stockVideo = new StockVideoService(config);
        const downloaded = await stockVideo.getTopicRelevantVideo(topic, path.join(tempDir, 'stock_bg.mp4'));

        if (downloaded) {
            console.log(chalk.green("Topic-relevant video found!"));
            return path.join(tempDir, 'stock_bg.mp4');
        }
    }

    console.log(chalk.gray("Using default background."));
    return defaultBg;
}

async function assembleVideo(bgPath, audioPath, subPath, outputPath, topic, audioDuration) {
    if (!await fs.pathExists(bgPath)) {
        throw new Error(`Background video not found at ${bgPath}`);
    }

    const videoService = new VideoService();
    await videoService.generatePremiumShort(bgPath, audioPath, subPath, outputPath, {
        audioDuration: audioDuration || 30,
        title: topic
    });
}

async function uploadToYouTube(config, videoPath, topic, script) {
    console.log(chalk.yellow("Uploading to YouTube..."));

    const title = generateYouTubeTitle(topic);
    const description = generateYouTubeDescription(script, topic);
    const tags = generateYouTubeTags(topic);

    const ytService = new YouTubeService(config);
    await ytService.init();

    try {
        const result = await ytService.uploadVideo(videoPath, title, description, tags);
        console.log(chalk.green(`Video uploaded! ID: ${result.id}`));
        console.log(chalk.cyan(`URL: https://youtube.com/shorts/${result.id}`));
    } catch (error) {
        console.error(chalk.red("Upload failed:"), error.message);
    }
}

function generateYouTubeTitle(topic) {
    let cleanTopic = topic
        .replace(/ - [^-]+$/, '')
        .replace(/[^a-zA-Z0-9\s]/g, '')
        .trim();

    if (cleanTopic.length > 40) {
        cleanTopic = cleanTopic.substring(0, 40).trim();
    }

    const templates = [
        `You Won't Believe This About ${cleanTopic}`,
        `${cleanTopic} Will Blow Your Mind`,
        `This Changes Everything About ${cleanTopic}`,
        `The Truth About ${cleanTopic}`,
        `${cleanTopic} Explained`
    ];

    let title = templates[Math.floor(Math.random() * templates.length)];
    if (title.length > 100) {
        title = title.substring(0, 97) + '...';
    }

    return title;
}

function generateYouTubeDescription(script, topic) {
    let cleanTopic = topic.replace(/ - [^-]+$/, '').replace(/[^a-zA-Z0-9\s]/g, '').trim();
    const tags = cleanTopic.split(' ').filter(w => w.length > 3).map(w => `#${w}`).join(' ');
    return `${script}\n\n#shorts ${tags} #viral #facts`;
}

function generateYouTubeTags(topic) {
    const baseTags = ['shorts', 'viral', 'facts', 'amazing', 'interesting'];
    const topicTags = topic.toLowerCase().split(' ').filter(w => w.length > 3);
    return [...baseTags, ...topicTags];
}

main().catch(err => {
    console.error(chalk.red("An error occurred:"), err);
});
