const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const { convertToINR } = require('./currency');

async function seedDatabase() {
    try {
        console.log('[Seeder] Checking database state...');
        const count = await Product.countDocuments();
        if (count > 0) {
            console.log(`[Seeder] Database already populated with ${count} products.`);
            return; // Already has data, don't overwrite user-scraped data
        }

        console.log('[Seeder] Database empty. Seeding initial provider list...');
        const providersDir = path.join(__dirname, '../data/providers');
        const files = fs.readdirSync(providersDir);

        for (const file of files) {
            if (!file.endsWith('.json')) continue;

            const providerName = file.replace('.json', '');
            const rawData = fs.readFileSync(path.join(providersDir, file), 'utf-8');
            const products = JSON.parse(rawData);

            for (const p of products) {
                // Convert initial price if present
                const priceINR = await convertToINR(p.currentPrice || 0, p.currency || 'USD');

                await Product.updateOne(
                    { url: p.url },
                    {
                        $set: {
                            name: p.name,
                            provider: providerName,
                            type: p.type || 'hosting',
                            url: p.url,
                            currentPrice: priceINR,
                            originalValue: p.currentPrice,
                            originalCurrency: p.currency,
                            renewalPrice: p.renewalPrice ? (await convertToINR(p.renewalPrice, p.currency)) : 0,
                            currency: 'INR',
                            active: true,
                            lastChecked: new Date()
                        },
                        $setOnInsert: {
                            lowestPrice: priceINR,
                            highestPrice: priceINR,
                            averagePrice: priceINR
                        }
                    },
                    { upsert: true }
                );
                console.log(`[Seeder] Seeded ${p.name} (${providerName})`);
            }
        }
        console.log('[Seeder] Seeding complete.');
    } catch (e) {
        console.error('[Seeder] Error seeding database:', e);
    }
}

module.exports = { seedDatabase };
