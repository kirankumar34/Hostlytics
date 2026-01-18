require('dotenv').config();
const cron = require('node-cron');
const puppeteer = require('puppeteer');
const Product = require('./models/Product');
const PriceHistory = require('./models/PriceHistory');

// Daily Check at midnight
cron.schedule('0 0 * * *', async () => {
    console.log('[Cron] Starting Daily Price Check...');
    await runDailyScrape();
});

const scrapeTargets = require('./config/scrapeTargets');
const { convertToINR } = require('./utils/currency');

// AUTOMATED SCRAPER - TARGETED & ROBUST
async function runDailyScrape() {
    console.log('[Cron] Starting Targeted Auto-Scrape...');

    // We scrape based on the configuration file, not just existing products
    // This allows us to discover new plans automatically

    const browser = await puppeteer.launch({ headless: "new" });
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36');

    for (const target of scrapeTargets) {
        try {
            console.log(`[Cron] Scraping ${target.provider.toUpperCase()} -> ${target.url}`);
            await page.goto(target.url, { waitUntil: 'networkidle2', timeout: 60000 });

            // Extract Plans using Configured Selectors
            const plans = await page.evaluate((sel) => {
                const getNumber = (txt) => {
                    if (!txt) return 0;
                    const m = txt.match(/[\d,]+\.?\d*/);
                    return m ? parseFloat(m[0].replace(/,/g, '')) : 0;
                };

                const cards = document.querySelectorAll(sel.planCard);
                return Array.from(cards).map(card => {
                    const nameEl = card.querySelector(sel.name);
                    const priceEl = card.querySelector(sel.price);
                    const renewEl = card.querySelector(sel.renewal);

                    const rawPrice = priceEl ? priceEl.innerText : '';

                    return {
                        name: nameEl ? nameEl.innerText.trim() : 'Unknown Plan',
                        priceVal: getNumber(rawPrice),
                        priceRaw: rawPrice,
                        renewalVal: renewEl ? getNumber(renewEl.innerText) : 0,
                    };
                });
            }, target.selectors);

            if (plans.length === 0) {
                console.warn(`[Cron] No plans found for ${target.provider} using selectors.`);
                continue;
            }

            // Process Each Discovered Plan
            for (const plan of plans) {
                if (plan.priceVal === 0) continue; // Skip invalid

                // Currency Handling
                let currency = 'USD';
                if (plan.priceRaw.includes('₹') || target.url.includes('.in')) currency = 'INR';
                else if (plan.priceRaw.includes('€')) currency = 'EUR';

                const priceINR = await convertToINR(plan.priceVal, currency);
                const renewalINR = plan.renewalVal > 0 ? await convertToINR(plan.renewalVal, currency) : (priceINR * 1.5);

                const finalName = `${plan.name} (${target.provider})`; // Unique Name Key

                // Tier Detection Logic
                let tier = 'entry';
                const lowerName = plan.name.toLowerCase();
                if (lowerName.includes('premium') || lowerName.includes('business') || lowerName.includes('plus') || lowerName.includes('turbo')) tier = 'standard';
                if (lowerName.includes('cloud') || lowerName.includes('pro') || lowerName.includes('vps') || lowerName.includes('dedicated')) tier = 'premium';
                if (plan.priceVal > 2000) tier = 'high-traffic'; // Price-based override

                // Upsert Product
                let product = await Product.findOne({ name: plan.name, provider: target.provider });

                if (!product) {
                    product = new Product({
                        name: plan.name,
                        provider: target.provider,
                        url: target.url,
                        type: 'hosting',
                        active: true,
                        firstSeen: new Date(),
                        lowestPrice: priceINR,
                        highestPrice: priceINR,
                        tier: tier, // New Field
                        specs: { // Default specs, ideally scraped relative to name
                            storage: lowerName.includes('single') ? '50 GB' : '100 GB+',
                            ssl: true,
                            bandwidth: 'Unlimited',
                            sites: lowerName.includes('single') ? '1' : 'Unlimited'
                        }
                    });
                } else {
                    product.tier = tier; // Update tier if logic changes
                }

                // Update Price Data
                product.currentPrice = priceINR;
                product.renewalPrice = renewalINR;
                product.averagePrice = (product.averagePrice + priceINR) / 2;
                product.lowestPrice = Math.min(product.lowestPrice, priceINR);
                product.highestPrice = Math.max(product.highestPrice, priceINR);
                product.lastChecked = new Date();

                await product.save();

                // History Entry
                const today = new Date().setHours(0, 0, 0, 0);
                const lastHistory = await PriceHistory.findOne({ product: product._id }).sort({ date: -1 });
                const lastHistoryDate = lastHistory ? new Date(lastHistory.date).setHours(0, 0, 0, 0) : 0;

                if (!lastHistory || lastHistoryDate < today || Math.abs(lastHistory.price - priceINR) > 1) {
                    await PriceHistory.create({
                        product: product._id,
                        price: priceINR,
                        date: new Date(),
                        isSale: priceINR < product.averagePrice * 0.9
                    });
                }

                console.log(`[Cron] Plan Updated: ${target.provider} - ${plan.name}: ₹${priceINR}`);
            }

        } catch (e) {
            console.error(`[Cron] Failed ${target.provider}: ${e.message}`);
        }

        // Politeness Delay
        await new Promise(r => setTimeout(r, 5000));
    }

    await browser.close();
    console.log('[Cron] Targeted Scrape Complete.');
}

module.exports = { runDailyScrape };

// Run directly if called as a script
if (require.main === module) {
    (async () => {
        try {
            const connectDB = require('./config/db');
            await connectDB();
            await runDailyScrape();
            process.exit(0);
        } catch (e) {
            console.error(e);
            process.exit(1);
        }
    })();
}
