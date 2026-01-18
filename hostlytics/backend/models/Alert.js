const mongoose = require('mongoose');

const AlertSchema = new mongoose.Schema({
    email: { type: String, required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    targetPrice: { type: Number }, // For price drop
    type: { type: String, enum: ['PRICE_DROP', 'RENEWAL'], default: 'PRICE_DROP' },
    createdAt: { type: Date, default: Date.now },
    triggered: { type: Boolean, default: false }
});

module.exports = mongoose.model('Alert', AlertSchema);
