const password = document.getElementById('password');
document.getElementById('reveal').onclick = function () {
  const show = password.type === 'password';
  password.type = show ? 'text' : 'password';
  this.textContent = show ? 'Sembunyikan' : 'Lihat';
  this.setAttribute('aria-pressed', String(show));
};
bindForm('login', async (data, form) => {
  if (!data.username.trim()) throw new Error('Isi username pemilik.');
  const submit = form.querySelector('[type=submit]');
  feedback('');
  submit.textContent = 'Memeriksa akun…';
  try {
    await api('/api/login', 'POST', { username: data.username.trim(), password: data.password });
    location.replace('/pemilik');
  } catch (error) {
    password.value = '';
    password.focus();
    throw error instanceof TypeError ? new Error('Server tidak terhubung. Silakan coba lagi.') : error;
  } finally {
    submit.textContent = 'Masuk';
  }
});
