import { it, expect, vi } from 'vitest';
const { classify } = require('../../../service/aiError');
const { generate, usage } = require('../../../service/gemini.service');
const local = require('../../../service/localReply.service');
const { median, report } = require('../../../public/js/evaluation-report');
const config = require('../../../config/gemini');
const { usaha, produk } = require('../../fixtures/data');

it.each([[429,'QUOTA'], [403,'AUTH'], [404,'MODEL'], [503,'BUSY'], [504,'TIMEOUT']])('memetakan HTTP %i tanpa membocorkan pesan provider', (status, code) => {
  const info = classify({ status, message:'secret-test' });
  expect(info.code).toBe(code);
  expect(info.message).not.toContain('secret-test');
});
it('menjaga total provider dan membedakan nol dari data yang tidak tersedia', () => {
  expect(usage({promptTokenCount:0,totalTokenCount:9})).toEqual({input:0,output:null,total:9});
});
it('simulasi terpisah dari permintaan nyata dan tidak mengubah konfigurasi global', async () => {
  const key = process.env.GEMINI_API_KEY;
  await expect(generate('Tanya',usaha,[produk],[],'missing')).rejects.toMatchObject({code:'KEY_MISSING'});
  await expect(generate('Tanya',usaha,[produk],[],'quota')).rejects.toMatchObject({status:429});
  expect(process.env.GEMINI_API_KEY).toBe(key);
  vi.spyOn(config,'getModelForName').mockReturnValue({generateContent:async()=>({response:{
    text:()=> 'Kopi', usageMetadata:{promptTokenCount:12,candidatesTokenCount:3,totalTokenCount:19}
  }})});
  expect(await generate('Tanya',usaha,[produk])).toMatchObject({source:'gemini',tokens:{input:12,output:3,total:19}});
});
it('menghitung dua produk dari riwayat dan harga terbaru',()=>{
  expect(local.answer('Kalau beli dua berapa?',usaha,[produk],[{role:'user',text:'Ada Kopi Susu?'}])).toContain('36.000');
});
it('meminta klarifikasi ketika harga tidak memiliki rujukan',()=>{
  expect(local.answer('Berapa harganya?',usaha,[produk])).toContain('Produk mana');
});
it('menghitung median numerik hanya untuk lima jawaban nyata dengan prompt sama',()=>{
  const rows = [51,300,2,10,4].map(ms=>({ms,source:'gemini',ok:true,prompt:'sama'}));
  expect(median(rows)).toBe(10);
  expect(median(rows.slice(1))).toBeNull();
  expect(median([...rows.slice(1),{...rows[0],source:'database'}])).toBeNull();
  expect(median([...rows.slice(1),{...rows[0],prompt:'lain'}])).toBeNull();
});
it('ekspor mempertahankan skor nol dan mengamankan HTML jawaban',()=>{
  const md=report([{id:1,type:'normal',prompt:'Halo',score:'0',answer:'<script>alert(1)</script>',source:'gemini',ms:80,status:200}]);
  expect(md).toContain('normal-1.png');
  expect(md).toContain('| 0 |');
  expect(md).not.toContain('<script>');
});
