const mongoose = require('mongoose');

const priceHistorySchema = new mongoose.Schema({
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    price: { type: Number, required: true },
    date: { type: Date, default: Date.now, index: true } // Index for time-series queries
});

module.exports = mongoose.model('PriceHistory', priceHistorySchema);
