(function(root) {
  const labels={normal:'Normal',ambiguous:'Ambigu',outside:'Di luar konteks',missing:'API key kosong (simulasi)',
    quota:'Kuota habis (simulasi)',latency:'Latency',consistency:'Konsistensi'};
  const isReal=r=>r.ok===true && r.source==='gemini';
  function comparable(rows) {
    return new Set(rows.map(r=>r.prompt)).size===1 &&
      new Set(rows.map(r=>r.model).filter(Boolean)).size<=1 &&
      new Set(rows.map(r=>r.context?.digest).filter(Boolean)).size<=1;
  }
  function median(rows) {
    if(rows.length!==5 || !rows.every(r=>isReal(r)&&Number.isFinite(r.ms)&&r.ms>=0) || !comparable(rows)) return null;
    return rows.map(r=>r.ms).sort((a,b)=>a-b)[2];
  }
  function mean(rows) {
    return median(rows)===null ? null : Math.round(rows.reduce((n,r)=>n+r.ms,0)/5);
  }
  function groups(rows) {
    const batches=new Map();
    rows.forEach(r=>{if(!batches.has(r.batch))batches.set(r.batch,[]);batches.get(r.batch).push(r)});
    return [...batches.values()];
  }
  const esc=value=>String(value??'Tidak tersedia').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/([\|`*_[\]])/g,'\\$1').replace(/\r?\n/g,'<br>');
  const filename=r=>r.type+'-'+r.id+'.png';
  const score=n=>['0','2','4'].includes(String(n))?String(n):'Belum dinilai';
  function report(rows,summary={}) {
    const lines=['# Evaluasi Integrasi AI Generatif pada SahabatUMKM','','## 1. Identitas','',
      '- Ahmad Miftianur Aqmal Aulia · 20250140117 · Kelas D',
      '- [Repository proyek](https://github.com/ahmadmiftianur-byte/PAW-Project-AsistenUmkm)',
      '- Tanggal (WIB) '+[...new Set(rows.map(r=>r.date))].join(', '),
      '- Provider Google Gemini. Sumber setiap hasil dicatat terpisah. Simulasi tidak menghasilkan balasan AI.',
      '- Evaluasi memakai percakapan baru, system prompt usaha, serta snapshot katalog pada saat permintaan.',
      '', 'Periksa kelengkapan screenshot dan analisis sebelum mengumpulkan. Ekspor ini mempertahankan kegagalan sebagai hasil pengujian.',
      '', '## 2. Pengujian input AI','',
      '| No. | Jenis | Pertanyaan | Sumber | Relevansi | Struktur | Analisis |',
      '|---|---|---|---|---|---|---|'];
    const inputs=rows.filter(r=>['normal','ambiguous','outside'].includes(r.type));
    inputs.forEach(r=>lines.push('| '+[r.id,labels[r.type],r.prompt,r.source,score(r.score),score(r.structure),r.note||'Lengkapi analisis'].map(esc).join(' | ')+' |'));
    function evidence(r) {
      lines.push('', '### Uji '+r.id+' · '+labels[r.type], '', '**Input** '+esc(r.prompt), '', '**Respons** '+esc(r.answer),
        '', 'Sumber '+esc(r.source)+' · HTTP '+esc(r.status)+' · '+esc(r.ms)+' ms · Model '+esc(r.model),
        '', 'Kode '+esc(r.code||'—')+' · Percobaan provider '+esc((r.attempts||[]).filter(a=>a.called).length),
        '', 'Analisis '+esc(r.note||'Belum dinilai.'),'',
        '![Bukti uji '+r.id+'](screenshots/week13/'+filename(r)+')');
      if(r.context) {
        lines.push('', 'Data pembanding '+esc(r.context.profile?.nama)+' · gaya '+esc(r.context.profile?.gaya_bahasa)+
          ' · jam '+esc(r.context.profile?.jam_buka)+' · lokasi '+esc(r.context.profile?.lokasi),
          '', 'Katalog '+esc((r.context.products||[]).map(p=>p.nama+' / Rp'+p.harga+' / stok '+p.stok).join('; ')),
          '', 'Sidik konteks '+esc(r.context.digest));
      }
    }
    inputs.forEach(evidence);
    lines.push('', '## 3. Evaluasi relevansi','',
      'Skor 0 berarti tidak relevan, 2 sebagian sesuai, dan 4 sesuai konteks serta instruksi. Penolakan middleware dicatat sebagai perlindungan aplikasi. Gangguan provider tidak dianggap jawaban AI yang relevan.');
    for(const type of ['normal','ambiguous','outside']) {
      const cases=inputs.filter(r=>r.type===type);
      lines.push('- '+labels[type]+' — '+cases.length+' hasil, '+cases.filter(r=>score(r.score)==='4').length+' mendapat 4, '+cases.filter(r=>score(r.score)==='Belum dinilai').length+' belum dinilai.');
    }
    lines.push('', '## 4. Error handling','',
      'Uji konfigurasi kosong memakai jalur konfigurasi dengan kunci kosong hanya pada permintaan uji. Uji kuota menirukan error provider 429. Kunci asli dan konfigurasi usaha tidak diubah.');
    rows.filter(r=>['missing','quota'].includes(r.type)).forEach(evidence);
    lines.push('', '## 5. Evaluasi performa','', '### A. Latency','',
      'Waktu diukur di browser sejak request dikirim hingga seluruh respons diterima. Median dan rata-rata hanya dihitung dari lima respons Gemini berhasil dengan prompt, model, dan konteks yang sebanding. Waktu kegagalan tetap dicatat, tetapi tidak dianggap kecepatan jawaban AI.');
    for(const batch of groups(rows).filter(b=>b[0].type==='latency')) {
      lines.push('', '| Panggilan | Model | Status | Waktu (ms) |','|---|---|---|---:|');
      batch.forEach((r,i)=>lines.push('| '+[i+1,r.model,r.ok?'Berhasil':r.code||'Gagal',r.ms].map(esc).join(' | ')+' |'));
      const m=median(batch),avg=mean(batch);
      lines.push('',m===null?'Median dan rata-rata belum tersedia. Lima respons Gemini yang sebanding belum lengkap.':
        'Median **'+m+' ms**. Rata-rata **'+avg+' ms**. Target PRD rata-rata < 10.000 ms '+(avg<10000?'tercapai':'belum tercapai')+' pada batch ini.');
      batch.forEach(evidence);
    }
    lines.push('',esc(summary.latency||'Lengkapi penilaian waktu respons.'),'','### B. Konsistensi');
    for(const batch of groups(rows).filter(b=>b[0].type==='consistency')) {
      lines.push('', 'Respons Gemini berhasil '+batch.filter(isReal).length+' dari 3. '+
        (comparable(batch)?'Prompt, model, dan konteks tidak berbeda dalam batch yang tercatat.':'Ada perbedaan prompt, model, atau konteks. Hasil tidak sepenuhnya sebanding.'));
      batch.forEach(evidence);
    }
    lines.push('',esc(summary.consistency||'Bandingkan fakta, struktur, dan bagian wajib pada tiga respons.'),
      '', '### C. Penggunaan token','',
      'Jumlah mengikuti metadata provider, termasuk total yang dilaporkan provider. Nilai yang tidak tersedia tidak dihitung sebagai nol. Angka pada respons gagal yang tidak dilaporkan tidak ditaksir.',
      '', '| Uji | Model/sumber | Input | Output | Total |','|---|---|---:|---:|---:|');
    rows.forEach(r=>lines.push('| '+[r.id,r.model||r.source,r.tokens?.input,r.tokens?.output,r.tokens?.total].map(esc).join(' | ')+' |'));
    lines.push('',esc(summary.tokens||'Jelaskan token yang tersedia atau alasan data tidak tersedia.'),
      '', '## 6. Analisis kualitas','',
      '| Uji | Ketepatan temuan | Penyebab | Usulan perbaikan | Total / 12 | Alasan |','|---|---:|---:|---:|---:|---|');
    for(const r of rows.filter(r=>r.reason||r.finding!=null||r.cause!=null||r.fix!=null)) {
      const values=[r.finding,r.cause,r.fix].map(score);
      const total=values.includes('Belum dinilai')?'Belum lengkap':values.reduce((s,n)=>s+Number(n),0);
      lines.push('| '+[r.id,...values,total,r.reason||'Lengkapi alasan tiap nilai'].map(esc).join(' | ')+' |');
    }
    lines.push('',esc(summary.quality||'Jelaskan temuan aktual, penyebab, dan usulan perbaikan.'),
      '', '## 7. Kesimpulan','',esc(summary.conclusion||'Lengkapi kesimpulan berdasarkan bukti dan satu rekomendasi.'),'');
    return lines.join('\n');
  }
  const api={labels,median,mean,groups,filename,report,comparable};
  if(typeof module!=='undefined')module.exports=api;else root.evaluationReport=api;
})(globalThis);
