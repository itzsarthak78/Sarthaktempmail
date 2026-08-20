/* Sarthak Temp Mail — homepage generator + light auto-refresh */
(function () {
  'use strict';
  const { MailTm } = window;
  const { STMU } = window;

  function $(id) { return document.getElementById(id); }
  function setAddr(s) {
    const el = $('addrText');
    el.textContent = s;
    el.classList.remove('placeholder');
  }
  function showReady(show) {
    $('genEmpty').hidden = show;
    $('genReady').hidden = !show;
  }

  async function countMessages() {
    const s = MailTm.Session.get();
    if (!s) return 0;
    try {
      const list = await MailTm.getMessages(s);
      $('countMeta').textContent = list.length + (list.length === 1 ? ' message' : ' messages');
      return list.length;
    } catch (_) {
      $('countMeta').textContent = '—';
      return -1;
    }
  }

  async function generate(autoload) {
    const btn = $('generateBtn');
    if (btn) { btn.disabled = true; btn.dataset.label = btn.innerHTML; btn.innerHTML = '<span class="ico" style="width:14px;height:14px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;display:inline-block;animation:s 0.8s linear infinite"></span> Generating…'; }
    try {
      // Try existing session first (autoload flow)
      const existing = MailTm.Session.get();
      if (existing && existing.address && existing.token) {
        setAddr(existing.address);
        showReady(true);
        if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.label || 'Generate'; }
        return existing;
      }
      const { session } = await MailTm.createAccount();
      MailTm.Session.set(session);
      setAddr(session.address);
      showReady(true);
      STMU.toast('Temporary address created.', 'success');
      await countMessages();
      return session;
    } catch (e) {
      STMU.toast('Could not create mailbox: ' + (e.message || 'unknown error'), 'error', 6000);
      showReady(false);
      if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.label || 'Generate Temporary Email'; }
      throw e;
    }
  }

  async function reset() {
    const session = MailTm.Session.get();
    if (!session) { generate(); return; }
    try {
      await MailTm.deleteAccount(session);
    } catch (_) { /* ignore */ }
    MailTm.Session.clear();
    showReady(false);
    STMU.toast('Mailbox reset.', 'success');
    generate();
  }

  function copyAddr() {
    const s = MailTm.Session.get();
    if (!s) { STMU.toast('Generate an address first.', 'warning'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s.address).then(
        () => STMU.toast('Address copied to clipboard.', 'success'),
        () => fallbackCopy(s.address)
      );
    } else fallbackCopy(s.address);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); STMU.toast('Address copied.', 'success'); }
    catch (_) { STMU.toast('Copy failed — please select and copy manually.', 'error'); }
    ta.remove();
  }

  async function refresh() {
    const s = MailTm.Session.get();
    if (!s) { STMU.toast('No active mailbox.', 'warning'); return; }
    STMU.toast('Refreshing inbox…', 'info', 1200);
    const n = await countMessages();
    if (n >= 0) STMU.toast('Inbox is up to date.', 'success', 1800);
  }

  function openInbox() {
    const s = MailTm.Session.get();
    if (!s) { STMU.toast('Generate an address first.', 'warning'); return; }
    location.href = 'inbox.html';
  }

  let tickerHandle = null;
  function startTicker() {
    if (tickerHandle) return;
    tickerHandle = setInterval(() => {
      if (!MailTm.Session.has()) { clearInterval(tickerHandle); tickerHandle = null; return; }
      countMessages().catch(() => { /* silent */ });
    }, 25000);
  }

  document.addEventListener('DOMContentLoaded', () => {
    STMU.renderNavbar('home');
    STMU.renderFooter();
    STMU.initCookieBanner();

    // Decorate data-icons
    document.querySelectorAll('[data-icon]').forEach((el) => STMU.setIcon(el, el.getAttribute('data-icon')));

    $('generateBtn').addEventListener('click', () => generate());
    $('copyBtn').addEventListener('click', copyAddr);
    $('openInbox').addEventListener('click', openInbox);
    $('refreshBtn').addEventListener('click', refresh);
    $('resetBtn').addEventListener('click', reset);

    // Autoload if session exists
    if (MailTm.Session.has()) {
      const s = MailTm.Session.get();
      setAddr(s.address);
      showReady(true);
      countMessages();
      startTicker();
    }
  });
})();