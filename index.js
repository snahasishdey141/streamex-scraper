const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware (Allow your frontend to talk to this backend)
app.use(cors());
app.use(express.json());

// 1. Base Route (To check if server is alive)
app.get('/', (req, res) => {
    res.send('StreameX Scraper is Running!');
});

// 2. The VIDSRC DL Extractor (The one you need)
app.get('/extract-dl/:type/:id', async (req, res) => {
    const { type, id } = req.params;
    const { s, e } = req.query; // s=season, e=episode

    // Construct the Target URL based on type
    let targetUrl = "";
    if (type === 'movie') {
        targetUrl = `https://dl.vidsrc.vip/movie/${id}`;
    } else {
        targetUrl = `https://dl.vidsrc.vip/tv/${id}/${s}/${e}`;
    }

    try {
        console.log(`Fetching: ${targetUrl}`); // Debug log

        // Fetch the HTML of the download page
        const response = await axios.get(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
            }
        });

        // Parse HTML to find buttons
        const $ = cheerio.load(response.data);
        const qualities = [];

        $('a').each((i, element) => {
            const link = $(element).attr('href');
            const text = $(element).text().trim();

            if (link && link.startsWith('http')) {
                // Filter for resolution buttons
                if (text.includes('1080p')) qualities.push({ label: '1080p Full HD', url: link });
                else if (text.includes('720p')) qualities.push({ label: '720p HD', url: link });
                else if (text.includes('480p') || text.includes('360p')) qualities.push({ label: '480p SD', url: link });
                else if (text.toLowerCase().includes('download')) qualities.push({ label: 'Standard', url: link });
            }
        });

        // Send response
        if (qualities.length > 0) {
            res.json({ success: true, sources: qualities });
        } else {
            res.status(404).json({ success: false, error: "No download links found on page." });
        }

    } catch (error) {
        console.error("Scraper Error:", error.message);
        res.status(500).json({ success: false, error: "Failed to extract links." });
    }
});

// 3. Start the Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
