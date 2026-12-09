const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const chatForm = document.getElementById('chatForm');
const usahaName = document.getElementById('sUsahaName').textContent;

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function formatBotText(text) {
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;padding:.1em .3em;border-radius:4px;font-size:.85em;">$1</code>')
    .replace(/\n/g, '<br>');
}

function getTime() {
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function scrollBottom() {
  chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' });
}

function addBotMessage(text, isError = false, label = 'SahabatUMKM') {
  const div = document.createElement('div');
  div.className = 'message message--bot' + (isError ? ' message--error' : '');
  div.innerHTML = `
    <div class="message__avatar">🤖</div>
    <div class="message__content">
      <div class="message__bubble">${isError ? escapeHtml(text) : formatBotText(text)}</div>
      <div class="message__time"></div>
    </div>`;
  div.querySelector('.message__time').textContent = label + ' | ' + getTime();
  chatMessages.appendChild(div);
  scrollBottom();
  return div;
}

function addUserMessage(text) {
  const div = document.createElement('div');
  div.className = 'message message--user';
  const content = document.createElement('div');
  content.className = 'message__content';
  const bubble = document.createElement('div');
  bubble.className = 'message__bubble';
  bubble.textContent = text;
  const time = document.createElement('div');
  time.className = 'message__time';
  time.textContent = getTime();
  content.append(bubble, time);
  div.append(content);
  chatMessages.appendChild(div);
  scrollBottom();
}

function showTyping() {
  const div = document.createElement('div');
  div.className = 'message message--bot';
  div.id = 'typingIndicator';
  div.innerHTML = `
    <div class="message__avatar">🤖</div>
    <div class="message__content">
      <div class="message__bubble typing-indicator"><span></span><span></span><span></span></div>
    </div>`;
  chatMessages.appendChild(div);
  scrollBottom();
}

function removeTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

function addRetry(bubble, text) {
  const button = document.createElement('button');
  button.className = 'reset-chat';
  button.textContent = 'Coba lagi';
  button.onclick = () => sendMessage(text);
  bubble.querySelector('.message__content').appendChild(button);
}

async function sendMessage(text) {
  const trimmed = text.trim();
  if (!trimmed || sendBtn.disabled) return;

  if (/reservasi|pesan.*slot/i.test(trimmed)) document.getElementById('bookingPanel').open = true;
  chatInput.value = '';
  chatInput.style.height = 'auto';
  sendBtn.disabled = true;
  document.getElementById('resetChat').disabled = true;
  const status = document.getElementById('chatStatus');
  status.textContent = 'Menyiapkan jawaban...';

  addUserMessage(trimmed);
  showTyping();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: trimmed }),
    });

    const data = await res.json();
    removeTyping();

    if (res.ok && data.success && data.data?.reply) {
      const label = data.data.source === 'gemini' ? 'Gemini AI' : 'Data usaha';
      status.textContent = 'Balasan terakhir dari ' + label;
      addBotMessage(data.data.reply, false, label);
    } else if (data.code === 'GUARDRAIL') {
      status.textContent = 'Pesan dibatasi oleh aplikasi';
      addBotMessage(data.message, false, 'Aturan aplikasi');
    } else {
      status.textContent = data.help ? 'Mode terbatas' : 'Permintaan gagal';
      const bubble = addBotMessage(data.message || 'Pesan gagal diproses.', true, 'Permintaan gagal');
      if (data.help) addBotMessage(data.help, false, 'Bantuan lokal tanpa Gemini');
      if (res.status >= 500 || res.status === 429) addRetry(bubble, trimmed);
    }
  } catch {
    removeTyping();
    status.textContent = 'Koneksi terganggu';
    addRetry(addBotMessage('Tidak dapat menerima jawaban. Periksa koneksi dan coba lagi.', true, 'Koneksi'), trimmed);
  } finally {
    document.getElementById('resetChat').disabled = false;
    sendBtn.disabled = false;
    chatInput.focus();
  }
}

chatForm.addEventListener('submit', e => { e.preventDefault(); sendMessage(chatInput.value); });

chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(chatInput.value); }
});

chatInput.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
});

document.querySelectorAll('.quick-chip').forEach(chip => {
  chip.addEventListener('click', () => sendMessage(chip.dataset.msg));
});

async function loadSidebarInfo() {
  try {
    const res = await fetch('/api/usaha');
    const data = await res.json();
    if (data.success && data.data) {
      const u = data.data;
      document.getElementById('sUsahaName').textContent = u.nama || '-';
      document.getElementById('sUsahaJam').textContent = u.jam_buka || 'Tidak tersedia';
      document.getElementById('sUsahaLokasi').textContent = u.lokasi || 'Tidak tersedia';
    }
  } catch { /* sidebar info tidak kritis */ }
}

function welcome() {
  addBotMessage('Halo! Selamat datang di **' + usahaName + '**. Tanyakan menu, harga, jam buka, atau pilih Reservasi untuk memesan tempat.');
}

document.getElementById('resetChat').onclick = async function () {
  try {
    const response = await fetch('/api/chat/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    if (!response.ok) throw new Error();
    chatMessages.replaceChildren();
    document.getElementById('chatStatus').textContent = 'Percakapan baru';
    welcome();
  } catch { addBotMessage('Belum bisa memulai percakapan baru.', true); }
};

function openBooking() {
  if (location.hash === '#bookingPanel') {
    const panel = document.getElementById('bookingPanel');
    panel.open = true;
    panel.scrollIntoView({ block: 'center' });
  }
}

window.addEventListener('hashchange', openBooking);
openBooking();
welcome();
loadSidebarInfo();
chatInput.focus();
