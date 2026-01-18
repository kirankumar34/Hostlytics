const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true, index: true },
    provider: { type: String, required: true, index: true },
    type: { type: String, enum: ['domain', 'hosting'], required: true, index: true },
    url: { type: String, required: true, unique: true },

    billingCycle: { type: String, default: 'monthly' }, // e.g., 'monthly', 'yearly'

    // Detailed Pricing Matrix (requested update)
    pricingOptions: [{
        term: { type: String, enum: ['1_month', '12_months', '24_months', '36_months', '48_months'] },
        price: Number,        // Current Pay-Today Price (monthly equivalent)
        renewalPrice: Number, // Price after term ends
        totalContractPrice: Number, // Total upfront cost
        discountName: String, // e.g., "Black Friday Deal"
        claimMethod: String,  // e.g., "Use Link", "Code: HOST2024"
        savings: String       // e.g., "75%"
    }],
    bestCoupon: { type: String, default: 'None' },

    // Core Tiering Logic (Entry / Standard / Premium)
    tier: { type: String, enum: ['entry', 'standard', 'premium', 'high-traffic'], default: 'standard', index: true },

    // Detailed Specs for Comparison
    specs: {
        storage: { type: String, default: 'Unspecified' },   // e.g., "50 GB NVMe"
        bandwidth: { type: String, default: 'Unspecified' }, // e.g., "Unlimited"
        sites: { type: String, default: '1' },               // e.g., "100"
        sites: { type: String, default: '1' },               // e.g., "100"
        ssl: { type: String, default: 'No' }, // Changed to String to support "Premium", "Free", etc.
        backups: { type: String, default: 'Weekly' },
        email: { type: String, default: 'No' } // Changed to String
    },

    // Pricing (Normalized to INR)
    currentPrice: { type: Number, required: true }, // Stored in INR
    originalValue: { type: Number },
    renewalPrice: { type: Number }, // INR
    billingCycle: { type: String, default: 'monthly' }, // 'monthly', 'yearly'
    currency: { type: String, default: 'INR' },
    originalCurrency: { type: String },

    // Analytics
    lowestPrice: { type: Number },
    highestPrice: { type: Number },
    averagePrice: { type: Number },
    priceHistory: [{ type: mongoose.Schema.Types.ObjectId, ref: 'PriceHistory' }],

    lastChecked: { type: Date, default: Date.now, index: true },
    active: { type: Boolean, default: true }
});

// Compound Indexes for fast matching: "Show me all standard plans"
productSchema.index({ provider: 1, type: 1, tier: 1 });

module.exports = mongoose.model('Product', productSchema);
