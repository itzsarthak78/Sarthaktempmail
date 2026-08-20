/* Sarthak Temp Mail — Mail.tm API client
 * Verified live contracts (2026-08-20):
 *   GET    /domains                       -> { hydra:member: [{ id, domain, isActive }] }
 *   POST   /accounts {address,password}   -> { id, address, ... }
 *   POST   /token    {address,password}   -> { token: "...JWT...", id }
 *   GET    /accounts/{id}                 -> account
 *   DELETE /accounts/{id}                 -> 204
 *   GET    /messages                      -> { hydra:member: [{ id, from, to, subject, intro, seen, hasAttachments, attachments: [{ id, filename, contentType, size, downloadUrl }], createdAt }] }
 *   GET    /messages/{id}                 -> full body { cc, bcc, body, html, ... }
 *   DELETE /messages/{id}                 -> 204
 *   PATCH  /messages/{id}                 -> { seen: bool }, content-type: application/merge-patch+json
 *   GET    {downloadUrl}                  -> binary stream (NEEDS Bearer auth — fetch as blob, create object URL)
 */
(function (global) {
  'use strict';
  const BASE = 'https://api.mail.tm';
  const LS_KEY = 'stm_session_v1';
  const MBOX_KEY = 'stm_mbox_v1';

  function nowSec() { return Math.floor(Date.now() / 1000); }
  function decodeJwt(token) {
    try {
      const part = token.split('.')[1];
      const pad = (n) => n + '='.repeat((4 - n.length % 4) % 4);
      const json = atob(pad(part).replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(json);
    } catch (_) { return null; }
  }
  function isTokenExpired(token) {
    const c = decodeJwt(token);
    if (!c || !c.exp) return false; // mail.tm tokens may lack exp; assume valid
    return nowSec() >= (c.exp - 30);
  }

  async function http(method, path, { body, token, headers, raw } = {}) {
    const h = Object.assign({ 'Accept': 'application/ld+json' }, headers || {});
    if (body !== undefined) h['Content-Type'] = 'application/json';
    if (token) h['Authorization'] = 'Bearer ' + token;
    const res = await fetch(BASE + path, {
      method,
      headers: h,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      mode: 'cors',
    });
    if (raw) return res; // for streaming binary
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = { raw: text }; }
    if (!res.ok) {
      const err = new Error((data && (data['hydra:title'] || data.detail || data.title)) || ('HTTP ' + res.status));
      err.status = res.status;
      err.payload = data;
      throw err;
    }
    return data;
  }

  function randomLocal() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let s = '';
    for (let i = 0; i < 10; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return 'sarthak' + s;
  }

  async function getActiveDomain() {
    const data = await http('GET', '/domains');
    const active = (data['hydra:member'] || []).find((d) => d.isActive);
    if (!active) throw new Error('No active mail domain available from Mail.tm');
    return active;
  }

  async function listDomains() {
    const data = await http('GET', '/domains');
    return data['hydra:member'] || [];
  }

  async function createAccount() {
    const domain = await getActiveDomain();
    const local = randomLocal();
    const address = local + '@' + domain.domain;
    const password = 'StM!' + Math.random().toString(36).slice(2, 12) + '!2026';
    let acc;
    try {
      acc = await http('POST', '/accounts', { body: { address, password } });
    } catch (e) {
      // Some setups may rate-limit; retry with a fresh local-part
      const retryLocal = randomLocal();
      const retryAddr = retryLocal + '@' + domain.domain;
      acc = await http('POST', '/accounts', { body: { address: retryAddr, password } });
    }
    const tokenObj = await http('POST', '/token', { body: { address: acc.address, password } });
    const session = {
      accountId: acc.id,
      address: acc.address,
      token: tokenObj.token,
      createdAt: nowSec(),
    };
    return { account: acc, session, password };
  }

  async function freshToken(address, password) {
    const tok = await http('POST', '/token', { body: { address, password } });
    return tok.token;
  }

  async function getMessages(session) {
    if (isTokenExpired(session.token)) throw Object.assign(new Error('Session expired'), { code: 'expired' });
    const data = await http('GET', '/messages', { token: session.token });
    return data['hydra:member'] || [];
  }

  async function getMessageFull(session, id) {
    return http('GET', '/messages/' + id, { token: session.token });
  }

  async function markSeen(session, id, seen) {
    try {
      return await http('PATCH', '/messages/' + id, {
        token: session.token,
        body: { seen: !!seen },
        headers: { 'Content-Type': 'application/merge-patch+json' },
      });
    } catch (e) {
      // Mark-seen is a best-effort feature on Mail.tm
      return null;
    }
  }

  async function deleteMessage(session, id) {
    await http('DELETE', '/messages/' + id, { token: session.token });
    return true;
  }

  async function deleteAccount(session) {
    try {
      await http('DELETE', '/accounts/' + session.accountId, { token: session.token });
    } catch (_) { /* account may already be gone */ }
    return true;
  }

  // Attachment download needs the bearer token; return a blob URL we can revoke later.
  async function downloadAttachment(session, downloadUrl) {
    if (isTokenExpired(session.token)) throw Object.assign(new Error('Session expired'), { code: 'expired' });
    const url = downloadUrl.startsWith('http') ? downloadUrl : BASE + downloadUrl;
    const res = await fetch(url, { headers: { 'Authorization': 'Bearer ' + session.token } });
    if (!res.ok) throw new Error('Attachment download failed (HTTP ' + res.status + ')');
    const blob = await res.blob();
    return { blob, objectUrl: URL.createObjectURL(blob) };
  }

  const Session = {
    load() { try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (_) { return null; } },
    save(s) { localStorage.setItem(LS_KEY, JSON.stringify(s)); },
    clear() { localStorage.removeItem(LS_KEY); localStorage.removeItem(MBOX_KEY); },
    has() { const s = this.load(); return !!(s && s.address && s.token && s.accountId); },
    isExpired() { const s = this.load(); return !!(s && isTokenExpired(s.token)); },
    get() { return this.load(); },
    set(s) { this.save(s); },
    storePassword(address, pwd) {
      const map = JSON.parse(localStorage.getItem(MBOX_KEY) || '{}');
      map[address] = pwd;
      localStorage.setItem(MBOX_KEY, JSON.stringify(map));
    },
    getPassword(address) {
      try { return (JSON.parse(localStorage.getItem(MBOX_KEY) || '{}') || {})[address] || null; }
      catch (_) { return null; }
    },
  };

  global.MailTm = {
    http, getActiveDomain, listDomains, createAccount, freshToken,
    getMessages, getMessageFull, markSeen, deleteMessage, deleteAccount,
    downloadAttachment, isTokenExpired, Session,
  };
})(window);