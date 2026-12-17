const ProdukModel = require('../models/produkModel');
const { sendTelegram } = require('../service/telegram.service');

let pollingBerjalan = false;

async function tanganiPesan(pesan) {
  // Hanya pemilik yang boleh memakai command bot.
  if (String(pesan.chat.id) !== String(process.env.TELEGRAM_CHAT_ID)) {
    return;
  }

  const teks = (pesan.text || '').trim();
  const command = teks.split(/\s+/)[0].split('@')[0];

  if (command === '/start') {
    await sendTelegram(
      'Bot SahabatUMKM aktif.\nGunakan /stok untuk melihat stok produk.'
    );
    return;
  }

  if (command === '/stok') {
    const produk = await ProdukModel.getAll();

    const isiStok = produk.length
      ? produk.map((item) => `${item.nama}: ${item.stok}`).join('\n')
      : 'Belum ada produk.';

    await sendTelegram(`STOK PRODUK\n${isiStok}`);
  }
}

async function mulaiPolling() {
  if (pollingBerjalan) return;
  pollingBerjalan = true;

  const token = process.env.TELEGRAM_BOT_TOKEN;
  let offset = 0;

  while (pollingBerjalan) {
    try {
      const url = new URL(`https://api.telegram.org/bot${token}/getUpdates`);
      url.searchParams.set('offset', String(offset));
      url.searchParams.set('timeout', '25');
      url.searchParams.set('allowed_updates', JSON.stringify(['message']));

      const response = await fetch(url);
      const hasil = await response.json();

      if (!hasil.ok) {
        throw new Error(hasil.description || 'Gagal membaca pesan Telegram.');
      }

      for (const update of hasil.result) {
        offset = update.update_id + 1;

        if (update.message) {
          await tanganiPesan(update.message);
        }
      }
    } catch (error) {
      console.error('[TELEGRAM] Polling bermasalah:', error.message);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

module.exports = { mulaiPolling };