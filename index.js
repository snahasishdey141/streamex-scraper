// --- NEW: Vidsrc DL Extractor ---
const cheerio = require('cheerio'); // You might need to run: npm install cheerio
const axios = require('axios');

app.get('/extract-dl/:type/:id', async (req, res) => {
    const { type, id } = req.params;
    const { s, e } = req.query; // Season and Episode

    // 1. Construct the Target URL
    // Format is usually: https://dl.vidsrc.vip/movie/{id} or /tv/{id}/{s}/{e}
    let targetUrl = "";
    if (type === 'movie') {
        targetUrl = `https://dl.vidsrc.vip/movie/${id}`;
    } else {
        targetUrl = `https://dl.vidsrc.vip/tv/${id}/${s}/${e}`;
    }

    try {
        // 2. Fetch the HTML of the download page
        const response = await axios.get(targetUrl, {
            headers: {
                // Fake a browser so they don't block us
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
            }
        });

        // 3. Parse the HTML to find buttons
        const $ = cheerio.load(response.data);
        const qualities = [];

        // Note: We look for <a> tags that likely contain "Download" or resolution text
        // You might need to adjust the selector '.download-link' based on their actual source code
        // Since I can't see their source, we grab ALL links and filter for qualities.
        
        $('a').each((i, element) => {
            const link = $(element).attr('href');
            const text = $(element).text().trim();

            if (link && link.startsWith('http')) {
                // Detect Resolution in Text (e.g., "Download 1080p", "720p")
                if (text.includes('1080p')) qualities.push({ label: '1080p Full HD', url: link, size: 'High' });
                else if (text.includes('720p')) qualities.push({ label: '720p HD', url: link, size: 'Medium' });
                else if (text.includes('480p') || text.includes('360p')) qualities.push({ label: '480p SD', url: link, size: 'Low' });
                else if (text.toLowerCase().includes('download')) qualities.push({ label: 'Standard', url: link, size: 'Unknown' });
            }
        });

        // 4. Send the found links back to StreameX
        if (qualities.length > 0) {
            res.json({ success: true, sources: qualities });
        } else {
            res.status(404).json({ success: false, error: "No links found on page" });
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, error: "Failed to fetch page" });
    }
});
