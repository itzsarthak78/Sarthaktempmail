/* Sarthak Temp Mail — contact form.
 * No backend available (static hosting) — so we validate inputs client-side,
 * build a mailto: link to support.247.noreply@gmail.com with the pre-filled body,
 * and confirm success without faking a real POST.
 */
(function () {
  'use strict';
  const SUPPORT = 'support.247.noreply@gmail.com';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function $(id) { return document.getElementById(id); }

  function setError(fieldId, show) {
    const el = $('err-' + fieldId);
    if (!el) return;
    el.classList.toggle('show', !!show);
    const input = $('c' + fieldId.charAt(0).toUpperCase() + fieldId.slice(1));
    if (input) input.classList.toggle('is-invalid', !!show);
  }

  function validate(data) {
    let ok = true;
    if (!data.name || data.name.trim().length < 2) { setError('name', true); ok = false; } else setError('name', false);
    if (!data.email || !EMAIL_RE.test(data.email.trim())) { setError('email', true); ok = false; } else setError('email', false);
    if (!data.message || data.message.trim().length < 10) { setError('message', true); ok = false; } else setError('message', false);
    return ok;
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.STMUI.renderNavbar('contact');
    window.STMUI.renderFooter();
    window.STMUI.initCookieBanner();
    document.querySelectorAll('[data-icon]').forEach((el) => window.STMUI.setIcon(el, el.getAttribute('data-icon')));

    const form = $('contactForm');
    const submitBtn = $('submitBtn');
    const successBox = $('formSuccess');
    const errorBox = $('formError');
    const mailLink = $('openMailBtn');

    ['cName', 'cEmail', 'cMessage'].forEach((id) => {
      const el = $(id);
      el.addEventListener('input', () => setError(id.slice(1), false));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      successBox.hidden = true;
      errorBox.hidden = true;
      const data = {
        name: $('cName').value.trim(),
        email: $('cEmail').value.trim(),
        message: $('cMessage').value.trim(),
      };
      if (!validate(data)) return;

      const subject = encodeURIComponent('Sarthak Temp Mail — ' + data.name);
      const body = encodeURIComponent(
        'From: ' + data.name + ' <' + data.email + '>\n\n' + data.message + '\n\n— Sent from sarthak-temp-mail contact form'
      );
      const mailto = 'mailto:' + SUPPORT + '?subject=' + subject + '&body=' + body;
      mailLink.setAttribute('href', mailto);

      submitBtn.disabled = true;
      const oldLabel = submitBtn.innerHTML;
      submitBtn.innerHTML = '<span style="width:14px;height:14px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;display:inline-block;animation:s 0.8s linear infinite"></span> Preparing email…';

      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = oldLabel;
        successBox.hidden = false;
        window.STMUI.toast('Message ready to send.', 'success');
      }, 600);
    });
  });
})();