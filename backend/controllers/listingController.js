// backend/controllers/listingController.js
const Joi = require('joi');
const Listing = require('../models/listing');

const listingSchema = Joi.object({
    title: Joi.string().trim().min(3).max(120).required(),
    location: Joi.string().trim().min(2).max(120).required(),
    spaceType: Joi.string().trim().required(),
    price: Joi.number().min(0).default(0),
    beds: Joi.number().integer().min(1).required(),
    baths: Joi.number().min(0.5).required(),
    maxDuration: Joi.number().integer().min(1).max(365).required(),
    rules: Joi.string().trim().allow('').max(500),
    tag: Joi.string().trim().optional(),
    image: Joi.string().allow('').optional()
});

const updateListingSchema = Joi.object({
    title: Joi.string().trim().min(3).max(120).optional(),
    location: Joi.string().trim().min(2).max(120).optional(),
    spaceType: Joi.string().trim().optional(),
    price: Joi.number().min(0).optional(),
    beds: Joi.number().integer().min(1).optional(),
    baths: Joi.number().min(0.5).optional(),
    maxDuration: Joi.number().integer().min(1).max(365).optional(),
    rules: Joi.string().trim().allow('').max(500).optional(),
    tag: Joi.string().trim().optional(),
    image: Joi.string().allow('').optional()
});

const DEFAULT_IMAGE =
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=500&q=80';

exports.getListings = async (req, res, next) => {
    try {
        const listings = await Listing.find().sort({ createdAt: -1 });
        res.status(200).json(listings);
    } catch (err) {
        next(err);
    }
};

exports.getListingById = async (req, res, next) => {
    try {
        const listing = await Listing.findById(req.params.id);
        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }
        res.status(200).json(listing);
    } catch (err) {
        next(err);
    }
};

exports.createListing = async (req, res, next) => {
    try {
        const payload = {
            ...req.body,
            price: req.body.price !== undefined ? Number(req.body.price) : 0,
            beds: req.body.beds !== undefined ? Number(req.body.beds) : undefined,
            baths: req.body.baths !== undefined ? Number(req.body.baths) : undefined,
            maxDuration:
                req.body.maxDuration !== undefined ? Number(req.body.maxDuration) : undefined
        };

        const { error, value } = listingSchema.validate(payload);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        const uploadedImagePath = req.file
            ? `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`
            : null;

        const newListing = await Listing.create({
            ...value,
            image: uploadedImagePath || value.image || DEFAULT_IMAGE,
            user: req.user.id
        });

        res.status(201).json(newListing);
    } catch (err) {
        next(err);
    }
};

exports.updateListing = async (req, res, next) => {
    try {
        const { error, value } = updateListingSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        const listing = await Listing.findById(req.params.id);
        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (listing.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to update this listing' });
        }

        if (req.file) {
            value.image = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
        }

        const updated = await Listing.findByIdAndUpdate(req.params.id, value, {
            new: true,
            runValidators: true
        });

        res.status(200).json(updated);
    } catch (err) {
        next(err);
    }
};

exports.deleteListing = async (req, res, next) => {
    try {
        const listing = await Listing.findById(req.params.id);
        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (listing.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to delete this listing' });
        }

        await listing.deleteOne();
        res.status(200).json({ message: 'Listing removed successfully', id: req.params.id });
    } catch (err) {
        next(err);
    }
};