const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true, index: true },
    spaceType: {
        type: String,
        required: true,
        enum: ['Spare Room', 'Living Room Couch', 'In-law Suite', 'Entire Apartment', 'Couch', 'Private Room']
    },
    price: { type: Number, default: 0, min: 0 },
    beds: { type: Number, required: true, min: 1 },
    baths: { type: Number, required: true, min: 0.5 },
    maxDuration: { type: Number, required: true, min: 1, max: 365 },
    rules: { type: String, default: 'No smoking, pet friendly', trim: true },
    tag: { type: String, default: 'Emergency / Free', trim: true },
    image: { type: String, default: '' },
    imageMeta: {
        filename: { type: String, default: '' },
        mimetype: { type: String, default: '' },
        size: { type: Number, default: 0 }
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }
}, { timestamps: true });

listingSchema.index({ location: 1, price: 1, maxDuration: -1 });

module.exports = mongoose.model('Listing', listingSchema);