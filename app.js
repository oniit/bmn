const createError = require('http-errors');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const engine = require('ejs-mate');
const connectDB = require('./config/database');
const methodOverride = require('method-override');
const runInitialSeeder = require('./utils/seeder');

connectDB().then(() => {
    runInitialSeeder();
});

const indexRoutes = require('./routes/indexRoutes');
const assetRoutes = require('./routes/assetRoutes'); 
const assetCodeRoutes = require('./routes/assetCodeRoutes');
const adminRoutes = require('./routes/adminRoutes');
//const roomRoutes = require('./routes/roomRoutes');

const app = express();

app.engine('ejs', engine);
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false })); 
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(methodOverride('_method'));

app.use((req, res, next) => {
    res.locals.currentUser = { name: 'Qonita Nabilah', role: 'Admin' };
    res.locals.statusColors = {
        'Tersedia': 'bg-green-100 text-green-800',
        'Dipinjam': 'bg-blue-100 text-blue-800',
        'Perbaikan': 'bg-yellow-100 text-yellow-800',
        'Hilang': 'bg-red-100 text-red-800',
        'Distribusi': 'bg-purple-100 text-purple-800',
        'Terpakai': 'bg-gray-100 text-gray-800',
        'Disewa': 'bg-cyan-100 text-cyan-800'
    };
    next();
});

app.use('/', indexRoutes);
app.use('/assets', assetRoutes);
app.use('/asset-codes', assetCodeRoutes);
//app.use('/rooms', roomRoutes);
app.use('/admin', adminRoutes);

app.use(function(req, res, next) { next(createError(404)); });
app.use(function(err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
