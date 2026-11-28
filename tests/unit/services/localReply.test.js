import { it, expect } from 'vitest';
const local = require('../../../service/localReply.service');
const { usaha, produk } = require('../../fixtures/data');

it.each(['halo', 'menunya apa?', 'alamatnya di mana?', 'jam buka?', 'harga Kopi Susu berapa?', 'saya ingin reservasi'])('menjawab pertanyaan data tanpa AI: %s', question => {
  expect(local.answer(question, usaha, [produk])).toBeTruthy();
});

it('menggunakan produk dari pesan sebelumnya untuk pertanyaan harga lanjutan', () => {
  const reply = local.answer('Harganya berapa?', usaha, [produk], [{ role: 'user', text: 'Kopi Susu ada?' }]);
  expect(reply).toContain('18.000');
});

it('meneruskan permintaan analisis ke Gemini', () => {
  expect(local.answer('Bandingkan pilihan produk', usaha, [produk])).toBeNull();
});

it('memberi label template pada tiga ide cadangan', () => {
  const reply = local.fallback('Berikan 3 ide konten Instagram untuk produk kami', usaha, [produk]);
  expect(reply).toContain('template');
  expect(reply).toContain('3.');
});
