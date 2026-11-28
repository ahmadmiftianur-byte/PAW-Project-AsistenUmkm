const formatRupiah = require('../utils/formatRupiah');

function normalize(text) {
  return text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function findProduct(message, products, history = []) {
  const text = normalize(message);
  const current = products.find(product => text.includes(normalize(product.nama)));
  if (current) return current;
  const matches = products.filter(product => normalize(product.nama).split(' ').filter(word => word.length > 3).some(word => text.includes(word)));
  if (matches.length === 1) return matches[0];
  if (/\b(itu|tadi|nya|tersebut)\b/.test(text) || /harganya|stoknya/.test(text)) {
    for (const item of [...history].reverse().filter(item => item.role === 'user')) {
      const previous = products.find(product => normalize(item.text).includes(normalize(product.nama)));
      if (previous) return previous;
    }
  }
  return null;
}

function contentDraft(message, usaha, products, history) {
  const product = findProduct(message, products, history);
  if (!product) return 'Pilih nama produk dari katalog agar saya bisa membuat draf yang sesuai. Produk tersedia: ' + (products.map(item => item.nama).join(', ') || 'belum ada data produk.');
  const price = formatRupiah(product.harga);
  if (/ide|caption|konten|promosi/i.test(message)) {
    return `Draf berbasis template untuk ${product.nama}. Silakan edit sebelum dipublikasikan.\n\n` +
      `1. Kenalkan produk\nVisual: foto ${product.nama} beserta nama dan harga.\nCaption: "Kenalan dengan ${product.nama} dari ${usaha.nama}. Harga ${price}. Tanyakan detailnya melalui chat kami."\n\n` +
      `2. Cerita di balik produk\nVisual: pemilik menceritakan produk sesuai fakta usaha.\nCaption: "Ada cerita di balik ${product.nama}. Apa yang ingin kamu tahu? Tulis pertanyaanmu di komentar."\n\n` +
      `3. Tanya pilihan pelanggan\nVisual: foto produk dengan pertanyaan singkat.\nCaption: "Kapan kamu ingin mencoba ${product.nama}? Hubungi ${usaha.nama} untuk menanyakan ketersediaan dan pemesanan. Harga ${price}."`;
  }
  return `Draf berbasis template yang dapat Anda edit.\n\n${product.nama} merupakan salah satu produk dalam katalog ${usaha.nama}, pada kategori ${product.kategori}. Harga yang tercatat saat ini adalah ${price}. ${product.deskripsi || ''} Untuk mengetahui informasi lebih lanjut, Anda dapat bertanya melalui layanan chat usaha kami. Periksa kembali ketersediaan sebelum memesan dan sampaikan kebutuhan Anda kepada pemilik. Informasi ini disusun menggunakan data katalog yang tersedia agar Anda dapat mengenal produk sebelum menentukan pilihan.`;
}

function answer(message, usaha, products, history = []) {
  const text = normalize(message).replace(/\b(menu|alamat|lokasi|jam|harga|stok)nya\b/g, '$1');
  if (/^(halo|hai|hi|hello|assalamualaikum|assalamu alaikum|selamat pagi|selamat siang|selamat sore|selamat malam)$/.test(text)) {
    return `Halo! Selamat datang di ${usaha.nama}. Mau tanya menu, harga, jam buka, lokasi, atau reservasi?`;
  }
  if (/^(terima kasih|makasih|thanks|oke|ok|baik|sip)$/.test(text)) return `Sama-sama! Silakan tanyakan informasi lain tentang ${usaha.nama}.`;
  // Requests involving interpretation or promotion continue to Gemini.
  if (/\b(ide|konten|caption|buatkan|bandingkan|rekomendasi|rekomendasikan|deskripsi|mengapa|kenapa)\b/.test(text)) return null;
  const parts = [];
  if (/\b(lokasi|alamat|dimana|di mana|letak)\b/.test(text)) parts.push(`Lokasi ${usaha.nama}: ${usaha.lokasi || 'belum diisi. Silakan hubungi pemilik.'}`);
  if (/\b(jam|buka|tutup|operasional)\b/.test(text)) parts.push(`Jam operasional: ${usaha.jam_buka || 'belum diisi. Silakan hubungi pemilik.'}`);
  const product = findProduct(message, products, history);
  if (/\b(menu|produk|harga|stok|tersedia|jual|harganya|stoknya)\b/.test(text)) {
    if (product) {
      parts.push(`${product.nama}\nHarga: ${formatRupiah(product.harga)}\nStok tercatat: ${product.stok}\n${product.deskripsi || ''}`.trim());
    } else if (/\b(menu|daftar|semua|saja|produk)\b/.test(text) && !/\b(harga|stok)\b/.test(text)) {
      parts.push(products.length ? 'Menu yang tercatat:\n' + products.map(item => `• ${item.nama} — ${formatRupiah(item.harga)}`).join('\n') : 'Belum ada produk dalam katalog. Silakan hubungi pemilik.');
    } else if (!parts.length) return null;
  }
  if (/\b(reservasi|booking)\b/.test(text)) parts.push('Buka formulir Reservasi di chat ini, pilih tanggal dan slot tersedia, lalu periksa ringkasan dan konfirmasi. Pemesanan tercatat setelah muncul nomor reservasi.');
  return parts.length ? parts.join('\n\n') : null;
}

function fallback(message, usaha, products, history = []) {
  if (/deskripsi|ide.*konten|caption|promosi/i.test(message)) {
    let prompt = message;
    if (!findProduct(message, products, history) && products.length && /produk kami|produk kita|usaha ini/i.test(message)) prompt += ' ' + products[0].nama;
    return contentDraft(prompt, usaha, products, history);
  }
  return `Layanan AI sedang terganggu. Saya tetap bisa menjawab menu, harga produk, lokasi, jam buka, dan membantu membuka reservasi dari data ${usaha.nama}. Untuk pertanyaan Anda, silakan sebutkan produk atau detail yang ingin diketahui. Gunakan Hubungi Pemilik jika membutuhkan bantuan langsung.`;
}

module.exports = { answer, fallback };
