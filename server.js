const express = require('express');
const axios = require('axios');
const app = express();

function splitText(text, maxLength = 150) {
    const words = text.split(' ');
    const chunks = [];
    let currentChunk = '';

    for (const word of words) {
        if ((currentChunk + word).length < maxLength) {
            currentChunk += (currentChunk ? ' ' : '') + word;
        } else {
            if (currentChunk) chunks.push(currentChunk);
            currentChunk = word;
        }
    }
    if (currentChunk) chunks.push(currentChunk);
    return chunks;
}

app.get('/api/tts', async (req, res) => {
    try {
        const fullText = req.query.text;
        const lang = req.query.lang || 'hi';

        if (!fullText) {
            return res.status(400).json({ error: "Text is required" });
        }

        const textChunks = splitText(fullText, 150);

        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Transfer-Encoding', 'chunked');

        for (const chunk of textChunks) {
            const googleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(chunk)}`;
            
            const response = await axios({
                method: 'get',
                url: googleUrl,
                responseType: 'stream',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });

            await new Promise((resolve, reject) => {
                response.data.pipe(res, { end: false });
                response.data.on('end', resolve);
                response.data.on('error', reject);
            });
        }

        res.end();

    } catch (error) {
        console.error("TTS Error:", error.message);
        if (!res.headersSent) {
            res.status(500).json({ error: "Failed to generate full TTS" });
        }
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AZX Proxy Server running on port ${PORT}`));