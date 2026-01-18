require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const dataLoader = require('./data/dataLoader'); // Dummy Data Loader
const Product = require('./models/Product');
const PriceHistory = require('./models/PriceHistory');
const cronJob = require('./cron'); // Initialize Cron

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const DATA_MODE = process.env.DATA_MODE || 'live'; // 'live' or 'dummy'

console.log(`[System] Starting in ${DATA_MODE.toUpperCase()} MODE`);

// Connect to DB if in Live Mode (or if we want to store data in dummy mode too, but requested separation)
// User Rule: "Production → always real-time", "Development → dummy optional"
// robust logic: Always connect DB for 'live' features, but use Query switch for data retrieval
if (DATA_MODE === 'live') {
    connectDB().then(() => {
        // Seed initial data for Backend-Driven mode
        require('./utils/seeder').seedDatabase();
    });
}

// Routes

// Route: Health Check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', mode: 'LIVE' });
});

const Alert = require('./models/Alert');
const { Parser } = require('json2csv'); // CSV Export

// ... (other imports)

// Route: Market Overview (Automated Intelligence)
app.get('/market-prices', async (req, res) => {
    try {
        const ALLOWED_PROVIDERS = ['hostinger', 'godaddy', 'bluehost', 'namecheap'];
        const products = await Product.find({
            active: true,
            provider: { $in: ALLOWED_PROVIDERS }
        }).sort({ currentPrice: 1 });

        // Advanced Grouping & Analysis
        const grouped = await Promise.all(products.map(async (p) => {
            // Get History for Trend
            const history = await PriceHistory.find({ product: p._id }).sort({ date: 1 });

            // Calculate Opportunity Score (0-100)
            let score = 50;
            let insights = [];

            // 1. Price vs Average (Value)
            const priceRatio = p.currentPrice / (p.averagePrice || p.currentPrice);
            if (priceRatio < 0.9) { score += 20; insights.push('Price is 10% below average'); }
            if (priceRatio > 1.1) { score -= 20; insights.push('Price is higher than usual'); }

            // 2. Historical Low (Timing)
            if (p.currentPrice <= p.lowestPrice * 1.05) { score += 15; insights.push('Near historical low'); }

            // 3. Renewal Shock (Long-term Cost)
            const renewalJump = p.renewalPrice ? ((p.renewalPrice - p.currentPrice) / (p.currentPrice || 1)) : 0;
            if (renewalJump > 1.0) { score -= 15; insights.push('Renewal is > 2x intro price'); } // >100% increase
            if (renewalJump > 2.0) { score -= 30; insights.push('High Renewal Risk'); }

            // Bounds
            score = Math.max(0, Math.min(100, score));

            // Tagging
            let offerTag = null;
            if (score > 80) offerTag = 'Great Deal';
            else if (score < 30) offerTag = 'Bad Value';

            // Sparkline (Last 7 points)
            const sparkline = history.slice(-7).map(h => h.price);

            return {
                provider: p.provider,
                data: {
                    _id: p._id,
                    name: p.name,
                    tier: p.tier,
                    specs: p.specs,
                    price: p.currentPrice,
                    renewal: p.renewalPrice,
                    trend: p.currentPrice < p.averagePrice ? 'down' : (p.currentPrice > p.averagePrice ? 'up' : 'stable'),
                    sparkline,
                    history: history.map(h => ({ date: h.date, price: h.price })), // Full history for graphs
                    offer: offerTag,
                    score,
                    insights,
                    renewalRisk: renewalJump > 1.0 ? 'HIGH' : 'LOW',
                    url: p.url,
                    type: p.type,
                    lastUpdated: p.lastChecked
                }
            };
        }));

        const providerMap = grouped.reduce((acc, item) => {
            if (!acc[item.provider]) acc[item.provider] = [];
            acc[item.provider].push(item.data);
            return acc;
        }, {});

        const bestHosting = products
            .filter(p => p.type === 'hosting' && p.currentPrice > 10)
            .sort((a, b) => a.currentPrice - b.currentPrice)[0];

        res.json({
            success: true,
            providers: providerMap,
            bestDeal: bestHosting ? {
                provider: bestHosting.provider,
                name: bestHosting.name,
                price: bestHosting.currentPrice,
                url: bestHosting.url
            } : null
        });

    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Route: Activate Alert
app.post('/alerts', async (req, res) => {
    try {
        const { email, productId, targetPrice, type } = req.body;
        if (!email || !productId) return res.status(400).json({ error: 'Missing fields' });

        const alert = new Alert({
            email,
            product: productId,
            targetPrice: parseFloat(targetPrice || 0),
            type: type || 'PRICE_DROP'
        });
        await alert.save();
        res.json({ success: true, message: 'Alert set successfully.' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Route: Export Data
app.get('/export', async (req, res) => {
    try {
        const products = await Product.find({ active: true });
        const fields = ['provider', 'name', 'currentPrice', 'renewalPrice', 'trend', 'lastChecked'];
        const json2csvParser = new Parser({ fields });
        const csv = json2csvParser.parse(products);

        res.header('Content-Type', 'text/csv');
        res.attachment('hostlytics_data.csv');
        return res.send(csv);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Route: Manual Trigger for Cron (Automation Hook)
app.post('/jobs/scrape', async (req, res) => {
    console.log('[Manual Trigger] Starting Scrape Job...');
    cronJob.runDailyScrape(); // Async
    res.json({ message: 'Scrape started in background' });
});

// Route: Get Supported Providers
app.get('/providers', (req, res) => {
    res.json(dataLoader.providersList);
});

const { convertToINR } = require('./utils/currency'); // Import Utility

// POST /prices (Legacy Ingest - Kept for Extension Passive Push if needed)
app.post('/prices', async (req, res) => {
    try {
        const { provider, name, currentPrice, renewalPrice, url, type, currency } = req.body;
        if (!url || !currentPrice) return res.status(400).json({ error: 'Invalid payload' });

        const priceINR = await convertToINR(currentPrice, currency || 'USD');
        const renewalINR = renewalPrice ? await convertToINR(renewalPrice, currency || 'USD') : null;

        let product = await Product.findOne({ url });
        const now = new Date();

        if (!product) {
            product = new Product({
                name, provider, type, url,
                currentPrice: priceINR,
                originalValue: currentPrice,
                originalCurrency: currency || 'USD',
                renewalPrice: renewalINR,
                currency: 'INR',
                lowestPrice: priceINR,
                highestPrice: priceINR,
                averagePrice: priceINR,
                lastChecked: now
            });
        } else {
            product.currentPrice = priceINR;
            product.originalValue = currentPrice;
            if (renewalINR) product.renewalPrice = renewalINR;
            product.lastChecked = now;
            product.lowestPrice = Math.min(product.lowestPrice, priceINR);
            product.highestPrice = Math.max(product.highestPrice, priceINR);
        }
        await product.save();

        const today = new Date().setHours(0, 0, 0, 0);
        const lastHistory = await PriceHistory.findOne({ product: product._id }).sort({ date: -1 });
        const lastDate = lastHistory ? new Date(lastHistory.date).setHours(0, 0, 0, 0) : 0;

        if (!lastHistory || lastDate < today || Math.abs(lastHistory.price - priceINR) > 1) {
            await PriceHistory.create({ product: product._id, price: priceINR, date: now });
        }

        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// GET /recommendation (Extension Hook - LIVE ONLY)
app.get('/recommendation', async (req, res) => {
    const { url } = req.query;

    try {
        const product = await Product.findOne({ url });
        if (!product) {
            return res.json({ found: false, mode: 'live', message: 'Not tracked yet' });
        }

        const recommendation = product.currentPrice <= product.averagePrice ? 'BUY NOW' : 'WAIT';

        const competitors = await Product.find({
            type: product.type,
            provider: { $ne: product.provider },
            active: true
        }).sort({ currentPrice: 1 }).limit(3).select('name currentPrice provider');

        res.json({
            found: true,
            mode: 'live',
            data: {
                provider: product.provider,
                name: product.name,
                currentPrice: product.currentPrice,
                renewalPrice: product.renewalPrice,
                lowestPrice: product.lowestPrice,
                averagePrice: product.averagePrice,
                recommendation,
                trend: product.currentPrice < product.averagePrice ? 'down' : (product.currentPrice > product.averagePrice ? 'up' : 'stable'),
                competitors: competitors.map(c => ({
                    name: c.provider,
                    price: c.currentPrice
                })),
                lastUpdated: product.lastChecked,
                currency: 'INR'
            }
        });

    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Route: Get Plans with Filtering (Website Catalog)
app.get('/plans', async (req, res) => {
    try {
        const { provider, tier, type } = req.query;
        const query = { active: true };

        if (provider) query.provider = provider;
        if (tier) query.tier = tier;
        if (type) query.type = type;

        const products = await Product.find(query).sort({ currentPrice: 1 });
        res.json({ success: true, count: products.length, data: products });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Route: Compare Plans by Tier (Cross-Provider Analysis)
app.get('/compare', async (req, res) => {
    try {
        const { tier } = req.query;
        if (!tier) return res.status(400).json({ error: 'Tier required' });

        const products = await Product.find({ tier: tier, active: true }).sort({ currentPrice: 1 });

        // Find best deal in this tier
        const bestDeal = products[0];

        // Group by provider for easy column view
        const byProvider = products.reduce((acc, p) => {
            if (!acc[p.provider]) acc[p.provider] = [];
            acc[p.provider].push(p);
            return acc;
        }, {});

        res.json({
            success: true,
            tier: tier,
            bestDeal: bestDeal,
            comparison: byProvider
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// GET /dashboard/stats (Dashboard - LIVE ONLY)
app.get('/dashboard/stats', async (req, res) => {
    const { provider } = req.query;

    try {
        const query = { active: true };
        if (provider && provider !== 'all') query.provider = provider;

        const products = await Product.find(query);

        const fullData = await Promise.all(products.map(async (p) => {
            const history = await PriceHistory.find({ product: p._id }).sort({ date: 1 }).limit(30);
            return {
                ...p.toObject(),
                history: history.map(h => ({ date: h.date.toISOString().split('T')[0], price: h.price }))
            };
        }));

        res.json({ products: fullData });

    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
