const form = document.getElementById('produkForm');
document.getElementById('reset').onclick = () => form.reset();
async function loadProducts() {
  const result = await api('/api/produk');
  const list = document.getElementById('produkList');
  list.replaceChildren();
  result.data.forEach(item => {
    const card = document.createElement('article');
    card.className = 'settings-card';
    const name = document.createElement('h3');
    name.textContent = item.nama;
    const price = document.createElement('p');
    price.textContent = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(item.harga);
    const edit = document.createElement('button');
    edit.textContent = 'Ubah';
    edit.onclick = () => {
      for (const key of ['id','nama','kategori','harga','stok','deskripsi']) form.elements[key].value = item[key] ?? '';
      form.scrollIntoView({ behavior: 'smooth' });
    };
    const remove = document.createElement('button');
    remove.textContent = 'Hapus';
    remove.onclick = async () => {
      if (!confirm('Hapus produk '+item.nama+'?')) return;
      remove.disabled = true;
      try { await api('/api/produk/' + encodeURIComponent(item.id), 'DELETE'); await loadProducts(); feedback('Produk dihapus.'); }
      catch (error) { feedback(error.message); remove.disabled = false; }
    };
    card.append(name, price, edit, remove);
    list.append(card);
  });
}
bindForm('produkForm', async data => {
  const id = data.id;
  delete data.id;
  await api('/api/produk' + (id ? '/' + encodeURIComponent(id) : ''), id ? 'PUT' : 'POST', data);
  form.reset();
  await loadProducts();
  feedback('Produk disimpan.');
});
loadProducts().catch(error => feedback(error.message));
