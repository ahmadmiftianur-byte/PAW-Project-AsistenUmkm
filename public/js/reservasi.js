function showAlert(containerId, type, text) {
  const container = document.getElementById(containerId);
  container.replaceChildren();
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert--${type}`;
  alertDiv.textContent = `${type === 'success' ? '✅' : '❌'} ${text}`;
  container.appendChild(alertDiv);
}

function bukaModal() {
  document.getElementById('modalReservasi').style.display = 'flex';
  document.getElementById('r-tanggal').min = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

function tutupModal() {
  document.getElementById('modalReservasi').style.display = 'none';
  document.getElementById('formReservasi').reset();
  document.getElementById('modalAlert').replaceChildren();
}

document.getElementById('btnTambahReservasi').addEventListener('click', bukaModal);
document.getElementById('btnCloseModal').addEventListener('click', tutupModal);
document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) tutupModal();
});
document.getElementById('modalBox').addEventListener('click', e => e.stopPropagation());

document.getElementById('formReservasi').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('btnSubmitReservasi');
  btn.disabled = true;
  btn.textContent = '⏳ Menyimpan…';
  document.getElementById('modalAlert').replaceChildren();

  const body = {
    nama_pelanggan: document.getElementById('r-nama').value,
    layanan: document.getElementById('r-layanan').value,
    tanggal: document.getElementById('r-tanggal').value,
    jam: document.getElementById('r-jam').value,
    catatan: document.getElementById('r-catatan').value,
  };

  try {
    const res = await fetch('/api/reservasi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data.success) {
      document.getElementById('modalReservasi').style.display = 'none';
      showAlert('alertContainer', 'success', 'Reservasi berhasil ditambahkan. Muat ulang halaman untuk melihat daftar terbaru.');
      setTimeout(() => location.reload(), 1800);
    } else {
      showAlert('modalAlert', 'error', data.message || 'Gagal menyimpan reservasi.');
    }
  } catch {
    showAlert('modalAlert', 'error', 'Gagal terhubung ke server.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Reservasi';
  }
});

async function ubahStatus(id, status) {
  try {
    const res = await fetch(`/api/reservasi/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (data.success) {
      const badge = document.getElementById(`status-${id}`);
      if (badge) {
        const icon = status === 'terkonfirmasi' ? '✅' : status === 'dibatalkan' ? '❌' : '⏳';
        const cls = status === 'terkonfirmasi' ? 'success' : status === 'dibatalkan' ? 'error' : 'warning';
        badge.className = `badge badge--${cls}`;
        badge.textContent = `${icon} ${status.charAt(0).toUpperCase() + status.slice(1)}`;
        setTimeout(() => location.reload(), 600);
      }
    } else {
      alert('Gagal: ' + data.message);
    }
  } catch {
    alert('Gagal terhubung ke server.');
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('.btn-ubah-status');
  if (button) ubahStatus(button.dataset.id, button.dataset.status);
});

document.getElementById('filterDate').addEventListener('change', function () {
  const val = this.value;
  const rows = document.querySelectorAll('#reservasiBody tr');
  let count = 0;
  rows.forEach(r => {
    const tgl = r.dataset.tanggal ? r.dataset.tanggal.slice(0, 10) : '';
    const show = !val || tgl === val;
    r.style.display = show ? '' : 'none';
    if (show) count++;
  });
  document.getElementById('totalCount').textContent = count;
});

document.getElementById('btnResetFilter').addEventListener('click', () => {
  document.getElementById('filterDate').value = '';
  document.querySelectorAll('#reservasiBody tr').forEach(r => { r.style.display = ''; });
  document.getElementById('totalCount').textContent = document.querySelectorAll('#reservasiBody tr').length;
});
