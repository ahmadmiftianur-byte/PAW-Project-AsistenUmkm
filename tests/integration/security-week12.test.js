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
    const query = vi.spyOn(db, 'query');
    query.mockClear();
    await agent.post('/api/produk').send({ ...produk, harga: 99999999999999 }).expect(400);
    await agent.post('/api/produk').send({ ...produk, stok: 999999999999 }).expect(400);
    await agent.post('/api/produk').send({ ...produk, nama: { bad: true } }).expect(400);
    await agent.put('/api/usaha').send({ nama: 'a'.repeat(151), gaya_bahasa: 'ramah' }).expect(400);
    await request(app).post('/api/login').send({ username: '   ', password: '' }).expect(400);
    for (const patch of [{harga:[18000]}, {harga:true}, {harga:'   '}, {harga:0.001},
      {stok:[]}, {stok:[2]}, {stok:false}, {stok:{}}, {nama:null}, {kategori:123}]) {
      await agent.post('/api/produk').send({...produk,...patch}).expect(400);
    }
    const missing = {...produk};
    delete missing.nama;
    await agent.post('/api/produk').send(missing).expect(400);
    await agent.post('/api/produk').send({}).expect(400);
    await agent.get('/api/produk/999999999999999999999').expect(400);
    expect(query).not.toHaveBeenCalled();
  });

  it('membersihkan input pada fitur produk tanpa menyimpan HTML entities ganda', async () => {
    const agent = await login();
    const query = vi.spyOn(db,'query').mockResolvedValue({rows:[produk]});
    query.mockClear();
    await agent.post('/api/produk').send({...produk,nama:'   Rizki Ramadan   ',deskripsi:'  <b>tes</b>  '}).expect(201);
    expect(query.mock.calls[0][1]).toEqual(['Rizki Ramadan',produk.kategori,18000,10,'<b>tes</b>']);
  });

  it('payload login tidak dapat mengubah SQL dan membuka akses pemilik', async () => {
    const query=vi.spyOn(db,'query').mockResolvedValue({rows:[owner]});
    const agent=request.agent(app);
    await agent.post('/api/login').send({username:"' OR '1'='1",password:'uji-bukan-password'}).expect(401);
    expect(query.mock.calls[0][0]).toBe('SELECT * FROM pemilik WHERE id = 1');
    await agent.get('/api/reservasi').expect(401);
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
