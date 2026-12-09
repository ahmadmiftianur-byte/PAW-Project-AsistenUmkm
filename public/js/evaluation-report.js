// Shared by the browser and the tests. Only completed real responses count toward the median.
(function (root) {
  const labels = {normal:'Normal', ambiguous:'Ambigu', outside:'Di luar konteks', missing:'Simulasi API key kosong',
    quota:'Simulasi kuota habis', latency:'Latency', consistency:'Konsistensi'};
  const isReal = r => r.source === 'gemini' && r.ok;
  function median(rows) {
    if (rows.length !== 5 || !rows.every(isReal) || new Set(rows.map(r => r.prompt)).size !== 1) return null;
    return rows.map(r => r.ms).sort((a,b) => a-b)[2];
  }
  function groups(rows) {
    const batches = new Map();
    for (const r of rows) {
      if (!batches.has(r.batch)) batches.set(r.batch, []);
      batches.get(r.batch).push(r);
    }
    return Array.from(batches.values());
  }
  const escape = value => String(value ?? 'Tidak tersedia').replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/([\\|`*_[\]])/g,'\\$1').replace(/\r?\n/g,'<br>');
  const filename = r => r.type + '-' + r.id + '.png';
  function report(rows, summary = {}) {
    const lines = ['# Evaluasi integrasi AI generatif pada SahabatUMKM', '', '## 1. Identitas', '',
      '- Ahmad Miftianur Aqmal Aulia · 20250140117 · Kelas D',
      '- [Repository SahabatUMKM](https://github.com/ahmadmiftianur-byte/PAW-Project-AsistenUmkm)',
      '- Tanggal pengujian (WIB) ' + [...new Set(rows.map(r => r.date))].join(', '),
      '- Google Gemini melalui halaman Evaluasi AI, dengan katalog PostgreSQL dan sesi kosong untuk tiap permintaan.',
      '', '## 2. Pengujian input, relevansi, dan struktur', '', 'Kanal pengujian adalah web SahabatUMKM. Produk dan gaya mengikuti pertanyaan serta profil usaha yang aktif. Skor 0 berarti tidak sesuai, 2 sebagian sesuai, dan 4 sesuai. Penolakan middleware dinilai sebagai perilaku aplikasi.',
      '', '| No. | Jenis input | Pertanyaan | Relevansi | Struktur | Hasil dan analisis |', '|---|---|---|---|---|---|'];
    const inputs = rows.filter(r => ['normal','ambiguous','outside'].includes(r.type));
    for (const r of inputs) lines.push('| '+[r.id,labels[r.type],r.prompt,r.score || 'Belum dinilai',r.structure || 'Belum dinilai',r.note || 'Lengkapi analisis'].map(escape).join(' | ')+' |');
    function evidence(r) {
      lines.push('', '### Uji '+r.id+' · '+labels[r.type], '', '**Pertanyaan** '+escape(r.prompt), '',
        '**Hasil** '+escape(r.answer), '', escape(r.source)+' · HTTP '+r.status+' · '+r.ms+' ms',
        '', escape(r.note || 'Lengkapi analisis berdasarkan hasil di atas.'), '',
        '![Bukti uji '+r.id+'](screenshots/week13/'+filename(r)+')');
    }
    inputs.forEach(evidence);
    lines.push('', '### Ringkasan relevansi', '');
    for (const type of ['normal','ambiguous','outside']) {
      const cases = inputs.filter(r => r.type === type);
      lines.push('- '+labels[type]+' — '+cases.length+' pengujian, '+cases.filter(r=>r.score==='4').length+' mendapat skor 4, '+cases.filter(r=>!r.score).length+' belum dinilai.');
    }
    lines.push('', '## 3. Latency dan error handling', '', 'Simulasi memakai konfigurasi kosong per permintaan atau menirukan respons 429 di sisi server. Keduanya tidak mengubah kunci asli. OpenAI tidak digunakan.');
    rows.filter(r=>['missing','quota'].includes(r.type)).forEach(evidence);
    for (const batch of groups(rows).filter(b => b[0].type === 'latency')) {
      const m = median(batch);
      lines.push('', '| Percobaan | Waktu (ms) | Sumber |','|---|---:|---|');
      batch.forEach((r,i)=>lines.push('| '+(i+1)+' | '+r.ms+' | '+escape(r.source)+' |'));
      lines.push('',m === null ? 'Median belum tersedia karena lima respons Gemini belum lengkap.' : 'Median lima respons adalah **'+m+' ms**.');
      batch.forEach(evidence);
    }
    lines.push('',escape(summary.latency || 'Lengkapi penilaian waktu respons.'),'','## 4. Konsistensi');
    for (const batch of groups(rows).filter(b => b[0].type === 'consistency')) {
      lines.push('', 'Respons Gemini yang dapat dibandingkan berjumlah '+batch.filter(isReal).length+' dari 3.');
      batch.forEach(evidence);
    }
    lines.push('',escape(summary.consistency || 'Bandingkan struktur, fakta, dan model untuk tiga respons.'));
    lines.push('', '## 5. Token dan API', '', 'Waktu diukur di browser sejak pengiriman hingga seluruh respons diterima. Token mengikuti metadata Google Gemini. Data yang tidak dilaporkan tidak ditaksir.',
      '', '| Uji | Sumber atau model | Waktu (ms) | Input | Output | Total |','|---|---|---:|---:|---:|---:|');
    for (const r of rows) lines.push('| '+[r.id,r.model || r.source,r.ms,r.tokens?.input,r.tokens?.output,r.tokens?.total].map(escape).join(' | ')+' |');
    lines.push('',escape(summary.tokens || 'Jelaskan penggunaan token atau alasan data tidak tersedia.'));
    lines.push('', '## 6. Analisis kualitas', '', 'Temuan awal dari kode menunjukkan bahwa gangguan Gemini sebelumnya bisa terlihat seperti keberhasilan. Aplikasi kini membedakan sumber jawaban dan mengembalikan status gagal ketika provider bermasalah.',
      '', '| Uji | Ketepatan temuan | Penyebab | Usulan perbaikan | Total / 12 | Alasan |','|---|---:|---:|---:|---:|---|');
    for (const r of rows.filter(r => r.reason || r.finding || r.cause || r.fix)) {
      const scores = [r.finding,r.cause,r.fix];
      const total = scores.every(x => ['0','2','4'].includes(x)) ? scores.reduce((sum,x)=>sum+Number(x),0) : 'Belum lengkap';
      lines.push('| '+[r.id,...scores,total,r.reason || 'Lengkapi alasan setiap nilai'].map(escape).join(' | ')+' |');
    }
    lines.push('', '## 7. Kesimpulan dan rekomendasi', '', escape(summary.conclusion || 'Lengkapi kesimpulan berdasarkan bukti dan satu rekomendasi.'), '');
    return lines.join('\n');
  }
  const api = { labels, median, groups, filename, report };
  if (typeof module !== 'undefined') module.exports = api;
  else root.evaluationReport = api;
})(globalThis);
