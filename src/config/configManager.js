const fs = require('fs-extra');
const path = require('path');

const CONFIG_DIR = path.join(process.cwd(), '.mp');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

const default_config = {
    llm_provider: null,
    llm_model: null,
    image_provider: null,
    image_model: null,
    api_keys: {},
    youtube: {
        oauth_token: null
    },
    onboarding_complete: false
};

async function loadConfig() {
    if (await fs.pathExists(CONFIG_FILE)) {
        try {
            return await fs.readJson(CONFIG_FILE);
        } catch (error) {
            console.error('Error reading config file:', error);
            return default_config;
        }
    }
    return default_config;
}

async function saveConfig(config) {
    await fs.ensureDir(CONFIG_DIR);
    await fs.writeJson(CONFIG_FILE, config, { spaces: 4 });
}

module.exports = {
    loadConfig,
    saveConfig,
    CONFIG_DIR,
    CONFIG_FILE
};
