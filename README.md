<div align="center">

# AURO

### Premium YouTube Shorts Creator

**Automate the creation of viral YouTube Shorts with AI-powered scripts, realistic voices, and cinematic video effects.**

Auro is a powerful Node.js tool that generates complete YouTube Shorts from just a topic. It uses AI to write engaging scripts, generates human-like voiceovers with Cartesia, fetches topic-relevant stock footage, adds colorful animated subtitles, and assembles everything into a professional video ready for upload.

[![License](https://img.shields.io/badge/license-MIT-green.svg?style=for-the-badge)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-v18+-green.svg?style=for-the-badge)](https://nodejs.org)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-required-orange.svg?style=for-the-badge)](https://ffmpeg.org)

---

[Features](#features) | [Installation](#installation) | [Configuration](#configuration) | [Usage](#usage) | [API Keys](#api-keys)

</div>

---

## Features

| Feature | Description |
|---------|-------------|
| **Auto Trending** | Fetches current trending topics from Google |
| **AI Scripts** | Generates viral, engaging scripts using LLMs |
| **Premium Voice** | Cartesia TTS with excited, catchy voice |
| **Cinematic Video** | Color grading, fade effects, HD quality |
| **Colorful Subtitles** | ASS format with animated, highlighted text |
| **Background Music** | Ambient music at 25% volume |
| **Smart Thumbnails** | Auto-generated from video |
| **YouTube Upload** | Direct upload with SEO-optimized titles |

---

## Installation

### Prerequisites

- **Node.js** v18 or higher
- **FFmpeg** installed on your system

```bash
# Check Node.js
node --version

# Check FFmpeg
ffmpeg -version
```

### Install FFmpeg (if not installed)

```bash
# Ubuntu/Debian
sudo apt update && sudo apt install ffmpeg

# macOS (Homebrew)
brew install ffmpeg

# Termux (Android)
pkg install ffmpeg
```

### Setup Project

```bash
# Clone the repository
git clone https://github.com/Darshan7017/auro.git

# Navigate to project
cd auro

# Install dependencies
npm install

# Run the application
npm start
```

---

## Configuration

On first run, the app will guide you through an interactive setup:

```
+----------------------------------------------+
|          AURO PRO v2.0.0                      |
|     Premium YouTube Shorts Creator            |
+----------------------------------------------+
```

### Menu Options

```
Main Menu
  +-- YouTube Shorts Automater (Premium)
  |     +-- Auto Trending (fetch trending topics)
  |     +-- Manual Input (enter your own topic)
  +-- Instagram (Coming Soon)
  +-- Settings
  +-- Exit
```

---

## API Keys

### Required

| Provider | Purpose | Get Key |
|----------|---------|---------|
| **LLM Provider** | Script generation | Choose one below |
| **Cartesia** | Premium voice synthesis | [cartesia.ai](https://cartesia.ai) |

### Optional (Enhanced Features)

| Provider | Purpose | Get Key |
|----------|---------|---------|
| **Pexels** | Stock video footage | [pexels.com/api](https://www.pexels.com/api/) |

### Supported LLM Providers

| Provider | Free Tier | Get Key |
|----------|-----------|---------|
| **Groq** | Yes | [console.groq.com](https://console.groq.com) |
| **OpenAI** | No | [platform.openai.com](https://platform.openai.com) |
| **Gemini** | Yes | [aistudio.google.com](https://aistudio.google.com) |
| **Claude** | No | [console.anthropic.com](https://console.anthropic.com) |

---

## Usage

### Start the Application

```bash
npm start
```

### Workflow

```
[1/7] Generating premium script...
[2/7] Synthesizing excited voice...
[3/7] Finding topic-relevant background...
[4/7] Generating colorful subtitles...
[5/7] Creating background music...
[6/7] Assembling premium video...
[7/7] Generating thumbnail...
```

### Example Session

```
? Choose topic source: Auto Trending (fetch trending topics)
Fetching current trending topics...
? Select a trending topic: Elon Musk first trillionaire
Selected: Elon Musk first trillionaire

[1/7] Generating premium script...
Script preview: Did you know Elon Musk just became the world's first...

Video created: /path/to/final_video.mp4
? Upload to YouTube? Yes
Video uploaded! ID: xxxxx
URL: https://youtube.com/shorts/xxxxx
```

---

## Project Structure

```
auro/
+-- src/
|   +-- index.js              # Main entry point
|   +-- cli/
|   |   +-- onboarding.js     # Interactive setup
|   +-- config/
|   |   +-- configManager.js  # Config handling
|   +-- services/
|   |   +-- cartesiaService.js    # Voice synthesis
|   |   +-- llmRunner.js          # LLM integration
|   |   +-- stockVideoService.js  # Pexels videos
|   |   +-- trendingService.js    # Trending topics
|   |   +-- videoService.js       # Video assembly
|   |   +-- youtubeService.js     # YouTube upload
|   +-- utils/
|       +-- srtGenerator.js   # Subtitle generation
+-- assets/                   # Default backgrounds
+-- .mp/
|   +-- config.json           # Your configuration
|   +-- temp/                 # Temporary files
+-- package.json
+-- README.md
+-- LICENSE
```

---

## Video Effects

### Subtitles (ASS Format)

- **3 Animated Styles**: Default (white), Highlight (yellow), Emphasis (green)
- **Auto-highlighting**: Words like "amazing", "secret", "truth" get larger font
- **Thick outline**: 4px with shadow for depth

### Cinematic Effects

- Color grading (brightness +5%, saturation +40%)
- Vignette darkening
- Sharpening filter
- Fade in/out transitions
- HD encoding (H.264, CRF 22)

---

## Troubleshooting

### FFmpeg Errors

```bash
# If you get "command not found"
which ffmpeg

# If video fails to render, check audio file exists
ls -la .mp/temp/
```

### API Key Errors

```bash
# Check your config
cat .mp/config.json

# Reset configuration
rm .mp/config.json
npm start
```

### Subtitle Sync Issues

If subtitles are out of sync, the audio duration detection should handle this automatically. If issues persist:

```bash
# Check audio duration
ffprobe -i .mp/temp/audio.mp3 -show_entries format=duration -v quiet -of csv="p=0"
```

---

## License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## Acknowledgments

- [Cartesia](https://cartesia.ai) - Premium voice synthesis
- [Pexels](https://pexels.com) - Stock video footage
- [Groq](https://groq.com) - Fast LLM inference
- [FFmpeg](https://ffmpeg.org) - Video processing

---

## Disclaimer

This project is for **educational purposes only**. Users are responsible for complying with YouTube's Terms of Service and all applicable laws. The authors are not responsible for any misuse of this software.

---

<div align="center">

**Built by Darshan7017**

[Report Bug](https://github.com/Darshan7017/auro/issues) | [Request Feature](https://github.com/Darshan7017/auro/issues)

</div>
