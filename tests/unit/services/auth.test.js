import { it, expect } from 'vitest';
const { hashPassword, verifyPassword } = require('../../../service/auth.service');
it('password diverifikasi dan setiap hash memakai salt berbeda', () => {
  const hash = hashPassword('password-pemilik-123');
  expect(verifyPassword('password-pemilik-123', hash)).toBe(true);
  expect(verifyPassword('password-salah', hash)).toBe(false);
  expect(hashPassword('password-pemilik-123')).not.toBe(hash);
  expect(verifyPassword('password-pemilik-123', 'invalid')).toBe(false);
});
