const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');
const {
    getListings,
    getLocationStats,
    getListingById,
    createListing,
    updateListing,
    deleteListing
} = require('../controllers/listingController');

router.get('/stats/by-location', getLocationStats);
router.get('/', getListings);
router.get('/:id', getListingById);
router.post('/', protect, restrictTo('host', 'admin'), upload.single('image'), createListing);
router.put('/:id', protect, restrictTo('host', 'admin'), upload.single('image'), updateListing);
router.delete('/:id', protect, restrictTo('host', 'admin'), deleteListing);

module.exports = router;