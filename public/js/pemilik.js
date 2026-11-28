document.getElementById('logout').onclick = async () => {
  try {
    await api('/api/logout', 'POST', {});
    location.href = '/login';
  } catch (error) {
    feedback(error.message);
  }
};

bindForm('password', async (data, form) => {
  const result = await api('/api/password', 'PUT', data);
  form.reset();
  feedback(result.message);
});

document.querySelectorAll('[data-done]').forEach(button => {
  button.onclick = async () => {
    try {
      await api('/api/eskalasi/' + button.dataset.done, 'PATCH', {});
      location.reload();
    } catch (error) {
      feedback(error.message);
    }
  };
});

let previous = document.querySelectorAll('[data-done]').length;
setInterval(async () => {
  try {
    const result = await api('/api/notifikasi');
    const count = result.data.baru;
    const notification = document.getElementById('notification');
    notification.textContent = count + ' pesan belum ditangani.';
    if (count > previous) {
      document.title = '(' + count + ') Pesan baru — SahabatUMKM';
      notification.textContent += ' Muat ulang untuk melihat pesan baru.';
    }
    previous = count;
  } catch {
    document.getElementById('notification').textContent = 'Pemeriksaan pesan tertunda. Periksa koneksi atau login kembali.';
  }
}, 30000);
