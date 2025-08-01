const fs = require('fs');
const path = require('path');
const AssetCode = require('../models/AssetCode');

// Fungsi ini akan memeriksa dan mengisi data katalog jika kosong
const runInitialSeeder = async () => {
    try {
        // 1. Cek apakah data katalog sudah ada di database
        const count = await AssetCode.countDocuments();
        if (count > 0) {
            console.log('Katalog Kode Aset sudah terisi. Seeder awal tidak dijalankan.');
            return;
        }

        console.log('Katalog kosong, memulai proses seeding awal dari katalog.json...');

        // 2. Baca file JSON yang sudah ada
        const jsonPath = path.join(__dirname, '../data/katalog.json');
        if (!fs.existsSync(jsonPath)) {
            throw new Error(`File katalog.json tidak ditemukan. Jalankan parser.py secara manual terlebih dahulu.`);
        }
        const fileContent = fs.readFileSync(jsonPath, 'utf8');
        const allData = JSON.parse(fileContent);

        if (allData.length === 0) {
            throw new Error('File katalog.json kosong.');
        }

        console.log(`Membaca ${allData.length} data. Memasukkan ke database...`);

        // 3. Masukkan semua data dengan insertMany untuk efisiensi di awal
        const codesToInsert = allData.map(data => ({
            code: data.code,
            title: data.title
        }));
        await AssetCode.insertMany(codesToInsert);

        // 4. Atur relasi parent setelah semua data dijamin ada
        console.log('Mengatur relasi induk-anak...');
        const allCodes = await AssetCode.find();
        const codeIdMap = new Map(allCodes.map(c => [c.code, c._id]));

        for (const data of allData) {
            if (data.parentCode && codeIdMap.has(data.parentCode)) {
                const parentId = codeIdMap.get(data.parentCode);
                await AssetCode.updateOne({ code: data.code }, { $set: { root_id: parentId } });
            }
        }

        console.log('Seeding awal selesai.');

    } catch (error) {
        console.error('Terjadi error pada seeder awal:', error);
    }
};

module.exports = runInitialSeeder;
