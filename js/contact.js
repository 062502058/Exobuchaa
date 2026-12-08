/** Halaman Kontak: formulir Kritik dan Saran yang menyiapkan pesan WhatsApp ke admin. */
(function () {
  'use strict';
  const C = window.EXO_CORE;
  const form = document.querySelector('#feedbackForm');
  if (!C || !form) return;

  const MIN_PESAN = 10;
  const submit = form.querySelector('button[type="submit"]');
  const mk = (cls, role) => {
    const el = document.createElement('p');
    el.className = cls;
    el.setAttribute('role', role);
    el.hidden = true;
    submit.parentNode.insertBefore(el, submit);
    return el;
  };
  const err = mk('form-error', 'alert');
  const ok = mk('form-ok', 'status');
  const field = (id) => form.querySelector('#' + id);
  const val = (id) => (field(id)?.value || '').trim();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ok.hidden = true;
    const data = { nama: val('nama'), jenis: val('jenis'), kontak: val('kontakBalas'), pesan: val('pesan') };
    const fail = (text, id) => { err.textContent = text; err.hidden = false; const el = field(id); if (el) el.focus(); };
    if (!data.nama) return fail('Isi nama kamu terlebih dahulu.', 'nama');
    if (data.pesan.length < MIN_PESAN) return fail(`Tulis kritik atau sarannya dulu, minimal ${MIN_PESAN} karakter.`, 'pesan');
    err.hidden = true;
    window.open(C.waLink(C.buildFeedbackMessage(data)), '_blank', 'noopener');
    ok.textContent = 'Pesanmu sudah disiapkan di WhatsApp. Tekan tombol kirim di sana agar sampai ke admin. Terima kasih!';
    ok.hidden = false;
  });
})();
