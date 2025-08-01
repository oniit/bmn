const express = require('express');
const router = express.Router();
const multer = require('multer');
const Asset = require('../models/Asset');
const { exec } = require('child_process');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.get('/', (req, res) => {
    res.render('admin-panel', { title: 'Panel Administrasi' });
});

router.get('/sync-catalog', (req, res) => {
    console.log('Menerima permintaan untuk sinkronisasi katalog...');
    
    exec('npm run seed', (error, stdout, stderr) => {
        if (error) {
            console.error(`exec error: ${error}`);
            return;
        }
        console.log(`stdout: ${stdout}`);
        console.error(`stderr: ${stderr}`);
    });
    
    res.json({ 
        success: true, 
        message: 'Proses sinkronisasi dimulai di background. Ini mungkin butuh beberapa menit.' 
    });
});

router.get('/export-assets', async (req, res) => {
    try {
        const assets = await Asset.find().lean();
        const jsonString = JSON.stringify(assets, null, 2);
        res.setHeader('Content-disposition', 'attachment; filename=assets_backup.json');
        res.setHeader('Content-type', 'application/json');
        res.send(jsonString);
    } catch (err) {
        res.status(500).send("Gagal mengekspor data.");
    }
});

router.post('/import-assets', upload.single('backupFile'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).send('Tidak ada file yang di-upload.');
        const jsonData = JSON.parse(req.file.buffer.toString());
        await Asset.deleteMany({});
        await Asset.insertMany(jsonData);
        res.redirect('/assets');
    } catch (err) {
        res.status(500).send("Gagal mengimpor data.");
    }
});

module.exports = router;
