const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGO_URI;
        await mongoose.connect(mongoURI);
        console.log('MongoDB berhasil terhubung...');
    } catch (err) {
        console.error('Koneksi MongoDB GAGAL:', err.message);
        process.exit(1);
    }
};

module.exports = connectDB;
