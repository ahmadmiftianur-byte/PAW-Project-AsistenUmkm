import { it, expect, vi } from 'vitest';
const request = require('supertest');
const fs = require('node:fs');
const path = require('node:path');
const ejs = require('ejs');
const db = require('../../config/database');
const app = require('../../app');
const {hashPassword} = require('../../service/auth.service');
const ai = require('../../config/gemini');
const {usaha,produk} = require('../fixtures/data');
const dir = path.resolve('tugas/evidence/week12');
const payload = "<script>alert('XSS dari ' + document.cookie)</script>";
function snapshot(name,html) {
  if (process.env.WEEK12_CAPTURE !== '1') return;
  fs.mkdirSync(dir,{recursive:true});
  html=html.replaceAll('href="/css/style.css"','href="../../../public/css/style.css"')
    .replaceAll('src="/js/','src="../../../public/js/');
  const caption = name === '03-html-escaping'
    ? 'Output EJS asli dari uji template. HTML mentah terisolasi dalam sandbox. Dibuka offline.'
    : 'Respons Express/Supertest dengan model database dan Gemini dimock. Dibuka offline.';
  html=html.replace('<body>','<body><div style="background:#fff0b7;padding:12px;color:#533f00;font:14px system-ui;text-align:center"><strong>WEEK12 · BUKTI PENGUJIAN</strong> — '+caption+'</div>');
  fs.writeFileSync(path.join(dir,name+'.html'),html);
}
it('merekam respons nyata Express untuk validasi, sanitasi, pencarian, dan output chat',async()=>{
  const owner={username:'pemilik',password_hash:hashPassword('password-pemilik-123')};
  const query=vi.spyOn(db,'query').mockImplementation(async sql=>({rows:
    sql.includes('FROM pemilik')?[owner]:sql.includes('FROM usaha')?[usaha]:
    sql.includes('ILIKE $1')?[]:sql.includes('FROM produk')?[produk]:[]}));
  const agent=request.agent(app);
  await agent.post('/api/login').send({username:'pemilik',password:'password-pemilik-123'}).expect(200);
  const invalid=await agent.post('/demo/validasi-server-side').type('form')
    .send({nama:'',kategori:'Minuman',harga:'99999999999999',stok:'999999999999'}).expect(400);
  expect(invalid.text).toContain('Ditolak oleh Server');
  snapshot('01-validasi-server-side',invalid.text);
  const sanitized=await agent.post('/demo/sanitasi').type('form')
    .send({teks:'   Rizki Ramadan   ',email_input:''}).expect(200);
  snapshot('02-sanitasi-spasi',sanitized.text);
  const tags=await agent.post('/demo/sanitasi').type('form').send({teks:'  <b>tes</b>  '}).expect(200);
  expect(tags.text).toContain('&amp;lt;b&amp;gt;');
  snapshot('02b-sanitasi-html',tags.text);
  const sql="' OR '1'='1";
  query.mockClear();
  const search=await agent.get('/').query({q:sql}).expect(200);
  expect(query.mock.calls[0][0]).toContain('ILIKE $1');
  expect(query.mock.calls[0][1]).toEqual(["%"+sql+"%"]);
  snapshot('04-sql-injection',search.text);
  const chat=await agent.get('/chat').expect(200);
  vi.spyOn(ai,'getModelForName').mockReturnValue({generateContent:async()=>({response:{
    text:()=> 'Balasan model Gemini mock untuk uji output: <img src=x onerror=alert(1)>'
  }})});
  const response=await agent.post('/api/chat').send({message:payload}).expect(200);
  expect(response.body.data.reply).toContain('<img');
  let html=chat.text.replace('<script src="/js/chat.js"', '<script src="snapshot-network.js"></script><script src="/js/chat.js"');
  snapshot('05-xss-chat',html);
  if(process.env.WEEK12_CAPTURE==='1') {
    // Only replay responses actually captured above. This test fixture never contacts a provider.
    const replay = JSON.stringify({reply:response.body,usaha:{success:true,data:usaha}});
    fs.writeFileSync(path.join(dir,'snapshot-network.js'),
      'const captured='+replay+';window.fetch=async(url)=>({ok:true,status:200,json:async()=>url==="/api/chat"?captured.reply:url==="/api/usaha"?captured.usaha:{success:true}});');
  }
});
it('membandingkan auto-escape EJS dengan template raw di sandbox',async()=>{
  const input='<b>apa gitu</b> <img src=x onerror=alert(1)>';
  const safe=await ejs.renderFile(path.resolve('views/demo/escape-html.ejs'),{
    appName:'SahabatUMKM',isOwner:false,currentPath:'/demo/escape-html',submitted:true,input
  });
  const raw=await ejs.renderFile(path.resolve('views/demo/raw-frame.ejs'),{input});
  expect(safe).toContain('&lt;b&gt;apa gitu&lt;/b&gt;');
  expect(raw).toContain('<b>apa gitu</b>');
  // Offline equivalent of the separate raw-frame response, still in an opaque sandbox.
  const html=safe.replace(/src="\/demo\/raw-frame\?input=[^"]*"/,
    'src="data:text/html;charset=utf-8,'+encodeURIComponent(raw).replaceAll("'","%27")+'"');
  snapshot('03-html-escaping',html);
});
