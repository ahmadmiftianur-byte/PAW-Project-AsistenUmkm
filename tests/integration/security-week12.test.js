import { describe, it, expect, vi } from 'vitest';
const request = require('supertest');
const db = require('../../config/database');
const app = require('../../app');
const { hashPassword } = require('../../service/auth.service');
const { usaha, produk } = require('../fixtures/data');

const owner = { id: 1, username: 'pemilik', password_hash: hashPassword('password-pemilik-123') };

async function login() {
  vi.spyOn(db, 'query').mockImplementation(async (sql) => ({
    rows: sql.includes('FROM pemilik') ? [owner] : sql.includes('FROM usaha') ? [usaha] : [produk],
  }));
  const agent = request.agent(app);
  await agent.post('/api/login').send({ username: 'pemilik', password: 'password-pemilik-123' }).expect(200);
  return agent;
}

describe('Keamanan aplikasi Week 12', () => {
  it('mengirimkan header keamanan termasuk CSP pada halaman aplikasi', async () => {
    vi.spyOn(db, 'query').mockImplementation(async (sql) => ({
      rows: sql.includes('FROM usaha') ? [usaha] : [produk],
    }));
    const res = await request(app).get('/').expect(200);
    expect(res.headers['content-security-policy']).toContain("script-src 'self'");
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
  });

  it('menolak angka sangat besar, tipe salah, dan input kosong di server-side', async () => {
    const agent = await login();
    await agent.post('/api/produk').send({ ...produk, harga: 99999999999999 }).expect(400);
    await agent.post('/api/produk').send({ ...produk, stok: 999999999999 }).expect(400);
    await agent.post('/api/produk').send({ ...produk, nama: { bad: true } }).expect(400);
    await agent.put('/api/usaha').send({ nama: 'a'.repeat(151), gaya_bahasa: 'ramah' }).expect(400);
    await request(app).post('/api/login').send({ username: '   ', password: '' }).expect(400);
  });

  it('memperlakukan payload SQL injection sebagai parameter literal pada pencarian', async () => {
    const query = vi.spyOn(db, 'query').mockImplementation(async (sql) => ({
      rows: sql.includes('FROM usaha') ? [usaha] : [],
    }));
    const payload = "' OR '1'='1";
    const apiRes = await request(app).get('/api/produk').query({ q: payload }).expect(200);
    expect(apiRes.body.data).toEqual([]);
    expect(query.mock.calls[0][0]).toContain('ILIKE $1');
    expect(query.mock.calls[0][1]).toEqual([`%${payload}%`]);

    const pageRes = await request(app).get('/').query({ q: '<script>alert(1)</script>' }).expect(200);
    expect(pageRes.text).not.toContain('<script>alert(1)</script>');
    expect(pageRes.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('menyediakan lab keamanan /demo untuk pemilik dengan demo rentan nonaktif default', async () => {
    await request(app).get('/demo').expect(302).expect('Location', '/login');

    const agent = await login();
    const hub = await agent.get('/demo').expect(200);
    expect(hub.text).toContain('Lab Pengujian Keamanan SahabatUMKM');

    const invalid = await agent
      .post('/demo/validasi-server-side')
      .type('form')
      .send({ nama: '', kategori: 'Salah', harga: '99999999999999', stok: '-5' })
      .expect(400);
    expect(invalid.text).toContain('Ditolak oleh Server');

    const sanitasi = await agent
      .post('/demo/sanitasi')
      .type('form')
      .send({ teks: '  Rizki Ramadan  ', email_input: 'Budi.Santoso+promo@GMAIL.com' })
      .expect(200);
    expect(sanitasi.text).toContain('Rizki Ramadan');
    expect(sanitasi.text).toContain('budisantoso@gmail.com');

    const disabled = await agent.get('/demo/sql-injection').expect(200);
    expect(disabled.text).toContain('Demo Kerentanan Dinonaktifkan');
  });
});
