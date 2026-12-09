import { describe, it, expect, vi } from 'vitest';
const request = require('supertest');
const db = require('../../config/database');
const ai = require('../../config/gemini');
const app = require('../../app');
const { hashPassword } = require('../../service/auth.service');
const { usaha, produk } = require('../fixtures/data');
const owner = { id: 1, username: 'pemilik', password_hash: hashPassword('password-pemilik-123') };

async function login() {
  vi.spyOn(db, 'query').mockResolvedValue({ rows: [owner] });
  const agent = request.agent(app);
  await agent.post('/api/login').send({ username: 'pemilik', password: 'password-pemilik-123' }).expect(200);
  return agent;
}

describe('API produk melalui route, controller dan model', () => {
  it('GET produk mengambil hasil model melalui query database', async () => {
    const query = vi.spyOn(db, 'query').mockResolvedValue({ rows: [produk] });
    const result = await request(app).get('/api/produk');
    expect(result.status).toBe(200); expect(result.body.data[0].nama).toBe(produk.nama);
    expect(query.mock.calls[0][0]).toContain('FROM produk');
  });
  it('GET produk tidak ditemukan dan ID salah', async () => {
    vi.spyOn(db, 'query').mockResolvedValue({ rows: [] });
    await request(app).get('/api/produk/99').expect(404);
    await request(app).get('/api/produk/abc').expect(400);
  });
  it('melindungi perubahan produk dan data pelanggan', async () => {
    await request(app).post('/api/produk').send(produk).expect(401);
    await request(app).get('/api/reservasi').expect(401);
    await request(app).put('/api/usaha').send({ nama: 'Asing' }).expect(401);
  });
  it('pemilik menjalankan create, update, delete dan logout', async () => {
    const agent = await login();
    const query = vi.spyOn(db, 'query').mockResolvedValue({ rows: [produk] });
    query.mockClear();
    const create = await agent.post('/api/produk').send(produk).expect(201);
    expect(create.body.data.id).toBe(1);
    expect(query.mock.calls[0][1]).toEqual(['Kopi Susu','Minuman',18000,10,'Kopi segar']);
    await agent.put('/api/produk/1').send(produk).expect(200);
    await agent.delete('/api/produk/1').send({}).expect(200);
    await agent.post('/api/logout').send({}).expect(200);
    await agent.delete('/api/produk/1').send({}).expect(401);
  });
  it('menolak input dan mengembalikan 404 saat update/delete hilang', async () => {
    const agent = await login();
    vi.spyOn(db, 'query').mockResolvedValue({ rows: [] });
    await agent.post('/api/produk').send({ ...produk, harga: 0 }).expect(400);
    await agent.put('/api/produk/99').send(produk).expect(404);
    await agent.delete('/api/produk/99').send({}).expect(404);
  });
  it('menghasilkan JSON 500 ketika database gagal', async () => {
    vi.spyOn(db, 'query').mockRejectedValue(new Error('database offline'));
    const result = await request(app).get('/api/produk').expect(500);
    expect(result.body.message).not.toContain('offline');
  });
});

describe('chat AI', () => {
  it('middleware menolak pesan sebelum query atau AI', async () => {
    const query = vi.spyOn(db, 'query');
    await request(app).post('/api/chat').send({ message: '' }).expect(400);
    expect(query).not.toHaveBeenCalled();
  });
  it('mengambil konteks dan mempertahankan riwayat dalam session', async () => {
    vi.spyOn(db, 'query').mockImplementation(async sql => ({ rows: sql.includes('FROM usaha') ? [usaha] : [produk] }));
    const generateContent = vi.fn().mockResolvedValue({ response: { text: () => 'Kopi Rp18.000' } });
    vi.spyOn(ai, 'getModelForName').mockReturnValue({ generateContent });
    const agent = request.agent(app);
    await agent.post('/api/chat').send({ message: 'Bandingkan pilihan kopi'  }).expect(200);
    const result = await agent.post('/api/chat').send({ message: 'Mengapa begitu?'  }).expect(200);
    expect(result.body.data.reply).toBe('Kopi Rp18.000');
    expect(generateContent.mock.calls[1][0].contents).toHaveLength(3);
  });
  it('menjawab sapaan tanpa memanggil Gemini dan menyimpan riwayat', async () => {
    vi.spyOn(db, 'query').mockImplementation(async sql => ({ rows: sql.includes('FROM usaha') ? [usaha] : [produk] }));
    const generateContent = vi.fn().mockResolvedValue({ response: { text: () => 'Balasan lanjutan' } });
    const model = vi.spyOn(ai, 'getModelForName').mockReturnValue({ generateContent });
    const agent = request.agent(app);
    const result = await agent.post('/api/chat').send({ message: 'halo' }).expect(200);
    expect(result.body.data.reply).toContain('Warung Uji');
    expect(model).not.toHaveBeenCalled();
    const next = await agent.post('/api/chat').send({ message: 'Bandingkan pilihan kopi' }).expect(200);
    expect(next.body.data.reply).toBe('Balasan lanjutan');
    expect(generateContent.mock.calls[0][0].contents).toHaveLength(3);
  });
  it('menangani data usaha kosong dan gangguan AI', async () => {
    const query = vi.spyOn(db, 'query').mockResolvedValue({ rows: [] });
    await request(app).post('/api/chat').send({ message: 'Jelaskan pilihan yang cocok untuk rapat' }).expect(503);
    query.mockImplementation(async sql => ({ rows: sql.includes('FROM usaha') ? [usaha] : [produk] }));
    vi.spyOn(ai, 'getModelForName').mockImplementation(() => { throw new Error('quota'); });
    const result = await request(app).post('/api/chat').send({ message: 'Jelaskan pilihan yang cocok untuk rapat' }).expect(429);
    expect(result.body).toMatchObject({ success:false, code:'QUOTA', source:'provider-error' });
  });
});

