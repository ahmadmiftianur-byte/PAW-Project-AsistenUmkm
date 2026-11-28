import { it, expect, vi } from 'vitest';
const model = require('../../../models/produkModel');
const controller = require('../../../controllers/produkController');
const { produk } = require('../../fixtures/data');
function response() { return { status: vi.fn().mockReturnThis(), json: vi.fn() }; }
it('menyimpan produk valid dengan data yang dibersihkan', async () => {
  const create = vi.spyOn(model, 'create').mockResolvedValue(produk); const res = response();
  await controller.createProduk({ body: { ...produk, nama: '  Kopi Susu  ' } }, res);
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ nama: 'Kopi Susu' }));
  expect(res.status).toHaveBeenCalledWith(201);
});
it.each([{ harga: -1 }, { harga: '' }, { nama: '' }, { stok: 1.5 }, { stok: null }, { kategori: '' }])('menolak produk tidak valid %j', async patch => {
  const create = vi.spyOn(model, 'create'); const res = response();
  await controller.createProduk({ body: { ...produk, ...patch } }, res);
  expect(res.status).toHaveBeenCalledWith(400); expect(create).not.toHaveBeenCalled();
});
it.each(['0', '-1', 'abc', '1.2'])('menolak ID %s', async id => {
  const res = response(); await controller.getProdukById({ params: { id } }, res); expect(res.status).toHaveBeenCalledWith(400);
});
it('mengembalikan 404 untuk produk hilang', async () => {
  vi.spyOn(model, 'getById').mockResolvedValue(null); const res = response();
  await controller.getProdukById({ params: { id: '99' } }, res); expect(res.status).toHaveBeenCalledWith(404);
});
