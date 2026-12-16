import { it, expect, vi } from 'vitest';
const { resetOwner } = require('../../../scripts/reset-owner');
const { verifyPassword } = require('../../../service/auth.service');
it('mengganti hanya hash password akun yang ada dan tidak mencetak password',async()=>{
  const db={query:vi.fn().mockResolvedValue({rows:[{id:1,username:'pemilik'}]})};
  const log=vi.fn();
  const password='PasswordUjiBaru123!';
  await resetOwner(db,async()=> 'RESET',async()=>password,log);
  const [sql,args]=db.query.mock.calls[1];
  expect(sql).toBe('UPDATE pemilik SET password_hash = $1 WHERE id = $2');
  expect(verifyPassword(password,args[0])).toBe(true);
  expect(args[1]).toBe(1);
  expect(JSON.stringify(log.mock.calls)).not.toContain(password);
});
it('tidak mengubah password saat dibatalkan',async()=>{
  const db={query:vi.fn().mockResolvedValue({rows:[{id:1,username:'pemilik'}]})};
  expect(await resetOwner(db,async()=> 'BATAL',vi.fn(),vi.fn())).toBe(false);
  expect(db.query).toHaveBeenCalledTimes(1);
});
it('tidak menulis password yang konfirmasinya berbeda',async()=>{
  const db={query:vi.fn().mockResolvedValue({rows:[{id:1,username:'pemilik'}]})};
  const secret=vi.fn().mockResolvedValueOnce('PasswordUjiBaru123!').mockResolvedValueOnce('Berbeda123456!');
  await expect(resetOwner(db,async()=> 'RESET',secret,vi.fn())).rejects.toThrow('tidak sama');
  expect(db.query).toHaveBeenCalledTimes(1);
});
