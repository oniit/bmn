const mongoose = require('mongoose');
const requiredString = { type: String, required: true, trim: true };
const RoleSchema = new mongoose.Schema({
    namaPeran: { ...requiredString, unique: true },
    // next
});

module.exports = mongoose.model('Role', RoleSchema);
