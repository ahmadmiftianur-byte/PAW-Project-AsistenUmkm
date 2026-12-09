document.querySelectorAll('[data-fill-target]').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.fillTarget);
    if (target) target.value = btn.dataset.fillValue || '';
  });
});

const bypassToggle = document.getElementById('bypassHtmlValidation');
const validasiForm = document.getElementById('validasiDemoForm');
if (bypassToggle && validasiForm) {
  bypassToggle.addEventListener('change', () => {
    validasiForm.noValidate = bypassToggle.checked;
  });
}
