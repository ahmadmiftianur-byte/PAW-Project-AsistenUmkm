require('dotenv').config();
const { mulaiPolling } = require('./bot/telegram.bot');

const express = require('express');
const path = require('path');
const config = require('./config/appConfig');
const db = require('./config/database');
const logger = require('./middlewares/logger');
const securityHeaders = require('./middlewares/securityHeaders');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(securityHeaders);
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => { req.body = req.body || {}; next(); });
const { sessionMiddleware, requireJson } = require('./middlewares/session');
app.use(sessionMiddleware);
app.use('/api', requireJson);
app.use(logger);
app.use('/', require('./routes/owner.routes'));
app.use('/', require('./routes/tools.routes'));

app.use('/', require('./routes/homeRoutes'));
app.use('/api/status', require('./routes/statusRoutes'));
app.use('/api/produk', require('./routes/produkRoutes'));

// Routes baru — AI Chatbot, Pengaturan Usaha, Reservasi, Lab Keamanan Week 12
app.use('/', require('./routes/chat.routes'));
app.use('/', require('./routes/usaha.routes'));
app.use('/', require('./routes/reservasi.routes'));
app.use('/', require('./routes/demo.routes'));

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  db.query('SELECT NOW() AS waktu')
    .then(() => {
      mulaiPolling();
      console.log('[DATABASE] Berhasil terhubung ke PostgreSQL.');
      app.listen(config.port, () => {
        console.log(`${config.appName} berjalan di http://localhost:${config.port}`);
      });
    })
    .catch((error) => {
      console.error('[DATABASE] Gagal terhubung:', error.message);
      console.error('Periksa PostgreSQL, nama database, dan konfigurasi file .env.');
      process.exit(1);
    });
}

module.exports = app;
