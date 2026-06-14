const axios = require('axios');

async function getGroqModels(apiKey) {
    try {
        const response = await axios.get('https://api.groq.com/openai/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        return response.data.data.map(m => m.id);
    } catch (error) {
        console.error('Error fetching Groq models:', error.message);
        return ['llama3-70b-8192', 'llama3-8b-8192', 'mixtral-8x7b-32768'];
    }
}

async function getOpenAIModels(apiKey) {
    try {
        const response = await axios.get('https://api.openai.com/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        return response.data.data.filter(m => m.id.startsWith('gpt')).map(m => m.id);
    } catch (error) {
        console.error('Error fetching OpenAI models:', error.message);
        return ['gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'];
    }
}

async function getGeminiModels(apiKey) {
    try {
        const response = await axios.get(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        return response.data.models.filter(m => m.name.includes('gemini')).map(m => m.name.replace('models/', ''));
    } catch (error) {
        console.error('Error fetching Gemini models:', error.message);
        return ['gemini-1.5-flash', 'gemini-1.5-pro'];
    }
}

async function getOllamaModels() {
    try {
        const response = await axios.get('http://localhost:11434/api/tags');
        return response.data.models.map(m => m.name);
    } catch (error) {
        console.error('Error fetching Ollama models. Is it running?');
        return [];
    }
}

async function getClaudeModels(apiKey) {
    // Anthropic doesn't have a public models list endpoint like OpenAI
    return ['claude-3-5-sonnet-20240620', 'claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'];
}

module.exports = {
    getGroqModels,
    getOpenAIModels,
    getGeminiModels,
    getOllamaModels,
    getClaudeModels
};
