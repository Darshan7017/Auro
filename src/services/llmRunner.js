const axios = require('axios');

async function generateScript(provider, model, apiKey, prompt) {
    switch (provider) {
        case 'Groq':
            return await callOpenAICompatible('https://api.groq.com/openai/v1', model, apiKey, prompt);
        case 'OpenAI':
            return await callOpenAICompatible('https://api.openai.com/v1', model, apiKey, prompt);
        case 'Gemini':
            return await callGemini(model, apiKey, prompt);
        case 'Ollama':
            return await callOllama(model, prompt);
        case 'Claude':
            return await callClaude(model, apiKey, prompt);
        default:
            throw new Error(`Unsupported provider: ${provider}`);
    }
}

async function callOpenAICompatible(baseUrl, model, apiKey, prompt) {
    const response = await axios.post(`${baseUrl}/chat/completions`, {
        model,
        messages: [{ role: 'user', content: prompt }]
    }, {
        headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    return response.data.choices[0].message.content;
}

async function callGemini(model, apiKey, prompt) {
    const response = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        contents: [{ parts: [{ text: prompt }] }]
    });
    return response.data.candidates[0].content.parts[0].text;
}

async function callOllama(model, prompt) {
    const response = await axios.post('http://localhost:11434/api/generate', {
        model,
        prompt,
        stream: false
    });
    return response.data.response;
}

async function callClaude(model, apiKey, prompt) {
    const response = await axios.post('https://api.anthropic.com/v1/messages', {
        model,
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }]
    }, {
        headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json'
        }
    });
    return response.data.content[0].text;
}

module.exports = { generateScript };
