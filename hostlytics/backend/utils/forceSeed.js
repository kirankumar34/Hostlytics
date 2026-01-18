const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { convertToINR } = require('./currency');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// FORCE SEED SCRIPT
// Run with: node backend/utils/forceSeed.js

async function forceSeed() {
    try {
        console.log('[ForceSeeed] Connecting to DB...');
        const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
        if (!uri) throw new Error('Missing MONGO_URI');

        await mongoose.connect(uri);
        console.log('[ForceSeeed] Connected.');

        // 1. Clear existing Data (Optional: Dangerous but strict)
        // For MVP "sync" guarantee, clearing is best to ensure fresh schema
        console.log('[ForceSeeed] Clearing Product Collection...');
        await Product.deleteMany({});

        console.log('[ForceSeeed] Reading Provider Files...');
        const providersDir = path.join(__dirname, '../data/providers');
        const files = fs.readdirSync(providersDir);

        for (const file of files) {
            if (!file.endsWith('.json')) continue;

            const providerName = file.replace('.json', '');
            const rawData = fs.readFileSync(path.join(providersDir, file), 'utf-8');
            const products = JSON.parse(rawData);

            for (const p of products) {
                // Ensure price is INR
                // In my JSON I already put INR, but let's be safe or just use as is
                const priceINR = p.currentPrice; // JSONs are now hardcoded INR

                await Product.create({
                    name: p.name,
                    provider: providerName,
                    type: 'hosting',
                    url: p.url,
                    currentPrice: priceINR,
                    renewalPrice: p.renewalPrice,
                    currency: 'INR',
                    tier: p.tier || 'standard',
                    specs: p.specs || {},
                    active: true,
                    lowestPrice: priceINR,
                    highestPrice: priceINR,
                    averagePrice: priceINR,
                    firstSeen: new Date(),
                    lastChecked: new Date()
                });
                console.log(`[ForceSeed] Created ${p.name}`);
            }
        }

        console.log('[ForceSeed] Done.');
        process.exit(0);

    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

forceSeed();
