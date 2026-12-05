const express = require('express');
const Joi = require('joi');
const router = express.Router();
const Request = require('../models/request');
const Listing = require('../models/listing');
const { protect, restrictTo } = require('../middlewares/authMiddleware');

const createRequestSchema = Joi.object({
    listingId: Joi.string().required(),
    message: Joi.string().trim().max(500).optional()
});

const statusSchema = Joi.object({
    status: Joi.string().valid('pending', 'accepted', 'declined').required()
});

// POST /api/requests - Authenticated seeker sends request
router.post('/', protect, async (req, res, next) => {
    try {
        const { error, value } = createRequestSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        const listing = await Listing.findById(value.listingId);
        if (!listing) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        const newRequest = await Request.create({
            listing: listing._id,
            seeker: req.user.id,
            host: listing.user,
            message: value.message || 'I need support and would like to connect.'
        });

        res.status(201).json({
            message: 'Support request sent successfully!',
            request: newRequest
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/requests/host/:hostId - Host views incoming requests
router.get('/host/:hostId', protect, restrictTo('host', 'admin'), async (req, res, next) => {
    try {
        if (req.user.id !== req.params.hostId && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to view these requests' });
        }

        const requests = await Request.find({ host: req.params.hostId })
            .populate('seeker', 'email role')
            .populate('listing', 'title location')
            .sort({ createdAt: -1 });

        res.status(200).json(requests);
    } catch (err) {
        next(err);
    }
});

// PATCH /api/requests/:id/status - Host updates request status
router.patch('/:id/status', protect, restrictTo('host', 'admin'), async (req, res, next) => {
    try {
        const { error, value } = statusSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        const supportRequest = await Request.findById(req.params.id);
        if (!supportRequest) {
            return res.status(404).json({ message: 'Request not found' });
        }

        if (
            supportRequest.host.toString() !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({ message: 'Not authorized to update this request' });
        }

        supportRequest.status = value.status;
        await supportRequest.save();

        res.status(200).json(supportRequest);
    } catch (err) {
        next(err);
    }
});

module.exports = router;