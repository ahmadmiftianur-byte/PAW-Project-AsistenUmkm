const namaUsahaInput = document.getElementById('inp-nama');
const previewText = document.getElementById('previewText');
const previews = {
  ramah: nama => `Halo! Selamat datang di ${nama || 'usaha kami'}. Ada yang bisa saya bantu hari ini? 😊`,
  santai: () => 'Hei, halo! 👋 Mau tanya-tanya apa nih? Yuk, langsung aja!',
  formal: () => 'Selamat datang. Dengan senang hati kami siap melayani Anda. Silakan sampaikan pertanyaan Anda.',
};

function updatePreview() {
  const style = document.querySelector('input[name="gaya_bahasa"]:checked')?.value || 'ramah';
  previewText.textContent = (previews[style] || previews.ramah)(namaUsahaInput.value);
}

function showSettingsAlert(type, message) {
  const box = document.getElementById('alertContainer');
  box.replaceChildren();
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert--${type}`;
  alertDiv.textContent = `${type === 'success' ? '✅' : '❌'} ${message}`;
  box.appendChild(alertDiv);
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  setTimeout(() => box.replaceChildren(), 4000);
}

document.querySelectorAll('input[name="gaya_bahasa"]').forEach(r => r.addEventListener('change', updatePreview));
namaUsahaInput.addEventListener('input', updatePreview);

document.getElementById('usahaForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('saveBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Menyimpan…';

  const payload = {
    nama: document.getElementById('inp-nama').value,
    deskripsi: document.getElementById('inp-desc').value,
    jam_buka: document.getElementById('inp-jam').value,
    lokasi: document.getElementById('inp-lokasi').value,
    gaya_bahasa: document.querySelector('input[name="gaya_bahasa"]:checked')?.value || 'ramah',
  };

  try {
    const res = await fetch('/api/usaha', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    showSettingsAlert(data.success ? 'success' : 'error', data.message || 'Gagal menyimpan pengaturan.');
  } catch {
    showSettingsAlert('error', 'Gagal menyimpan. Periksa koneksi Anda.');
  } finally {
    btn.disabled = false;
    btn.textContent = '💾 Simpan Pengaturan';
  }
});
