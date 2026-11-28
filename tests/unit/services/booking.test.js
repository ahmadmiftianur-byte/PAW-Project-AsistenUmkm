import { describe, it, expect, vi } from 'vitest';
const db = require('../../../config/database');
const Usaha = require('../../../models/usaha.model');
const booking = require('../../../service/booking.service');
const { usaha, reservasi } = require('../../fixtures/data');
const tomorrow = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const allDays = { ...usaha, hari: '0,1,2,3,4,5,6' };
describe('slot reservasi', () => {
  it('membentuk slot sesuai durasi, hari, dan jam', () => {
    expect(booking.slotTimes('2099-06-01', { ...allDays, tutup: '10:30' })).toEqual(['08:00', '09:00']);
    expect(booking.slotTimes('2099-06-01', { ...allDays, hari: '' })).toEqual([]);
    expect(booking.slotTimes('2026-02-30', allDays)).toEqual([]);
    expect(booking.slotTimes('2099-06-01', { ...allDays, durasi: 0 })).toEqual([]);
  });
  it('menolak waktu lampau dalam zona WIB', () => {
    expect(booking.slotTimes('2026-11-30', { ...allDays, tutup: '10:00' }, new Date('2026-11-30T01:30:00Z'))).toEqual(['09:00']);
  });
  it('menghapus slot terpakai dari alternatif', async () => {
    vi.spyOn(Usaha, 'getUsaha').mockResolvedValue(allDays);
    vi.spyOn(db, 'query').mockResolvedValue({ rows: [{ jam: '08:00:00' }] });
    const slots = await booking.available(tomorrow);
    expect(slots).not.toContain('08:00'); expect(slots).toContain('09:00');
  });
  it('menolak data kosong sebelum menyentuh database', async () => {
    const query = vi.spyOn(db, 'query');
    expect((await booking.book({})).status).toBe(400); expect(query).not.toHaveBeenCalled();
  });
  it('menyimpan reservasi valid', async () => {
    vi.spyOn(Usaha, 'getUsaha').mockResolvedValue(allDays);
    vi.spyOn(db, 'query').mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [reservasi] });
    expect((await booking.book({ ...reservasi, tanggal: tomorrow })).status).toBe(201);
  });
  it('mengubah pelanggaran unique menjadi konflik dan alternatif', async () => {
    vi.spyOn(Usaha, 'getUsaha').mockResolvedValue(allDays);
    vi.spyOn(db, 'query').mockResolvedValueOnce({ rows: [] }).mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: '23505' })).mockResolvedValueOnce({ rows: [{ jam: '08:00:00' }] });
    const result = await booking.book({ ...reservasi, tanggal: tomorrow });
    expect(result.status).toBe(409); expect(result.slots).not.toContain('08:00');
  });
  it('menolak jam yang tidak sesuai slot', async () => {
    vi.spyOn(Usaha, 'getUsaha').mockResolvedValue(allDays);
    vi.spyOn(db, 'query').mockResolvedValue({ rows: [] });
    expect((await booking.book({ ...reservasi, tanggal: tomorrow, jam: '08:30' })).status).toBe(409);
  });
  it('meneruskan kegagalan database selain benturan slot', async () => {
    vi.spyOn(Usaha, 'getUsaha').mockResolvedValue(allDays);
    vi.spyOn(db, 'query').mockResolvedValueOnce({ rows: [] }).mockRejectedValueOnce(new Error('offline'));
    await expect(booking.book({ ...reservasi, tanggal: tomorrow })).rejects.toThrow('offline');
  });
});
