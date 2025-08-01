const mongoose = require('mongoose');
const requiredString = { type: String, required: true, trim: true };
const AssetCodeSchema = new mongoose.Schema({
    root_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AssetCode',
        default: null
    },
    code: { ...requiredString, unique: true },
    title: requiredString,
    deleted: {
        type: Boolean,
        default: false
    }
});

module.exports = mongoose.model('AssetCode', AssetCodeSchema);
