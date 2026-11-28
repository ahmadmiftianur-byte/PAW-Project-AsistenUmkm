const db = require('../config/database');
const Usaha = require('../models/usaha.model');

function todayJakarta() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

function slotTimes(tanggal, usaha, now = new Date()) {
  const date = new Date(`${tanggal}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal || '') || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== tanggal) return [];
  if (!String(usaha.hari).split(',').includes(String(date.getUTCDay()))) return [];
  const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  const result = [];
  const duration = Number(usaha.durasi);
  if (!Number.isInteger(duration) || duration < 15 || duration > 240) return [];
  for (let start = minutes(usaha.buka); start + duration <= minutes(usaha.tutup); start += duration) {
    const jam = `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`;
    if (new Date(`${tanggal}T${jam}:00+07:00`) > now) result.push(jam);
  }
  return result;
}

async function available(tanggal) {
  if (typeof tanggal !== 'string' || tanggal < todayJakarta() || tanggal > String(Number(todayJakarta().slice(0, 4)) + 1) + todayJakarta().slice(4)) return [];
  const usaha = await Usaha.getUsaha();
  if (!usaha) return [];
  const times = slotTimes(tanggal, usaha);
  if (!times.length) return [];
  const { rows } = await db.query("SELECT jam FROM reservasi WHERE tanggal = $1 AND status <> 'dibatalkan'", [tanggal]);
  const busy = new Set(rows.map(row => String(row.jam).slice(0, 5)));
  return times.filter(jam => !busy.has(jam));
}

async function alternatives(tanggal, jam, slots) {
  if (slots.length) {
    const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
    return [...slots].sort((a, b) => Math.abs(minutes(a) - minutes(jam)) - Math.abs(minutes(b) - minutes(jam)))
      .slice(0, 3).map(time => ({ tanggal, jam: time }));
  }
  const date = new Date(`${tanggal}T12:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== tanggal || tanggal < todayJakarta()) return [];
  for (let offset = 1; offset <= 7; offset += 1) {
    date.setUTCDate(date.getUTCDate() + 1);
    const day = date.toISOString().slice(0, 10);
    const times = await available(day);
    if (times.length) return times.slice(0, 3).map(time => ({ tanggal: day, jam: time }));
  }
  return [];
}

async function book(input) {
  const { nama_pelanggan, layanan, tanggal, jam, catatan } = input;
  if (typeof nama_pelanggan !== 'string' || !nama_pelanggan.trim() || nama_pelanggan.length > 150 || typeof layanan !== 'string' || !layanan.trim() || layanan.length > 150 || typeof tanggal !== 'string' || typeof jam !== 'string' || (catatan != null && (typeof catatan !== 'string' || catatan.length > 1000))) {
    return { status: 400, message: 'Isi nama, layanan, tanggal, dan jam dengan benar.' };
  }
  const slots = await available(tanggal);
  if (!slots.includes(jam.slice(0, 5)) || !/^\d{2}:\d{2}(:00)?$/.test(jam)) {
    return { status: 409, message: 'Slot tidak tersedia. Pilih salah satu waktu alternatif.', slots, alternatif: await alternatives(tanggal, jam, slots) };
  }
  try {
    const { rows } = await db.query(
      'INSERT INTO reservasi(nama_pelanggan, layanan, tanggal, jam, catatan) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [nama_pelanggan.trim(), layanan.trim(), tanggal, jam, catatan || null]
    );
    return { status: 201, message: 'Reservasi berhasil disimpan.', data: rows[0] };
  } catch (error) {
    if (error.code !== '23505') throw error;
    const remaining = await available(tanggal);
    return { status: 409, message: 'Slot baru saja dipesan pelanggan lain. Pilih waktu alternatif.', slots: remaining, alternatif: await alternatives(tanggal, jam, remaining) };
  }
}

module.exports = { available, alternatives, book, slotTimes };
