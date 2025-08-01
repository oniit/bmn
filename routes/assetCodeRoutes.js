const express = require('express');
const router = express.Router();
const AssetCode = require('../models/AssetCode');

router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 50;
        const skip = (page - 1) * limit;
        const searchQuery = req.query.search || '';

        let query = { deleted: false };
        if (searchQuery) {
            const searchRegex = { $regex: searchQuery, $options: 'i' };

            const parentCodes = await AssetCode.find({ title: searchRegex }).select('_id');
            const parentIds = parentCodes.map(p => p._id);

            query.$or = [
                { code: searchRegex },
                { title: searchRegex },
                { root_id: { $in: parentIds } }
            ];
        }

        const [assetCodes, totalCount] = await Promise.all([
            AssetCode.find(query)
                .populate('root_id')
                .sort({ code: 1 })
                .skip(skip)
                .limit(limit),
            AssetCode.countDocuments(query)
        ]);

        res.render('asset-code-list', {
            title: 'Katalog Kode Aset',
            assetCodes: assetCodes,
            currentPage: page,
            totalPages: Math.ceil(totalCount / limit),
            searchQuery: searchQuery
        });
    } catch (err) {
        console.error(err);
        res.redirect('/');
    }
});

module.exports = router;
