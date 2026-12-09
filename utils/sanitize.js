/**
 * Utility sanitasi input teks dan email pada sisi server.
 */

const HTML_ENTITY_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;',
};

function trimText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

function collapseSpaces(value) {
  return trimText(value).replace(/\s+/g, ' ');
}

function escapeHtmlEntities(value) {
  return String(value).replace(/[&<>"'/]/g, ch => HTML_ENTITY_MAP[ch]);
}

function sanitizeForHtmlText(value) {
  return escapeHtmlEntities(trimText(value));
}

function normalizeEmail(email) {
  const cleaned = trimText(email).toLowerCase();
  const atIndex = cleaned.indexOf('@');
  if (atIndex === -1) return cleaned;
  let local = cleaned.slice(0, atIndex);
  let domain = cleaned.slice(atIndex + 1);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') {
    const plusIndex = local.indexOf('+');
    if (plusIndex !== -1) local = local.slice(0, plusIndex);
    local = local.replace(/\./g, '');
  }
  return `${local}@${domain}`;
}

module.exports = {
  trimText,
  collapseSpaces,
  escapeHtmlEntities,
  sanitizeForHtmlText,
  normalizeEmail,
};
