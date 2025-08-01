const fs =require('fs');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const AssetCode = require('../models/AssetCode');

dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB terhubung untuk seeder...');
    } catch (err) {
        console.error('Koneksi MongoDB GAGAL:', err.message);
        process.exit(1);
    }
};

const runUpsertSeeder = async () => {
    try {
        await connectDB();
        
        const jsonPath = path.join(__dirname, '../data/katalog.json');
        if (!fs.existsSync(jsonPath)) {
            throw new Error(`File katalog.json tidak ditemukan. Jalankan parser.py secara manual terlebih dahulu.`);
        }
        const fileContent = fs.readFileSync(jsonPath, 'utf8');
        const allData = JSON.parse(fileContent);

        if (allData.length === 0) throw new Error('File katalog.json kosong.');

        console.log(`Membaca ${allData.length} data. Memulai proses Upsert...`);

        for (const data of allData) {
            await AssetCode.updateOne(
                { code: data.code },
                { $set: { title: data.title } },
                { upsert: true }
            );
        }

        console.log('Sinkronisasi data dasar selesai. Mengatur relasi...');
        
        const allCodes = await AssetCode.find();
        const codeIdMap = new Map(allCodes.map(c => [c.code, c._id]));

        for (const data of allData) {
            if (data.parentCode && codeIdMap.has(data.parentCode)) {
                const parentId = codeIdMap.get(data.parentCode);
                await AssetCode.updateOne({ code: data.code }, { $set: { root_id: parentId } });
            }
        }

        console.log('Sinkronisasi katalog berhasil.');
    } catch (error) {
        console.error('Terjadi error pada seeder:', error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

runUpsertSeeder();
