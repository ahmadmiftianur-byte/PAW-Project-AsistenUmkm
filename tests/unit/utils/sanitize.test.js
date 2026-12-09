import { describe, it, expect } from 'vitest';
const {
  trimText,
  collapseSpaces,
  escapeHtmlEntities,
  sanitizeForHtmlText,
  normalizeEmail,
} = require('../../../utils/sanitize');

describe('sanitasi input', () => {
  it('menghapus spasi depan dan belakang serta kontrol karakter tanpa mengubah isi valid', () => {
    expect(trimText('  Rizki Ramadan  ')).toBe('Rizki Ramadan');
    expect(collapseSpaces('  Rizki   Ramadan \n ')).toBe('Rizki Ramadan');
    expect(trimText(12345)).toBe('');
  });

  it('mengubah simbol HTML berbahaya menjadi entity aman', () => {
    expect(escapeHtmlEntities('<b>tes</b>')).toBe('&lt;b&gt;tes&lt;&#x2F;b&gt;');
    expect(sanitizeForHtmlText('  <img src=x onerror=alert(1)>  ')).toBe(
      '&lt;img src=x onerror=alert(1)&gt;'
    );
  });

  it('menormalisasi alamat email Gmail dengan alias dan huruf kapital', () => {
    expect(normalizeEmail('  Budi.Santoso+promo@GMAIL.com ')).toBe('budisantoso@gmail.com');
    expect(normalizeEmail('Admin@Example.ORG')).toBe('admin@example.org');
  });
});
