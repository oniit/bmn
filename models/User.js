const mongoose = require('mongoose');
const requiredString = { type: String, required: true, trim: true };
const UserSchema = new mongoose.Schema({
    nama: requiredString,
    nip: { ...requiredString, unique: true },
    jabatan: requiredString,
    status: { type: String, enum: ['Aktif', 'Non Aktif'], default: 'Aktif' },
    role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' }
});

module.exports = mongoose.model('User', UserSchema);
