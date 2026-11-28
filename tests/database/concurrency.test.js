import { it, expect } from 'vitest';
const { Client } = require('pg');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

it('PostgreSQL menyimpan hanya satu reservasi serentak dan membuka slot setelah pembatalan', async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('Isi TEST_DATABASE_URL dengan database testing terpisah.');
  const database = new URL(url).pathname.slice(1);
  if (!/test/i.test(database)) throw new Error('Nama database pengujian wajib mengandung test.');
  const schema = 'test_' + randomBytes(8).toString('hex');
  const first = new Client({ connectionString: url });
  const second = new Client({ connectionString: url });
  await first.connect();
  try {
    await second.connect();
    await first.query(`CREATE SCHEMA ${schema}`);
    await first.query(`SET search_path TO ${schema}`);
    await second.query(`SET search_path TO ${schema}`);
    await first.query(fs.readFileSync(path.resolve('database/schema.sql'), 'utf8'));
    await first.query(fs.readFileSync(path.resolve('database/migrations/002-prd.sql'), 'utf8'));
    // Migration must also work on an existing database when retried.
    await first.query(fs.readFileSync(path.resolve('database/migrations/002-prd.sql'), 'utf8'));
    const sql = "INSERT INTO reservasi(nama_pelanggan,layanan,tanggal,jam) VALUES ('Rina','Uji','2099-01-01','08:00') RETURNING id";
    const result = await Promise.allSettled([first.query(sql), second.query(sql)]);
    expect(result.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    const rejected = result.find(item => item.status === 'rejected');
    expect(rejected.reason.code).toBe('23505');
    await first.query("UPDATE reservasi SET status='dibatalkan'");
    await expect(second.query(sql)).resolves.toHaveProperty('rowCount', 1);
    const { rows } = await first.query("SELECT COUNT(*)::int AS jumlah FROM reservasi WHERE status <> 'dibatalkan'");
    expect(rows[0].jumlah).toBe(1);
  } finally {
    await second.end();
    await first.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await first.end();
  }
});
