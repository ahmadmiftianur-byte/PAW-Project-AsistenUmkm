import { it, expect, vi } from 'vitest';
const request = require('supertest');
const db = require('../../config/database');
const ai = require('../../config/gemini');
const app = require('../../app');
const { hashPassword } = require('../../service/auth.service');
const { usaha, produk } = require('../fixtures/data');

it('pemilik membuat deskripsi dan tiga ide konten, serta menangani hasil AI tidak sesuai', async () => {
  vi.spyOn(db, 'query').mockResolvedValue({ rows: [{ username: 'pemilik', password_hash: hashPassword('password-pemilik-123') }] });
  const agent = request.agent(app);
  await agent.post('/api/login').send({ username: 'pemilik', password: 'password-pemilik-123' }).expect(200);
  vi.spyOn(db, 'query').mockImplementation(async sql => ({ rows: sql.includes('FROM usaha') ? [usaha] : [produk] }));
  let output = { deskripsi: Array(60).fill('kopi').join(' ') };
  vi.spyOn(ai, 'getModelForName').mockReturnValue({ generateContent: async () => ({ response: { text: () => JSON.stringify(output) } }) });
  const payload = { produk_id: 1, jenis: 'deskripsi', kata_kunci: 'segar, praktis', platform: 'Instagram' };
  const result = await agent.post('/api/konten').send(payload).expect(200);
  expect(result.body.data.deskripsi.split(' ')).toHaveLength(60);
  output = { ide: [1,2,3].map(index => ({ judul: 'Ide '+index, caption: 'Kopi segar untuk harimu' })) };
  const ideas = await agent.post('/api/konten').send({ ...payload, jenis: 'ide' }).expect(200);
  expect(ideas.body.data.ide).toHaveLength(3);
  output = { deskripsi: 'Terlalu pendek' };
  await agent.post('/api/konten').send(payload).expect(503);
  await agent.post('/api/konten').send({ ...payload, kata_kunci: 'satu' }).expect(400);
});

it('menolak password salah dan menjaga informasi pelanggan dari akses publik', async () => {
  vi.spyOn(db, 'query').mockResolvedValue({ rows: [] });
  await request(app).post('/api/login').send({ username: 'asing', password: 'salah' }).expect(401);
  await request(app).post('/api/konten').send({}).expect(401);
  await request(app).get('/api/notifikasi').expect(401);
  await request(app).patch('/api/eskalasi/1').send({}).expect(401);
});

it('menghasilkan JSON untuk endpoint yang tidak ditemukan', async () => {
  const result = await request(app).get('/api/tidak-ada').expect(404);
  expect(result.body.success).toBe(false);
});
