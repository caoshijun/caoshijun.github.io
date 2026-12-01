'use strict';
// Shared language handling for the static Oriel pages (user guide, connect page, USB page).
// Same rules and storage key as the web installer (tools/installer/assets/language.mjs):
// ?lang=xx, then the language chosen on any Oriel page, then the browser's languages, then English.
(() => {
 const LANGS = [['en','English'],['zh','中文'],['de','Deutsch'],['fr','Français'],['ja','日本語'],['ko','한국어'],['es','Español']];
 const KEY = 'oriel-language', supported = new Set(LANGS.map(([code]) => code));
 let dict = {}, lang = 'en';
 const listeners = [];
 function pick(value) {
  const code = String(value || '').toLowerCase().split(/[-_]/)[0];
  return supported.has(code) ? code : '';
 }
 function detect() {
  const query = pick(new URLSearchParams(location.search).get('lang'));
  if (query) return query;
  let saved = '';
  try { saved = pick(localStorage.getItem(KEY) || localStorage.getItem('oriel-installer-language')); } catch {}
  if (saved) return saved;
  for (const value of (navigator.languages?.length ? navigator.languages : [navigator.language])) {
   const code = pick(value);
   if (code) return code;
  }
  return 'en';
 }
 function t(key, vars) {
  let text = dict[lang]?.[key] ?? dict.en?.[key] ?? dict.zh?.[key] ?? key;
  if (vars) text = text.replace(/\{(\w+)\}/g, (all, name) => name in vars ? vars[name] : all);
  return text;
 }
 function apply() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  const title = document.querySelector('[data-i18n-title]');
  if (title) document.title = t(title.dataset.i18nTitle);
  document.querySelectorAll('select.oriel-language').forEach(select => { select.value = lang; });
  listeners.forEach(fn => fn(lang));
 }
 function set(code, remember = true) {
  code = pick(code);
  if (!code) return;
  lang = code;
  if (remember) try { localStorage.setItem(KEY, code); } catch {}
  apply();
 }
 function init(messages = {}) {
  dict = messages;
  lang = detect();
  document.querySelectorAll('select.oriel-language').forEach(select => {
   if (!select.options.length) select.replaceChildren(...LANGS.map(([code, name]) => new Option(name, code)));
   select.addEventListener('change', () => set(select.value));
  });
  apply();
 }
 // Another Oriel tab changed the language.
 window.addEventListener('storage', event => {
  if (event.key === KEY && pick(event.newValue) && pick(event.newValue) !== lang) set(event.newValue, false);
 });
 window.OrielI18n = { LANGS, init, t, set, apply, get lang() { return lang; }, onChange(fn) { listeners.push(fn); } };
})();
