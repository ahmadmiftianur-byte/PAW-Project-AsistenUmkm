require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const db = require('../config/database');

async function migrate() {
  await db.query(fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8'));
  await db.query(fs.readFileSync(path.join(__dirname, '../database/migrations/002-prd.sql'), 'utf8'));
  console.log('Skema dan migrasi PRD berhasil diterapkan.');
}
migrate().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.end());
