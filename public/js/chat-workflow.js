const bookingForm = document.getElementById('bookingForm');
const dateInput = document.getElementById('bookingDate');
const timeInput = document.getElementById('bookingTime');
const statusBox = document.getElementById('workflowStatus');
const review = document.getElementById('bookingReview');
let pending;
let slotRequest = 0;
dateInput.min = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date());
async function loadSlots() {
  const current = ++slotRequest;
  timeInput.replaceChildren(new Option('Memuat slot...',''));
  try {
    const response = await fetch('/api/slots?tanggal='+encodeURIComponent(dateInput.value));
    const data = await response.json();
    if (current !== slotRequest) return;
    timeInput.replaceChildren(new Option(data.data.length ? 'Pilih jam' : 'Tidak ada slot tersedia',''));
    data.data.forEach(jam => timeInput.add(new Option(jam+' WIB',jam)));
    statusBox.textContent = data.alternatif?.length ? 'Tanggal ini penuh atau tutup. Alternatif: '+data.alternatif.map(item => item.tanggal+' '+item.jam+' WIB').join(', ') : '';

  } catch { statusBox.textContent='Slot belum berhasil dimuat. Pilih tanggal kembali.'; }
}
dateInput.onchange=loadSlots;
bookingForm.onsubmit=event=>{
  event.preventDefault();
  pending=Object.fromEntries(new FormData(bookingForm));
  document.getElementById('bookingSummary').textContent=[pending.nama_pelanggan,pending.layanan,pending.tanggal,pending.jam+' WIB',pending.catatan].filter(Boolean).join(' — ');
  review.hidden=false; bookingForm.hidden=true;
};
document.getElementById('bookingBack').onclick=()=>{ review.hidden=true; bookingForm.hidden=false; };
document.getElementById('bookingConfirm').onclick=async event=>{
  event.target.disabled=true;
  try {
    const response=await fetch('/api/reservasi',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});
    const result=await response.json();
    if (!response.ok) {
      review.hidden = true;
      bookingForm.hidden = false;
      await loadSlots();
      statusBox.textContent = result.message;
      if (result.alternatif?.length) {
        statusBox.textContent += ' Alternatif terdekat: ' + result.alternatif.map(item => item.tanggal+' '+item.jam+' WIB').join(', ');
      }
      return;
    }
    const summary='Reservasi #'+result.data.id+' tersimpan. '+pending.nama_pelanggan+' — '+pending.layanan+' — '+pending.tanggal+' '+pending.jam+' WIB. Status menunggu pemilik.';
    statusBox.textContent=summary;
    if (typeof addBotMessage === 'function') addBotMessage(summary);
    review.hidden=true; bookingForm.hidden=false; bookingForm.reset(); timeInput.replaceChildren(new Option('Pilih tanggal dahulu',''));
  } catch { statusBox.textContent='Koneksi terputus. Periksa kembali slot sebelum mengulangi pemesanan.'; }
  finally { event.target.disabled=false; }
};
document.getElementById('escalationForm').onsubmit=async event=>{
  event.preventDefault(); const button=event.target.querySelector('button'); button.disabled=true;
  try {
    const response=await fetch('/api/eskalasi',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(event.target)))});
    const data=await response.json(); statusBox.textContent=data.message;
    if(response.ok) event.target.reset();
  } catch { statusBox.textContent='Pesan belum berhasil dikirim. Coba kembali.'; }
  finally { button.disabled=false; }
};
