bindForm('jadwal', async (data, form) => {
  data.durasi = Number(data.durasi);
  data.hari = new FormData(form).getAll('hari').map(Number);
  const result = await api('/api/jadwal', 'PUT', data);
  feedback(result.message);
});

bindForm('konten', async data => {
  feedback('Sedang membuat konten...');
  const result = await api('/api/konten', 'POST', data);
  const output = result.data.deskripsi || result.data.ide.map((item, index) =>
    (index + 1) + '. ' + item.judul + '\n' + item.caption
  ).join('\n\n');
  document.getElementById('hasil').value = output;
  feedback('Konten berhasil dibuat. Periksa dan edit sebelum digunakan.');
});

document.getElementById('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(document.getElementById('hasil').value);
    feedback('Hasil disalin.');
  } catch {
    feedback('Pilih teks hasil lalu tekan Ctrl+C untuk menyalin.');
  }
};
