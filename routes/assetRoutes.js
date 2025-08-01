const express = require('express');
const router = express.Router();
const Asset = require('../models/Asset');
const AssetCode = require('../models/AssetCode');

// RUTE UTAMA (REKAPITULASI) - GET /assets
router.get('/', async (req, res) => {
    try {
        const aggregation = await Asset.aggregate([
            { $match: { deleted: false, localCode: { $ne: null, $ne: "" } } },
            { $group: { _id: '$localCode', title: { $first: '$title' }, assetCodeId: { $first: '$assetCode' }, count: { $sum: 1 } } },
            { $lookup: { from: 'assetcodes', localField: 'assetCodeId', foreignField: '_id', as: 'assetCodeInfo' } },
            { $unwind: { path: '$assetCodeInfo', preserveNullAndEmptyArrays: true } },
            { $sort: { title: 1 } }
        ]);
        res.render('asset-summary', { title: 'Seluruh Aset (Rekapitulasi)', assets: aggregation });
    } catch (err) {
        res.render('error', { message: 'Gagal memuat rekapitulasi aset', error: err });
    }
});

// RUTE DAFTAR BARANG - GET /assets/item
router.get('/item', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const skip = (page - 1) * limit;
        const searchQuery = req.query.search || '';
        const sortBy = req.query.sortBy || 'createdAt_desc';
        const statusFilter = req.query.status || 'Semua';

        let queryConditions = [{ deleted: false }, { assetType: 'Barang' }];

        // Logika filter status
        if (statusFilter && statusFilter !== 'Semua') {
            queryConditions.push({ status: statusFilter });
        }

        // Logika filter pencarian
        if (searchQuery) {
            const searchRegex = { $regex: searchQuery, $options: 'i' };
            const matchingAssetCodes = await AssetCode.find({ title: searchRegex }).select('_id');
            const matchingAssetCodeIds = matchingAssetCodes.map(ac => ac._id);
            queryConditions.push({
                $or: [
                    { title: searchRegex },
                    { merk: searchRegex },
                    { type: searchRegex },
                    { assetCode: { $in: matchingAssetCodeIds } }
                ]
            });
        }
        const query = { $and: queryConditions };

        // Logika pengurutan
        const sortMap = {
            title_asc: { title: 1 },
            title_desc: { title: -1 },
            year_desc: { acquisitionYear: -1, nup: 1 },
            year_asc: { acquisitionYear: 1, nup: 1 },
            createdAt_desc: { createdAt: -1, _id: -1 },
            createdAt_asc: { createdAt: 1, _id: 1 }
        };
        const sortOptions = sortMap[sortBy] || sortMap.createdAt_desc;

        const [assets, totalCount] = await Promise.all([
            Asset.find(query).populate('assetCode').sort(sortOptions).skip(skip).limit(limit),
            Asset.countDocuments(query)
        ]);

        // Ambil daftar status dari model untuk dropdown
        const allStatuses = Asset.schema.path('status').enumValues;

        res.render('item-list', {
            title: 'Daftar Barang',
            assets,
            currentPage: page,
            totalPages: Math.ceil(totalCount / limit),
            searchQuery,
            sortBy,
            statusFilter,
            allStatuses
        });
    } catch (err) {
        res.render('error', { message: 'Gagal memuat data barang', error: err });
    }
});

// RUTE DAFTAR BANGUNAN - GET /assets/build
router.get('/build', async (req, res) => {
    const assets = await Asset.find({ assetType: 'Bangunan', deleted: false }).populate('assetCode').sort({ createdAt: -1 });
    res.render('build-list', { title: 'Daftar Bangunan', assets, assetType: 'build' });
});

// RUTE DETAIL REKAP - GET /assets/detail/:localCode
router.get('/detail/:localCode', async (req, res) => {
    try {
        const localCode = req.params.localCode;
        const assets = await Asset.find({ localCode: localCode, deleted: false }).populate('assetCode').sort({ nup: 1 });
        if (assets.length === 0) return res.redirect('/assets');
        const assetType = assets[0].assetType;
        const assetTitle = assets[0].title;
        res.render('asset-detail', { title: `Detail Aset: ${assetTitle}`, assets: assets, assetType: assetType, assetTitle: assetTitle, localCode: localCode });
    } catch(err) {
        res.render('error', { message: 'Gagal memuat detail aset', error: err });
    }
});

// --- RUTE FORM ---
async function getLeafAssetCodes() {
    const parentIds = await AssetCode.distinct('root_id');
    return await AssetCode.find({ _id: { $nin: parentIds }, deleted: false }).sort({ code: 1 });
}

// Menampilkan form BARANG
router.get('/new-item', async (req, res) => {
    const assetCodes = await getLeafAssetCodes();
    res.render('item-form', { title: 'Tambah Barang Baru', action: '/assets/new', asset: {}, assetCodes, backUrl: '/assets/item' });
});

// Menampilkan form BANGUNAN
router.get('/new-build', async (req, res) => {
    const assetCodes = await getLeafAssetCodes();
    res.render('build-form', { title: 'Tambah Bangunan Baru', action: '/assets/new', asset: {}, assetCodes, backUrl: '/assets/build' });
});

// Menampilkan form EDIT (logika dinamis)
router.get('/:id/edit', async (req, res) => {
    const asset = await Asset.findById(req.params.id).populate('assetCode');
    const assetCodes = await getLeafAssetCodes();
    if (asset.assetType === 'Barang') {
        res.render('item-form', { title: 'Edit Barang', action: `/assets/${asset._id}`, asset, assetCodes, backUrl: '/assets/item' });
    } else {
        res.render('build-form', { title: 'Edit Bangunan', action: `/assets/${asset._id}`, asset, assetCodes, backUrl: '/assets/build' });
    }
});

// Rute untuk MENYIMPAN (TAMBAH BARU)
router.post('/new', async (req, res) => {
    try {
        const { assetType, jumlahUnit, ...commonData } = req.body;
        const lastAsset = await Asset.findOne({ assetCode: commonData.assetCode }).sort({ nup: -1 });
        const startingNup = lastAsset ? lastAsset.nup + 1 : 1;
        const totalUnits = parseInt(jumlahUnit, 10) || 1;
        const assetsToCreate = [];
        for (let i = 0; i < totalUnits; i++) {
            assetsToCreate.push({ ...commonData, assetType, nup: startingNup + i, status: 'Tersedia' });
        }
        await Asset.insertMany(assetsToCreate);
        res.redirect(assetType === 'Bangunan' ? '/assets/build' : '/assets/item');
    } catch (err) {
        res.redirect(req.body.assetType === 'Bangunan' ? '/assets/new-build' : '/assets/new-item');
    }
});

// Rute untuk MENYIMPAN (EDIT)
router.put('/:id', async (req, res) => {
    const asset = await Asset.findByIdAndUpdate(req.params.id, req.body);
    res.redirect(asset.assetType === 'Bangunan' ? '/assets/build' : '/assets/item');
});

// Rute untuk MENGHAPUS
router.get('/:id/delete', async (req, res) => {
    const { from } = req.query;
    await Asset.findByIdAndDelete(req.params.id);
    res.redirect(`/assets/${from}`);
});

module.exports = router;
