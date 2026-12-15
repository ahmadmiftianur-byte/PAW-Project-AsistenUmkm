document.querySelectorAll('[data-fill-target]').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.fillTarget);
    if (target) target.value = btn.dataset.fillValue || '';
  });
});

const bypassToggle = document.getElementById('bypassHtmlValidation');
const validasiForm = document.getElementById('validasiDemoForm');
if (bypassToggle && validasiForm) {
  bypassToggle.addEventListener('change', () => {
    validasiForm.noValidate = bypassToggle.checked;
  });
}

const testButton = document.getElementById('testInvalidApi');
if (testButton) testButton.onclick = async () => {
  testButton.disabled = true;
  const status = document.getElementById('apiTestStatus');
  const results = document.getElementById('apiTestResults');
  results.replaceChildren();
  const valid = {nama:'Produk Uji Week12',kategori:'Minuman',harga:18000,stok:10,deskripsi:'Pengujian validasi'};
  const missing = {...valid}; delete missing.nama;
  const cases = [
    ['Angka terlalu besar',{...valid,harga:99999999999999,stok:999999999999}],
    ['Satu field tidak dikirim',missing],
    ['Tipe data array dan objek',{...valid,harga:[18000],stok:{value:2}}],
    ['Input kosong',{}]
  ];
  try {
    const before = await fetch('/api/produk').then(r=>r.json());
    if (!before.success) throw new Error('Katalog tidak dapat diperiksa.');
    for (const [label,payload] of cases) {
      const response = await fetch('/api/produk',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      const body = await response.json();
      const article = document.createElement('article');
      article.className = 'demo-box';
      const title = document.createElement('h3');
      title.textContent = label + ' · HTTP ' + response.status;
      const detail = document.createElement('pre');
      detail.className = 'demo-code';
      detail.textContent = JSON.stringify({input:payload,respons:body},null,2);
      article.append(title,detail);
      results.append(article);
      if (response.status !== 400) throw new Error('Hasil tidak sesuai. Hentikan dan periksa endpoint.');
    }
    const after = await fetch('/api/produk').then(r=>r.json());
    if (!after.success) throw new Error('Katalog setelah pengujian tidak dapat diperiksa.');
    status.textContent = '4/4 permintaan ditolak. Produk sebelum ' + before.data.length +
      ', sesudah ' + after.data.length + '. ' + (before.data.length === after.data.length ? 'Jumlah katalog tetap.' : 'Jumlah katalog berubah, perlu diperiksa.');
  } catch (error) { status.textContent = error.message || 'Pengujian terhenti.'; }
  finally { testButton.disabled = false; }
};
