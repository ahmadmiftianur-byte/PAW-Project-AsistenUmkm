async function api(url, method = 'GET', body) {
  const payload = ['GET','HEAD'].includes(method) ? undefined : JSON.stringify(body ?? {});
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: payload });
  const data = await response.json();
  if (!response.ok) {
    const detail = Array.isArray(data.errors) && data.errors.length ? data.errors.join(' ') : '';
    throw new Error(detail ? `${data.message} ${detail}` : (data.message || 'Permintaan gagal.'));
  }
  return data;
}
function feedback(message) { document.getElementById('feedback').textContent = message; }
function bindForm(id, action) {
  document.getElementById(id).addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.target.querySelector('button[type=submit], button:not([type])');
    button.disabled = true;
    try { await action(Object.fromEntries(new FormData(event.target)), event.target); }
    catch (error) { feedback(error.message); }
    finally { button.disabled = false; }
  });
}
