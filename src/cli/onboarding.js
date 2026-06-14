const inquirer = require('inquirer');
const chalk = require('chalk');
const { saveConfig } = require('../config/configManager');
const llmService = require('../services/llmService');

async function startOnboarding(existingConfig = {}) {
    console.log(chalk.yellow("\nHey! It looks like you're setting up Auro. Let's get you configured!\n"));

    const config = {
        api_keys: existingConfig.api_keys || {},
        onboarding_complete: true,
        youtube: existingConfig.youtube || {}
    };

    // 1. LLM Provider
    const { llm_provider } = await inquirer.prompt([
        {
            type: 'list',
            name: 'llm_provider',
            message: 'Which LLM provider would you like to use?',
            choices: ['Groq', 'OpenAI', 'Gemini', 'Ollama', 'Claude'],
            default: existingConfig.llm_provider
        }
    ]);

    config.llm_provider = llm_provider;

    let apiKey = '';
    if (llm_provider !== 'Ollama') {
        const defaultKey = config.api_keys[llm_provider.toLowerCase()] || '';
        const { key } = await inquirer.prompt([
            {
                type: 'input',
                name: 'key',
                message: `Enter your ${llm_provider} API Key:`,
                default: defaultKey,
                filter: input => input.trim(),
                validate: input => input.length > 0 ? true : 'API Key cannot be empty.'
            }
        ]);
        apiKey = key;
        config.api_keys[llm_provider.toLowerCase()] = apiKey;
    }

    // Fetch Models
    let models = [];
    console.log(chalk.blue(`Fetching available models for ${llm_provider}...`));
    
    switch (llm_provider) {
        case 'Groq': models = await llmService.getGroqModels(apiKey); break;
        case 'OpenAI': models = await llmService.getOpenAIModels(apiKey); break;
        case 'Gemini': models = await llmService.getGeminiModels(apiKey); break;
        case 'Ollama': models = await llmService.getOllamaModels(); break;
        case 'Claude': models = await llmService.getClaudeModels(apiKey); break;
    }

    if (models.length === 0) {
        console.log(chalk.red("No models found or error fetching models. Please check your API key or provider status."));
        process.exit(1);
    }

    const { llm_model } = await inquirer.prompt([
        {
            type: 'list',
            name: 'llm_model',
            message: 'Select an LLM model:',
            choices: models,
            default: existingConfig.llm_model
        }
    ]);
    config.llm_model = llm_model;

    // 2. Image Provider
    const { image_provider } = await inquirer.prompt([
        {
            type: 'list',
            name: 'image_provider',
            message: 'Which Image Generation provider would you like to use?',
            choices: ['OpenAI (DALL-E)', 'Gemini (NanoBanana)', 'Stability AI'],
            default: existingConfig.image_provider
        }
    ]);

    config.image_provider = image_provider;

    const imgProviderKey = image_provider.split(' ')[0].toLowerCase();
    const defaultImgKey = config.api_keys[imgProviderKey] || '';

    const { imgKey } = await inquirer.prompt([
        {
            type: 'input',
            name: 'imgKey',
            message: `Enter your ${image_provider} API Key:`,
            default: defaultImgKey,
            filter: input => input.trim(),
            validate: input => input.length > 0 ? true : 'API Key cannot be empty.'
        }
    ]);
    config.api_keys[imgProviderKey] = imgKey;

    // 3. Premium Services (Optional)
    const { setup_premium } = await inquirer.prompt([
        {
            type: 'confirm',
            name: 'setup_premium',
            message: 'Would you like to set up Premium Services (Cartesia TTS & Pexels Stock Video)?',
            default: false
        }
    ]);

    if (setup_premium) {
        const { cartesia_key, pexels_key } = await inquirer.prompt([
            {
                type: 'input',
                name: 'cartesia_key',
                message: 'Enter your Cartesia API Key (for realistic AI voices):',
                default: existingConfig.api_keys?.cartesia,
                filter: input => input.trim()
            },
            {
                type: 'input',
                name: 'pexels_key',
                message: 'Enter your Pexels API Key (for high-quality stock footage):',
                default: existingConfig.api_keys?.pexels,
                filter: input => input.trim()
            }
        ]);
        if (cartesia_key) config.api_keys.cartesia = cartesia_key;
        if (pexels_key) config.api_keys.pexels = pexels_key;

        if (cartesia_key) {
            console.log(chalk.blue("Fetching available voices from Cartesia..."));
            const CartesiaService = require('../services/cartesiaService');
            const tempConfig = { api_keys: { cartesia: cartesia_key } };
            const cartesia = new CartesiaService(tempConfig);
            const voices = await cartesia.getVoices();
            
            if (voices.length > 0) {
                const { voice_id } = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'voice_id',
                        message: 'Select a Cartesia Voice:',
                        choices: voices.map(v => ({ name: `${v.name} (${v.description})`, value: v.id })),
                        default: existingConfig.cartesia_voice_id || 'db6b0ed5-d5d3-463d-ae85-518a07d3c2b4'
                    }
                ]);
                config.cartesia_voice_id = voice_id;
            } else {
                console.log(chalk.yellow("Could not fetch voices. Using default voice ID."));
                config.cartesia_voice_id = existingConfig.cartesia_voice_id || 'db6b0ed5-d5d3-463d-ae85-518a07d3c2b4';
            }
        }
    }

    // 4. YouTube Setup
    const { setup_youtube } = await inquirer.prompt([
        {
            type: 'confirm',
            name: 'setup_youtube',
            message: 'Would you like to set up YouTube automation now?',
            default: !!existingConfig.youtube?.client_id
        }
    ]);

    if (setup_youtube) {
        console.log(chalk.cyan("\n========================================================="));
        console.log(chalk.bold("   GOOGLE CLOUD PROJECT SETUP INSTRUCTIONS"));
        console.log(chalk.cyan("========================================================="));
        console.log("1. Go to: " + chalk.blue("https://console.cloud.google.com/"));
        console.log("2. Create a " + chalk.bold("New Project") + ".");
        console.log("3. Search for " + chalk.bold("'YouTube Data API v3'") + " and click " + chalk.bold("ENABLE") + ".");
        console.log("4. Go to " + chalk.bold("'OAuth consent screen'") + " (left sidebar):");
        console.log("   - Select 'External', fill 'App Name' and 'User support email'.");
        console.log("   - Add " + chalk.bold("'.../auth/youtube.upload'") + " to Scopes.");
        console.log("   - " + chalk.yellow("IMPORTANT:") + " Add your email to 'Test users' if in testing mode.");
        console.log("5. Go to " + chalk.bold("'Credentials'") + " -> " + chalk.bold("'Create Credentials'") + " -> " + chalk.bold("'OAuth client ID'"));
        console.log("   - Application type: " + chalk.bold("Web application"));
        console.log("   - Authorized redirect URIs: " + chalk.green("http://localhost:3000/oauth2callback"));
        console.log("6. Copy the " + chalk.bold("Client ID") + " and " + chalk.bold("Client Secret") + " below.");
        console.log(chalk.cyan("=========================================================\n"));

        const { client_id, client_secret } = await inquirer.prompt([
            {
                type: 'input',
                name: 'client_id',
                message: 'Enter your Google Client ID:',
                default: existingConfig.youtube?.client_id,
                validate: input => input.length > 0 ? true : 'Client ID is required.'
            },
            {
                type: 'input',
                name: 'client_secret',
                message: 'Enter your Google Client Secret:',
                default: existingConfig.youtube?.client_secret,
                validate: input => input.length > 0 ? true : 'Client Secret is required.'
            }
        ]);

        config.youtube.client_id = client_id;
        config.youtube.client_secret = client_secret;
        
        const YouTubeService = require('../services/youtubeService');
        const ytService = new YouTubeService(config);
        await ytService.init();
        
        try {
            await ytService.authenticate();
            console.log(chalk.green("YouTube authentication successful!"));
        } catch (error) {
            console.log(chalk.red("YouTube authentication failed: " + error.message));
        }
    }

    // Save Config
    await saveConfig(config);
    console.log(chalk.green("\nOnboarding complete! Configuration saved to .mp/config.json\n"));
    
    return config;
}

module.exports = { startOnboarding };
