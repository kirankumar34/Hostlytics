const mongoose = require('mongoose');

const providerSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    baseUrl: { type: String, required: true },
    logoUrl: String,
    affiliateLink: String
});

module.exports = mongoose.model('Provider', providerSchema);
