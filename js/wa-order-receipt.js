/**
 * Sistem Pembayaran & Struk Digital Gambar (PNG) Exobucha (100% Bahasa Indonesia)
 */
(function () {
  'use strict';

  const C = window.EXO_CORE;
  if (!C) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const receiptEl = $('#liveReceiptPreview');
  const captureEl = $('#exo-receipt-capture');
  if (!receiptEl || !captureEl) return;

  const store = C.safeStorage((() => { try { return window.localStorage; } catch (e) { return null; } })());
  let paymentMethod = 'QRIS / E-Wallet';

  const payBtns = document.querySelectorAll('.exo-pay-btn');
  const cashPanel = $('#payPanelCash');
  const bankPanel = $('#payPanelBank');
  const qrisPanel = $('#payPanelQris');
  const cashInput = $('#cashTendered');
  const changeOut = $('#cashChangeDue');
  const promoSocialEl = $('#promoSocial');
  const deliveryEl = $('#deliveryMethod');
  const downloadBtn = $('#downloadReceiptBtn');
  const sendWaBtn = $('#sendWaReceiptBtn');
  const toastEl = $('#receiptToast');

  function formatRp(n) {
    return 'Rp ' + Math.max(0, Math.round(n)).toLocaleString('id-ID');
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
  }

  function getOrderData() {
    const cart = C.loadCart(store);
    const { qty, total: subtotal } = C.cartTotals(cart);
    const discount = (promoSocialEl && promoSocialEl.checked && qty > 0) ? 1000 : 0;
    const finalTotal = Math.max(0, subtotal - discount);
    const cashVal = cashInput ? Math.max(0, Number(cashInput.value) || 0) : 0;
    const changeDue = paymentMethod === 'Tunai' ? Math.max(0, cashVal - finalTotal) : 0;

    const name = ($('#buyerName') && $('#buyerName').value.trim()) || '-';
    const phone = ($('#buyerPhone') && $('#buyerPhone').value.trim()) || '-';
    const address = ($('#buyerAddress') && $('#buyerAddress').value.trim()) || '-';
    const note = ($('#buyerNote') && $('#buyerNote').value.trim()) || '-';
    const delivery = (deliveryEl && deliveryEl.value) || 'Kurir Gojek';

    return { cart, qty, subtotal, discount, finalTotal, cashVal, changeDue, name, phone, address, note, delivery };
  }

  function buildReceiptText(d) {
    const now = new Date();
    const dateStr = now.toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const orderNo = 'EXO-' + now.toISOString().slice(2, 10).replace(/-/g, '') + '-001';

    const itemsText = d.cart.length
      ? d.cart.map((x) => {
          const pack = C.packLabel ? C.packLabel(x.pack) : x.pack;
          return `• ${x.name} (${pack} ${x.size}) x${x.qty} = ${formatRp(x.price * x.qty)}`;
        }).join('\n')
      : '(Keranjang masih kosong)';

    const lines = [
      '==================================',
      '           EXOBUCHA BAR           ',
      '   Kombucha Kulit Kopi • Sukoharjo',
      '==================================',
      `No. Struk   : ${orderNo}`,
      `Tanggal     : ${dateStr}`,
      `Pemesan     : ${d.name}`,
      `WhatsApp    : ${d.phone}`,
      `Pengiriman  : ${d.delivery}`,
      d.address !== '-' ? `Alamat      : ${d.address}` : null,
      '----------------------------------',
      'RINCIAN PESANAN:',
      itemsText,
      '----------------------------------',
      `Subtotal    : ${formatRp(d.subtotal)}`,
      d.discount > 0 ? `Promo Sosmed: -${formatRp(d.discount)}` : null,
      `TOTAL TAGIHAN: ${formatRp(d.finalTotal)}`,
      `Pembayaran  : ${paymentMethod}`,
      paymentMethod === 'Tunai' ? `Uang Tunai  : ${formatRp(d.cashVal)}` : null,
      paymentMethod === 'Tunai' ? `Kembalian   : ${formatRp(d.changeDue)}` : null,
      d.note !== '-' ? `Catatan     : ${d.note}` : null,
      'STATUS      : MENUNGGU KONFIRMASI',
      '==================================',
      'Terima kasih telah memesan Exobucha!'
    ];
    return lines.filter(Boolean).join('\n');
  }

  function updateUI() {
    const d = getOrderData();
    if (changeOut) changeOut.textContent = formatRp(d.changeDue);
    receiptEl.textContent = buildReceiptText(d);
  }

  // Fallback HTML5 <canvas> renderer if html2canvas is unavailable/offline
  function renderFallbackCanvas(text) {
    const lines = text.split('\n');
    const pad = 28;
    const lineH = 24;
    const width = 560;
    const height = pad * 2 + lines.length * lineH + 16;
    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);

    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#1A4D2E';
    ctx.fillRect(0, 0, width, 10);

    ctx.fillStyle = '#1F2933';
    ctx.font = '15px monospace';
    lines.forEach((line, idx) => {
      ctx.fillText(line, pad, pad + 18 + idx * lineH);
    });

    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
  }

  async function generateReceiptPngBlob() {
    if (typeof window.html2canvas === 'function') {
      try {
        const canvas = await window.html2canvas(captureEl, {
          scale: 2,
          backgroundColor: '#FAF8F5',
          useCORS: true
        });
        return await new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
      } catch (e) {
        // Fallback to native canvas
      }
    }
    return renderFallbackCanvas(receiptEl.textContent);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  payBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      payBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      paymentMethod = btn.dataset.pay || 'QRIS / E-Wallet';
      if (cashPanel) cashPanel.hidden = paymentMethod !== 'Tunai';
      if (bankPanel) bankPanel.hidden = paymentMethod !== 'Transfer Bank';
      if (qrisPanel) qrisPanel.hidden = paymentMethod !== 'QRIS / E-Wallet';
      updateUI();
    });
  });

  ['#buyerName', '#buyerPhone', '#buyerAddress', '#buyerNote', '#cashTendered'].forEach((sel) => {
    const el = $(sel);
    if (el) el.addEventListener('input', updateUI);
  });
  if (promoSocialEl) promoSocialEl.addEventListener('change', updateUI);
  if (deliveryEl) deliveryEl.addEventListener('change', updateUI);

  document.addEventListener('exo:cart-changed', updateUI);
  window.addEventListener('storage', (e) => {
    if (e.key === C.CART_KEY) updateUI();
  });

  if (downloadBtn) {
    downloadBtn.addEventListener('click', async () => {
      const blob = await generateReceiptPngBlob();
      if (blob) {
        downloadBlob(blob, 'Struk-Exobucha.png');
        showToast('Gambar struk (Struk-Exobucha.png) berhasil diunduh.');
      }
    });
  }

  if (sendWaBtn) {
    sendWaBtn.addEventListener('click', async () => {
      const d = getOrderData();
      if (!d.cart.length) {
        alert('Keranjang masih kosong. Pilih produk di halaman Menu.');
        return;
      }
      const normalizedPhone = C.normalizePhone(d.phone);
      if (d.name === '-' || !normalizedPhone) {
        alert('Isi Nama Pemesan dan Nomor WhatsApp yang valid terlebih dahulu.');
        return;
      }

      sendWaBtn.disabled = true;
      const origText = sendWaBtn.textContent;
      sendWaBtn.textContent = 'Memproses Pesanan…';

      // Preserve EXO_API Google Sheets order submission first
      const API = window.EXO_API;
      if (C.apiUrl() && API && typeof API.createOrder === 'function') {
        try {
          const ref = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
          await API.createOrder(C.buildOrderPayload(d.cart, {
            name: d.name,
            phone: normalizedPhone,
            address: d.address === '-' ? '' : d.address,
            note: d.note === '-' ? '' : d.note
          }, ref));
        } catch (e) { /* lanjutkan ke pengiriman gambar struk */ }
      }

      const blob = await generateReceiptPngBlob();
      sendWaBtn.disabled = false;
      sendWaBtn.textContent = origText;

      if (!blob) return;

      const file = new File([blob], 'Struk-Exobucha.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'Struk Pesanan Exobucha'
          });
          return;
        } catch (e) { /* jika dibatalkan atau gagal, lanjut ke fallback desktop */ }
      }

      // Desktop fallback: unduh gambar & buka WhatsApp tanpa teks struk panjang
      downloadBlob(blob, 'Struk-Exobucha.png');
      const waNum = (window.EXO_CONFIG && window.EXO_CONFIG.WHATSAPP) ? window.EXO_CONFIG.WHATSAPP : '6282136148263';
      window.open(`https://wa.me/${waNum}`, '_blank', 'noopener');
      showToast('Struk-Exobucha.png sudah diunduh. Silakan lampirkan/tempel gambar struk di chat WhatsApp yang terbuka.');
    });
  }

  updateUI();
})();
