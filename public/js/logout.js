document.getElementById('navLogout').onclick = async function () {
  this.disabled = true;
  try {
    const response = await fetch('/api/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    if (!response.ok && response.status !== 401) throw new Error();
    sessionStorage.removeItem('week13-evaluation');
    sessionStorage.removeItem('week13-evaluation-summary');
    location.replace('/');
  } catch {
    this.disabled = false;
    alert('Belum berhasil keluar. Periksa koneksi dan coba lagi.');
  }
};
