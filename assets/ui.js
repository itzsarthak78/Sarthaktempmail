/* Sarthak Temp Mail — shared UI (navbar, footer, toasts, cookie banner) */
(function (global) {
  'use strict';

  // --- Icons (inline SVG, no external network) ---
  const ICO = {
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>',
    inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5l-8-3z"/><path d="m9 12 2 2 4-4"/></svg>',
    paperclip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.5 12.6 21a5 5 0 0 1-7-7L15 4.6a3.5 3.5 0 0 1 4.9 4.9L10.4 19a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>',
    imageIco: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20"/><path d="M12 2a15 15 0 0 0 0 20"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  };

  function setIcon(el, which, size) {
    if (!el) return;
    el.innerHTML = ICO[which] || '';
    if (size) {
      el.style.width = size + 'px';
      el.style.height = size + 'px';
    }
  }

  // --- Site chrome ---
  function renderNavbar(active) {
    const items = [
      { href: 'index.html', label: 'Home', key: 'home' },
      { href: 'inbox.html', label: 'Inbox', key: 'inbox' },
      { href: 'contact.html', label: 'Contact', key: 'contact' },
      { href: 'privacy.html', label: 'Privacy Policy', key: 'privacy' },
      { href: 'terms.html', label: 'Terms', key: 'terms' },
    ];
    const navHTML = `
      <nav class="navbar" aria-label="Primary">
        <div class="container">
          <a class="brand" href="index.html" aria-label="Sarthak Temp Mail home">
            <span class="brand-logo" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="m2 7 10 6 10-6"/></svg>
            </span>
            Sarthak Temp Mail
          </a>
          <button class="nav-toggle" id="navToggle" aria-label="Toggle navigation" aria-expanded="false">
            <span data-icon="menu"></span>
          </button>
          <div class="nav-links" id="navLinks" role="menu">
            ${items.map(it => `<a href="${it.href}" class="${active === it.key ? 'active' : ''}" role="menuitem">${it.label}</a>`).join('')}
          </div>
        </div>
      </nav>
    `;
    const slot = document.getElementById('nav-slot');
    if (slot) slot.outerHTML = navHTML;
    const toggle = document.getElementById('navToggle');
    const links = document.getElementById('navLinks');
    if (toggle && links) {
      setIcon(toggle.querySelector('[data-icon="menu"]'), 'menu', 18);
      toggle.addEventListener('click', () => {
        const open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
  }

  function renderFooter() {
    const html = `
      <footer>
        <div class="container">
          <div class="footer-grid">
            <a class="brand" href="index.html">
              <span class="brand-logo" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="m2 7 10 6 10-6"/></svg>
              </span>
              Sarthak Temp Mail
            </a>
            <nav class="footer-links" aria-label="Footer">
              <a href="contact.html">Contact</a>
              <a href="privacy.html">Privacy Policy</a>
              <a href="terms.html">Terms</a>
            </nav>
          </div>
          <div class="footer-bottom">
            <div class="footer-credit">Made with <span class="heart" aria-label="love">❤</span> by Sarthak</div>
            <div class="footer-credit subtle">© <span id="yr"></span> Sarthak Temp Mail</div>
          </div>
        </div>
      </footer>
    `;
    const slot = document.getElementById('footer-slot');
    if (slot) slot.outerHTML = html;
    const yr = document.getElementById('yr');
    if (yr) yr.textContent = new Date().getFullYear();
  }

  // --- Toasts ---
  let toastHost;
  function ensureToastHost() {
    if (!toastHost) {
      toastHost = document.createElement('div');
      toastHost.className = 'toast-host';
      toastHost.setAttribute('role', 'status');
      toastHost.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastHost);
    }
    return toastHost;
  }
  function toast(message, type = 'info', ms = 3200) {
    const host = ensureToastHost();
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    const iconKey = type === 'success' ? 'check' : type === 'error' ? 'error' : type === 'warning' ? 'warn' : 'check';
    el.innerHTML = `<span data-icon></span><span>${message}</span>`;
    setIcon(el.querySelector('[data-icon]'), iconKey, 18);
    host.appendChild(el);
    const t = setTimeout(() => {
      el.classList.add('leave');
      setTimeout(() => el.remove(), 220);
    }, ms);
    el.addEventListener('click', () => { clearTimeout(t); el.remove(); });
  }

  // --- Cookie banner ---
  const COOKIE_KEY = 'stm_consent_v1';
  function initCookieBanner() {
    let consent = null;
    try { consent = localStorage.getItem(COOKIE_KEY); } catch (_) { }
    if (consent === 'accept' || consent === 'decline') return;
    const banner = document.createElement('div');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie consent');
    banner.innerHTML = `
      <div class="cookie-text">
        <strong>We value your privacy.</strong>
        We use minimal, functional storage to keep your session. See our
        <a href="privacy.html">Privacy Policy</a> for details.
      </div>
      <div class="cookie-actions">
        <button class="btn btn-ghost btn-sm" data-act="decline">Decline</button>
        <button class="btn btn-primary btn-sm" data-act="accept">Accept</button>
      </div>
    `;
    document.body.appendChild(banner);
    banner.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const val = btn.getAttribute('data-act');
      try { localStorage.setItem(COOKIE_KEY, val); } catch (_) { }
      banner.style.transition = 'opacity .2s';
      banner.style.opacity = '0';
      setTimeout(() => banner.remove(), 220);
      toast(val === 'accept' ? 'Preferences saved.' : 'Declined — functional storage only.', 'success');
    });
  }

  function clearConsent() { try { localStorage.removeItem(COOKIE_KEY); } catch (_) { } }

  // --- Formatters ---
  function formatSize(n) {
    if (n == null || isNaN(n)) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(2) + ' MB';
  }
  function formatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    const diff = (now - d) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff / 60) + ' min ago';
    if (diff < 86400) return Math.floor(diff / 3600) + ' hr ago';
    if (diff < 604800) return Math.floor(diff / 86400) + ' d ago';
    return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function escapeHTML(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function getFileIconByMime(mime) {
    if (!mime) return 'file';
    if (mime.startsWith('image/')) return 'imageIco';
    if (mime.includes('pdf') || mime.includes('msword') || mime.includes('officedocument') || mime.includes('text')) return 'doc';
    return 'file';
  }
  function readFileAsDataURL(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = () => rej(fr.error);
      fr.readAsDataURL(file);
    });
  }

  global.STMUI = { ICO, setIcon, renderNavbar, renderFooter, toast, initCookieBanner, clearConsent, formatSize, formatTime, escapeHTML, getFileIconByMime, readFileAsDataURL };
})(window);