const mongoose = require('mongoose');

const requiredString = { type: String, required: true, trim: true };
const optionalString = { type: String, trim: true, default: null };
const requiredNumber = { type: Number, required: true };
const optionalNumber = { type: Number, default: null };

const AssetSchema = new mongoose.Schema({
    assetCode: { type: mongoose.Schema.Types.ObjectId, ref: 'AssetCode', required: true },
    assetType: { type: String, required: true, enum: ['Barang', 'Bangunan'] },
    title: requiredString,
    localCode: requiredString,
    nup: requiredNumber,

    merk: optionalString,
    type: optionalString,
    acquisitionYear: optionalNumber,
    acquisitionValue: optionalNumber,

    size: optionalString,
    dimension: optionalString,
    floor: optionalNumber,

    status: { 
        type: String, 
        required: true, 
        enum: ['Tersedia', 'Disewa', 'Dipinjam', 'Distribusi', 'Perbaikan', 'Hilang', 'Internal'],
        default: 'Tersedia' 
    },
    deleted: { type: Boolean, default: false }
}, { timestamps: true });

AssetSchema.index({ assetCode: 1, nup: 1 }, { unique: true });

module.exports = mongoose.model('Asset', AssetSchema);
