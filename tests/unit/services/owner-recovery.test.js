import {it,expect,vi} from 'vitest';
const {recoverOwner}=require('../../../scripts/recover-owner');
const {verifyPassword}=require('../../../service/auth.service');
it('mengembalikan username aktual dan password baru yang cocok dengan hash tanpa mengubah username lama',async()=>{
  const db={query:vi.fn().mockResolvedValue({rows:[{username:'nama-pemilik-lama'}]})};
  const credentials=await recoverOwner(db);
  const [sql,args]=db.query.mock.calls[0];
  expect(credentials.username).toBe('nama-pemilik-lama');
  expect(credentials.password.length).toBeGreaterThanOrEqual(20);
  expect(verifyPassword(credentials.password,args[1])).toBe(true);
  expect(sql).toContain('DO UPDATE SET password_hash = EXCLUDED.password_hash');
  expect(sql).not.toMatch(/UPDATE SET username/);
  expect(sql).not.toMatch(/DELETE|DROP/i);
});
it('tidak mengaku berhasil saat database gagal',async()=>{
  const db={query:vi.fn().mockRejectedValue(new Error('database unavailable'))};
  await expect(recoverOwner(db)).rejects.toThrow('database unavailable');
});
