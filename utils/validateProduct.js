const { trimText } = require('./sanitize');

const MAX_HARGA = 9999999999.99;
const MAX_STOK = 2147483647;
function validNumber(value) {
  return (typeof value === 'number' && Number.isFinite(value)) ||
    (typeof value === 'string' && /^\d+(?:\.\d{1,2})?$/.test(value.trim()));
}
function validateProduct(body = {}) {
  const errors = [];
  const nama = trimText(body.nama);
  const kategori = trimText(body.kategori);
  const deskripsi = trimText(body.deskripsi);
  if (typeof body.nama !== 'string' || !nama || nama.length > 150) errors.push('Nama produk wajib berupa teks, maksimal 150 karakter.');
  if (typeof body.kategori !== 'string' || !kategori || kategori.length > 100) errors.push('Kategori wajib berupa teks, maksimal 100 karakter.');
  if ((body.deskripsi != null && typeof body.deskripsi !== 'string') || deskripsi.length > 2000) errors.push('Deskripsi harus berupa teks, maksimal 2000 karakter.');
  const harga = Number(body.harga);
  const stok = Number(body.stok);
  if (!validNumber(body.harga) || harga < 1 || harga > MAX_HARGA || Math.abs(harga * 100 - Math.round(harga * 100)) > 0.0002) {
    errors.push('Harga harus berupa angka antara 1 dan 9.999.999.999,99 dengan maksimal dua angka desimal.');
  }
  if (!validNumber(body.stok) || !Number.isInteger(stok) || stok < 0 || stok > MAX_STOK) errors.push('Stok harus berupa bilangan bulat antara 0 dan 2.147.483.647.');
  return { errors, data: { nama, kategori, harga, stok, deskripsi } };
}
module.exports = { validateProduct };
