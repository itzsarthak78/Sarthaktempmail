/* Sarthak Temp Mail — inbox page
 *
 * Responsibilities:
 *  - List messages from Mail.tm with smart auto-refresh
 *  - Open a message into a SANDBOXED iframe (srcdoc, sandbox="" — no allow-scripts)
 *  - HTML email content is sanitized via DOMPurify before being placed inside srcdoc
 *  - Plain-text emails render directly with safe escaping
 *  - Mark seen/unseen with PATCH application/merge-patch+json
 *  - Delete via DELETE /messages/{id}
 *  - Attachments are fetched with bearer token, turned into blob object URLs,
 *    with explicit user-action download (never auto-executed)
 */
(function () {
  'use strict';
  const { MailTm } = window;
  const { STMU } = window;
  const $ = (id) => document.getElementById(id);

  // ---- State ----
  const state = {
    list: [],
    byId: new Map(),
    selectedId: null,
    refreshIntervalMs: 25000,
    pollHandle: null,
  };

  function escapeAttr(s) { return String(s == null ? '' : s).replace(/"/g, '&quot;'); }
  function cleanSnippet(s) {
    if (!s) return '';
    return String(s).replace(/\s+/g, ' ').trim().slice(0, 240);
  }
  function dedupe(list) {
    const map = new Map();
    list.forEach((m) => map.set(m.id, m));
    return Array.from(map.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  // ---- Render list ----
  function renderList() {
    const body = $('msgListBody');
    const badge = $('countBadge');
    if (!body) return;
    body.innerHTML = '';
    badge.textContent = state.list.length;

    if (state.list.length === 0) {
      body.innerHTML = `
        <div class="empty-state" style="padding:32px 16px;">
          <div class="ico" data-icon="inbox" style="width:46px;height:46px;"></div>
          <h3 style="font-size:1rem;">No messages yet</h3>
          <p style="font-size:.85rem;">Sent something to your address? It will appear here.</p>
        </div>
      `;
      STMU.setIcon(body.querySelector('[data-icon]'), 'inbox', 22);
      return;
    }

    state.list.forEach((m) => {
      const row = document.createElement('button');
      row.className = 'msg-row';
      row.type = 'button';
      row.dataset.id = m.id;
      if (state.selectedId === m.id) row.classList.add('active');
      if (!m.seen) row.classList.add('unread');
      row.style.cssText = 'background: transparent; border: 0; width: 100%; text-align: left; font: inherit; color: inherit;';

      const fromAddr = (m.from && (m.from.address || m.from.name)) || '(unknown sender)';
      const fromLabel = m.from && m.from.name ? `${STMUI.escapeHTML(m.from.name)} <span class="subtle">&lt;${STMUI.escapeHTML(m.from.address || '')}&gt;</span>` : STMU.escapeHTML(fromAddr);
      row.innerHTML = `
        <div style="flex:1; min-width: 0;">
          <div class="from">${fromLabel}</div>
          <div class="msg-subject">${STMUI.escapeHTML(m.subject || '(no subject)')}</div>
          <div class="preview">${STMUI.escapeHTML(cleanSnippet(m.intro || ''))}</div>
          <div class="time">${STMUI.formatTime(m.createdAt)}</div>
        </div>
        ${m.hasAttachments ? '<span class="has-attach" data-icon="paperclip" aria-label="Has attachment"></span>' : ''}
      `;
      if (m.hasAttachments) STMU.setIcon(row.querySelector('.has-attach'), 'paperclip');
      row.addEventListener('click', () => openMessage(m.id));
      body.appendChild(row);
    });
  }

  // ---- Reader ----
  function showReader(mode) {
    $('readerPlaceholder').hidden = mode !== 'placeholder';
    $('readerBody').hidden = mode !== 'body';
    $('readerSkeleton').hidden = mode !== 'skeleton';
    $('readerError').hidden = mode !== 'error';
  }

  function renderMessage(m) {
    $('mSubject').textContent = m.subject || '(no subject)';
    const fromName = (m.from && m.from.name) || '';
    const fromAddr = (m.from && m.from.address) || '';
    $('mFrom').innerHTML = fromName
      ? `${STMUI.escapeHTML(fromName)} &lt;<span class="mono">${STMUI.escapeHTML(fromAddr)}</span>&gt;`
      : `<span class="mono">${STMUI.escapeHTML(fromAddr || '(unknown)')}</span>`;
    $('mTo').textContent = Array.isArray(m.to) ? m.to.map(t => (t && t.address) || '').filter(Boolean).join(', ') : (m.to || '');
    $('mDate').textContent = m.createdAt ? new Date(m.createdAt).toLocaleString() : '';
    $('markReadBtn').style.display = m.seen ? 'none' : '';
    $('markUnreadBtn').style.display = m.seen ? '' : 'none';

    const bodyEl = $('mBody');
    bodyEl.innerHTML = '';
    const html = m.html && (Array.isArray(m.html) ? m.html.join('') : m.html);
    const text = m.text || (Array.isArray(m.text) ? m.text.join('') : m.text) || m.intro || '';

    if (html && html.length > 0) {
      // Sanitize and render in sandboxed iframe (sandbox="" → no scripts, no same-origin)
      const clean = window.DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
        FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
      });
      const iframe = document.createElement('iframe');
      iframe.setAttribute('sandbox', 'allow-popups'); // no allow-scripts, no allow-same-origin
      iframe.setAttribute('referrerpolicy', 'no-referrer');
      iframe.setAttribute('title', 'Email content');
      iframe.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"><style>body{font-family:'Inter',system-ui,sans-serif;font-size:15px;line-height:1.6;color:#0f172a;margin:0;padding:16px;word-break:break-word;} a{color:#1d4ed8;} img{max-width:100%;height:auto;} blockquote{border-left:3px solid #cbd5e1;padding-left:12px;color:#475569;margin-left:0;} table{max-width:100%;}</style></head><body>${clean}</body></html>`;
      bodyEl.classList.remove('text');
      bodyEl.classList.add('host');
      bodyEl.appendChild(iframe);
    } else if (text) {
      bodyEl.classList.remove('host');
      bodyEl.classList.add('text');
      bodyEl.textContent = text;
    } else {
      bodyEl.classList.remove('host');
      bodyEl.classList.add('text');
      bodyEl.textContent = '(empty message)';
    }

    // Attachments
    const wrap = $('mAttachments');
    const list = $('mAttachList');
    list.innerHTML = '';
    const atts = m.attachments || [];
    if (atts.length > 0) {
      wrap.hidden = false;
      atts.forEach((a) => list.appendChild(makeAttachmentCard(a, m.id)));
    } else {
      wrap.hidden = true;
    }

    showReader('body');
  }

  function makeAttachmentCard(a, messageId) {
    const row = document.createElement('div');
    row.className = 'attach';
    const mime = a.contentType || 'application/octet-stream';
    const icoKey =
      mime.startsWith('image/') ? 'imageIco' :
      (mime.includes('pdf') || mime.startsWith('text/') || /\bmsword|officedocument/.test(mime)) ? 'doc' : 'file';
    row.innerHTML = `
      <div class="ico" data-icon="${icoKey}"></div>
      <div class="grow">
        <div class="name">${STMUI.escapeHTML(a.filename || 'attachment')}</div>
        <div class="sub">${STMUI.escapeHTML(mime)} · ${STMUI.escapeHTML(STMUI.formatSize(a.size))}</div>
      </div>
      <button class="btn btn-soft btn-sm" data-act="download" data-icon="download">Download</button>
      <button class="btn btn-ghost btn-sm" data-act="open" data-icon="eye">Open</button>
    `;
    STMU.setIcon(row.querySelector('.ico'), icoKey);
    STMU.setIcon(row.querySelector('[data-act="download"]'), 'download');
    STMU.setIcon(row.querySelector('[data-act="open"]'), 'eye');

    const dlBtn = row.querySelector('[data-act="download"]');
    const openBtn = row.querySelector('[data-act="open"]');

    async function ensureBlob() {
      const session = MailTm.Session.get();
      if (!session) throw new Error('No active session');
      const out = await MailTm.downloadAttachment(session, a.downloadUrl);
      return { ...out, filename: a.filename || 'attachment', mime };
    }
    function triggerDownload() {
      ensureBlob().then(({ blob, objectUrl }) => {
        const a2 = document.createElement('a');
        a2.href = objectUrl;
        a2.download = a.filename || 'attachment';
        document.body.appendChild(a2);
        a2.click();
        a2.remove();
        STMU.toast('Download started.', 'success');
        // Revoke after a short delay so the click has a chance to start the download
        setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
      }).catch((e) => {
        STMU.toast('Download failed: ' + (e.message || 'unknown'), 'error');
      });
    }
    function openInWindow() {
      ensureBlob().then(({ blob, objectUrl, mime }) => {
        const win = window.open(objectUrl, '_blank', 'noopener,noreferrer');
        if (!win) {
          STMU.toast('Pop-up blocked — please use Download.', 'warning');
        } else {
          STMU.toast('Opening in a new tab.', 'success', 1600);
        }
        setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
      }).catch((e) => {
        STMU.toast('Open failed: ' + (e.message || 'unknown'), 'error');
      });
    }
    dlBtn.addEventListener('click', triggerDownload);
    openBtn.addEventListener('click', openInWindow);
    return row;
  }

  async function openMessage(id) {
    state.selectedId = id;
    renderList();
    showReader('skeleton');
    try {
      const session = MailTm.Session.get();
      if (!session) throw Object.assign(new Error('Session expired'), { code: 'expired' });
      const full = await MailTm.getMessageFull(session, id);
      state.byId.set(id, full);
      renderMessage(full);
      if (!full.seen) {
        MailTm.markSeen(session, id, true).then(() => {
          full.seen = true;
          const li = state.list.find((x) => x.id === id);
          if (li) li.seen = true;
          renderList();
        }).catch(() => {});
      }
    } catch (e) {
      showReader('error');
      $('readerErrorMsg').textContent = e.message || 'Unknown error';
      if (e.code === 'expired') {
        STMU.toast('Session expired — please reset.', 'error', 5000);
      }
    }
  }

  $('retryLoad').addEventListener('click', () => {
    if (state.selectedId) openMessage(state.selectedId);
  });

  $('markReadBtn').addEventListener('click', () => {
    if (!state.selectedId) return;
    const session = MailTm.Session.get();
    MailTm.markSeen(session, state.selectedId, true).then(() => {
      const full = state.byId.get(state.selectedId);
      if (full) full.seen = true;
      const li = state.list.find((x) => x.id === state.selectedId);
      if (li) li.seen = true;
      renderMessage(full);
      renderList();
      STMU.toast('Marked as read.', 'success');
    });
  });
  $('markUnreadBtn').addEventListener('click', () => {
    if (!state.selectedId) return;
    const session = MailTm.Session.get();
    MailTm.markSeen(session, state.selectedId, false).then(() => {
      const full = state.byId.get(state.selectedId);
      if (full) full.seen = false;
      const li = state.list.find((x) => x.id === state.selectedId);
      if (li) li.seen = false;
      renderMessage(full);
      renderList();
      STMU.toast('Marked as unread.', 'success');
    });
  });
  $('deleteBtn').addEventListener('click', () => {
    if (!state.selectedId) return;
    const id = state.selectedId;
    const session = MailTm.Session.get();
    if (!confirm('Delete this message permanently?')) return;
    MailTm.deleteMessage(session, id).then(() => {
      state.list = state.list.filter((x) => x.id !== id);
      state.byId.delete(id);
      state.selectedId = null;
      renderList();
      showReader('placeholder');
      $('readerHint').textContent = 'Message deleted. Pick another from the list.';
      STMU.toast('Message deleted.', 'success');
    }).catch((e) => STMU.toast('Delete failed: ' + (e.message || 'unknown'), 'error'));
  });

  // ---- Refresh ----
  async function refresh(opts) {
    opts = opts || {};
    const session = MailTm.Session.get();
    if (!session) {
      showNoSession();
      return;
    }
    try {
      const list = await MailTm.getMessages(session);
      const merged = dedupe(list);
      // Light-weight new-mail detection
      const prevIds = new Set(state.list.map((m) => m.id));
      const newOnes = merged.filter((m) => !prevIds.has(m.id));
      state.list = merged;
      // Update cached byId with new lightweight entries
      merged.forEach((m) => {
        const existing = state.byId.get(m.id);
        if (!existing) state.byId.set(m.id, m);
        else {
          existing.seen = m.seen !== undefined ? m.seen : existing.seen;
          existing.hasAttachments = m.hasAttachments;
        }
      });
      renderList();
      $('countBadge').textContent = merged.length;
      if (!opts.silent) STMU.toast('Inbox refreshed.', 'success', 1600);
      if (newOnes.length > 0) {
        STMU.toast(newOnes.length + ' new ' + (newOnes.length === 1 ? 'message' : 'messages'), 'success');
      }
    } catch (e) {
      if (e.code === 'expired') {
        showNoSession();
        STMU.toast('Session expired — please reset.', 'error', 5000);
        return;
      }
      if (!opts.silent) STMU.toast('Refresh failed: ' + (e.message || 'unknown'), 'error');
      throw e;
    }
  }

  function showNoSession() {
    $('sessionUI').hidden = true;
    $('noSession').hidden = false;
    stopPolling();
  }

  function startPolling() {
    stopPolling();
    state.pollHandle = setInterval(() => refresh({ silent: true }).catch(() => {}), state.refreshIntervalMs);
  }
  function stopPolling() {
    if (state.pollHandle) { clearInterval(state.pollHandle); state.pollHandle = null; }
  }
  // Stop polling when tab is hidden to save rate limit
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPolling();
    else if ($('sessionUI') && !$('sessionUI').hidden) startPolling();
  });

  // ---- Wire up actions ----
  function copyAddr() {
    const s = MailTm.Session.get();
    if (!s) { STMU.toast('No active mailbox.', 'warning'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s.address).then(
        () => STMU.toast('Address copied.', 'success'),
        () => fallback(s.address)
      );
    } else fallback(s.address);
  }
  function fallback(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); STMU.toast('Address copied.', 'success'); }
    catch (_) { STMU.toast('Copy failed.', 'error'); }
    ta.remove();
  }

  async function reset() {
    if (!confirm('Resetting will delete the current mailbox and create a new one. Continue?')) return;
    const session = MailTm.Session.get();
    try { if (session) await MailTm.deleteAccount(session); } catch (_) {}
    MailTm.Session.clear();
    window.location.href = 'index.html';
  }

  // ---- Boot ----
  document.addEventListener('DOMContentLoaded', () => {
    STMU.renderNavbar('inbox');
    STMU.renderFooter();
    STMU.initCookieBanner();
    document.querySelectorAll('[data-icon]').forEach((el) => STMU.setIcon(el, el.getAttribute('data-icon')));

    $('copyBtn').addEventListener('click', copyAddr);
    $('refreshBtn').addEventListener('click', () => refresh());
    $('resetBtn').addEventListener('click', reset);

    const session = MailTm.Session.get();
    if (!session || !session.address || !session.token) {
      showNoSession();
      return;
    }
    $('sessionUI').hidden = false;
    $('currentAddr').textContent = session.address;
    $('metaInfo').textContent = 'Mailbox created ' + STMUI.formatTime(new Date(session.createdAt * 1000).toISOString());
    showReader('placeholder');
    refresh({ silent: true }).catch(() => { showReader('placeholder'); });
    startPolling();
  });
})();