describe('reservasi dan pesan pelanggan', () => {
  const tanggal = new Date(Date.now() + 7 * 86400000).toISOString().slice(0,10);
  const payload = { nama_pelanggan: 'Rina', layanan: 'Konsultasi', tanggal, jam: '08:00' };
  it('menyimpan pemesanan melalui model dan mengembalikan ringkasan', async () => {
    vi.spyOn(db, 'query').mockImplementation(async sql => {
      if (sql.includes('FROM usaha')) return { rows: [{ ...usaha, hari: '0,1,2,3,4,5,6' }] };
      if (sql.includes('INSERT INTO reservasi')) return { rows: [{ id: 1, ...payload }] };
      return { rows: [] };
    });
    const result = await request(app).post('/api/reservasi').send(payload).expect(201);
    expect(result.body.data.nama_pelanggan).toBe('Rina');
  });
  it('menolak input kosong dan slot terpakai', async () => {
    const query = vi.spyOn(db, 'query');
    await request(app).post('/api/reservasi').send({}).expect(400);
    query.mockImplementation(async sql => ({ rows: sql.includes('FROM usaha') ? [{ ...usaha, hari: '0,1,2,3,4,5,6' }] : [{ jam: '08:00:00' }] }));
    const result = await request(app).post('/api/reservasi').send(payload).expect(409);
    expect(result.body.slots).toContain('09:00');
  });
  it('memproses status reservasi untuk pemilik', async () => {
    const agent = await login();
    const query = vi.spyOn(db, 'query').mockResolvedValue({ rows: [{ id: 1, status: 'dibatalkan' }] });
    await agent.patch('/api/reservasi/1/status').send({ status: 'dibatalkan' }).expect(200);
    await agent.patch('/api/reservasi/1/status').send({ status: 'salah' }).expect(400);
    query.mockResolvedValue({ rows: [] });
    await agent.patch('/api/reservasi/999/status').send({ status: 'terkonfirmasi' }).expect(404);
  });
  it('menyimpan eskalasi dan menampilkan notifikasi pada pemilik', async () => {
    vi.spyOn(db, 'query').mockResolvedValue({ rows: [] });
    await request(app).post('/api/eskalasi').send({ nama: 'Rina', kontak: 'rina@example.test', pesan: 'Mohon hubungi saya' }).expect(201);
    await request(app).post('/api/eskalasi').send({}).expect(400);
    const agent = await login();
    vi.spyOn(db, 'query').mockResolvedValue({ rows: [{ baru: 1 }] });
    const result = await agent.get('/api/notifikasi').expect(200);
    expect(result.body.data.baru).toBe(1);
  });
  it('menyimpan jadwal dan FAQ yang valid', async () => {
    const agent = await login();
    vi.spyOn(db, 'query').mockResolvedValue({ rows: [{ id: 1 }] });
    await agent.put('/api/jadwal').send({ buka: '08:00', tutup: '17:00', durasi: 60, hari: [1,2], faq: 'Parkir tersedia' }).expect(200);
    await agent.put('/api/jadwal').send({ buka: '17:00', tutup: '08:00', durasi: 0, hari: [], faq: '' }).expect(400);
  });
});
