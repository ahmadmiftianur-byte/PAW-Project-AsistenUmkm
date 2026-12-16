import { it, expect, vi } from 'vitest';
const config = require('../../../config/gemini');
const service = require('../../../service/gemini.service');
const { usaha, produk } = require('../../fixtures/data');
it('mengirim profil, FAQ, harga, gaya bahasa dan riwayat ke Gemini', async () => {
  const generateContent = vi.fn().mockResolvedValue({ response: { text: () => '  Kopi tersedia  ' } });
  const model = vi.spyOn(config, 'getModelForName').mockReturnValue({ generateContent });
  const result = await service.sendMessage('Harganya?', usaha, [produk], [{ role: 'user', text: 'Kopi?' }, { role: 'model', text: 'Ada.' }]);
  expect(result).toBe('Kopi tersedia');
  const instruction = model.mock.calls[0][0];
  for (const value of ['Warung Uji', '18.000', 'Parkir tersedia', 'ramah']) expect(instruction).toContain(value);
  expect(generateContent.mock.calls[0][0].contents).toHaveLength(3);
  expect(generateContent.mock.calls[0][0].generationConfig.maxOutputTokens).toBe(2048);
});
it('menangani respons kosong', async () => {
  vi.spyOn(config, 'getModelForName').mockReturnValue({ generateContent: async () => ({ response: { text: () => '' } }) });
  await expect(service.sendMessage('Halo', usaha, [])).rejects.toThrow('kosong');
});
it('meneruskan gangguan API', async () => {
  vi.stubEnv('GEMINI_MODEL', 'quota-test');
  vi.stubEnv('GEMINI_FALLBACK_MODEL', 'quota-test');
  vi.spyOn(config, 'getModelForName').mockReturnValue({ generateContent: async () => { throw new Error('quota'); } });
  await expect(service.sendMessage('Halo', usaha, [])).rejects.toThrow('quota');
  vi.unstubAllEnvs();
});
it('berpindah ke model cadangan saat model utama membalas 503', async () => {
  const getModel = vi.spyOn(config, 'getModelForName')
    .mockReturnValueOnce({ generateContent: async () => { throw new Error('503 high demand'); } })
    .mockReturnValueOnce({ generateContent: async () => ({ response: { text: () => 'Balasan cadangan' } }) });
  await expect(service.sendMessage('Halo', usaha, [])).resolves.toBe('Balasan cadangan');
  expect(getModel).toHaveBeenNthCalledWith(1, expect.any(String), 'gemini-3.8-flash');
  expect(getModel).toHaveBeenNthCalledWith(2, expect.any(String), 'gemini-3.6-flash');
});
it('mengatur batas tunggu Gemini selama 15 detik', () => {
  const { getModelForName } = config;
  const { GoogleGenerativeAI } = require('@google/generative-ai');
  const modelSpy = vi.spyOn(GoogleGenerativeAI.prototype, 'getGenerativeModel').mockReturnValue({ generateContent: vi.fn() });
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
  getModelForName('instruksi', 'gemini-test');
  expect(modelSpy).toHaveBeenCalledWith(expect.objectContaining({ model: 'gemini-test' }), { timeout: 15000 });
  vi.unstubAllEnvs();
});
