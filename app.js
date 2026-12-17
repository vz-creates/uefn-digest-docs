/*
 * Copyright Velocity_Zero. All rights reserved.
 *
 * Viewer for the digest docs. Classic script (no modules) so it runs from file:// as well as from a web server.
 */
(function () {
  'use strict';

  var DD = window.DD, M = DD.M;
  var SEM = DD.S || { specifiers: {}, attributes: {}, phrases: {} };
  /* Roots come from the data, ordered language, engines, universes (see the build); new ones need no reader change. */
  var ROOT_LIST = M.roots && M.roots.length ? M.roots : [{ p: '/Verse.org', tier: 'language' }, { p: '/UnrealEngine.com', tier: 'engine' }, { p: '/Fortnite.com', tier: 'universe' }];
  var ROOTS = ROOT_LIST.map(function (r) { return r.p; }), ROOT_TIER = {};
  ROOT_LIST.forEach(function (r) { ROOT_TIER[r.p] = r.tier || 'universe'; });
  var TIER_LABEL = { language: 'Language', engine: 'Engine', universe: 'Universe' };
  var GFS = M.featureSets, DEFAULT_GFS = M.defaultFeatureSet;
  var RELEASES = M.releases.map(function (r) { return r.id; }), REL_DATE = {};
  /* A partial copy (the VS Code extension downloads only the releases its user picks) lists what it holds in M.local;
     the full list stays, since the history files count releases by their place in it. */
  var HAVE = {};
  (M.local || RELEASES).forEach(function (r) { HAVE[r] = true; });
  function have(r) { return !!HAVE[r]; }
  var LATEST = RELEASES.filter(have)[0] || RELEASES[0];
  M.releases.forEach(function (r) { REL_DATE[r.id] = r.date || ''; });
  var OLDEST = RELEASES.slice().reverse();   // history files index releases oldest first
  function prevRelease(rel) { var i = RELEASES.indexOf(rel); if (i < 0) return ''; for (var j = i + 1; j < RELEASES.length; j++) if (have(RELEASES[j])) return RELEASES[j]; return ''; }
  function missingNote(rel) { return esc(rel.slice(1)) + ' is not in this copy of the reader.' + (M.localNote ? ' ' + esc(M.localNote) : ''); }
  /* A link to a release's page, or plain text when this copy does not hold that release. */
  function relLink(rel, url, text) { return have(rel) ? '<a href="' + url + '">' + text + '</a>' : text; }
  var EFFECTS = { transacts: 1, computes: 1, reads: 1, writes: 1, allocates: 1, decides: 1, suspends: 1, converges: 1, predicts: 1, varies: 1, no_rollback: 1 };
  var TYPES = { module: 1, 'class': 1, struct: 1, 'interface': 1, 'enum': 1, union: 1, typealias: 1, attribute: 1 };
  var FUNCS = { method: 1, 'function': 1, extension: 1 };
  var KINDS = {
    module: { label: 'Module', plural: 'Modules', kc: 'mod', desc: 'A namespace that groups related declarations.' },
    'class': { label: 'Class', plural: 'Classes', g: 'C', kc: 'type', desc: 'A reference type with fields, methods and inheritance.' },
    struct: { label: 'Structure', plural: 'Structures', g: 'S', kc: 'type', desc: 'A value type that groups fields.' },
    'interface': { label: 'Interface', plural: 'Interfaces', g: 'In', kc: 'type', desc: 'Members that classes promise to provide.' },
    'enum': { label: 'Enumeration', plural: 'Enumerations', g: 'E', kc: 'enum', desc: 'A set of named cases.' },
    union: { label: 'Union', plural: 'Unions', g: 'U', kc: 'type', desc: 'A value that is one of several types. Not in any digest yet.' },
    attribute: { label: 'Attribute', plural: 'Attributes', g: '@', kc: 'attr', desc: 'A class that defines an @attribute you can put on declarations.' },
    typealias: { label: 'Type Alias', plural: 'Type Aliases', g: 'T', kc: 'enum', desc: 'Another name for a type.' },
    'function': { label: 'Function', plural: 'Functions', g: 'f', kc: 'func', it: 1, desc: 'A function declared in a module.' },
    method: { label: 'Method', plural: 'Methods', g: 'M', kc: 'method', desc: 'A function that belongs to a type.' },
    extension: { label: 'Extension Method', plural: 'Extension Methods', g: 'Ex', kc: 'enum', desc: 'A function added to a type from outside it.' },
    event: { label: 'Event', plural: 'Events', g: 'Ev', kc: 'event', desc: 'A listenable value you can await or subscribe to.' },
    'var': { label: 'Variable', plural: 'Variables', g: 'V', kc: 'data', desc: 'A data member whose value can change.' },
    data: { label: 'Constant', plural: 'Constants', g: 'Co', kc: 'data', desc: 'A data member whose value is fixed once set.' },
    'case': { label: 'Enumeration Case', plural: 'Cases', g: 'c', kc: 'enum', desc: 'One value of an enumeration.' }
  };
  var ACCESS_NAMES = { 'public': 'Public', 'protected': 'Protected', 'private': 'Private', 'internal': 'Internal', 'epic_internal': 'Epic internal', 'scoped': 'Scoped' };
  var BUILTIN = { 'void': 1, logic: 1, 'int': 1, 'float': 1, 'string': 1, 'char': 1, char8: 1, char32: 1, any: 1, comparable: 1, type: 1, rational: 1, tuple: 1, option: 1, subtype: 1, castable_subtype: 1, concrete_subtype: 1, castable_concrete_subtype: 1, generator: 1, weak_map: 1, map: 1, attribute: 1, listenable: 1, message: 1 };
  var KEYWORDS = { external: 1, where: 1, module: 1, 'class': 1, struct: 1, 'interface': 1, 'enum': 1, union: 1, 'var': 1, 'set': 1, 'true': 1, 'false': 1 };
  var EDITOR_ATTRS = { editable: 1, editable_number: 1, editable_slider: 1, editable_text_box: 1, editable_container: 1, editable_option: 1, editable_vector_number: 1, editable_vector_slider: 1, category: 1, tool_tip: 1, display_name: 1, hide_in_editor: 1, units: 1 };
  var SHOWN_IN_HERO = { available: 1, deprecated: 1, experimental: 1 };
  var ENGINE_ATTRS = { import_as: 'Native binding', cpp_name: 'Native binding', vm_no_effect_token: 'Engine detail', rtfm_always_open: 'Engine detail', predicts_compatible: 'Engine detail', validator_ignore_access_specifiers: 'Engine detail', export_metadata: 'Engine detail', customattribhandler: 'Engine detail', ignore_constructor_access_specifier: 'Engine detail', experimental_always_overridden: 'Engine detail', class_and_subclass_group_names: 'Engine detail', editor_type: 'Engine detail', ai_description: 'Engine detail' };
  var NET_ATTRS = { replicated: 1, replicatable: 1, transient: 1 };

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function last(p) { var i = p.lastIndexOf('/'); return i < 0 ? p : p.slice(i + 1); }
  function verNum(n) { if (!n) return ''; var s = String(n); return s.slice(0, -2) + '.' + s.slice(-2); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function encKey(k) { return k.split('/').map(encodeURIComponent).join('/'); }
  function loadCf() { var o = {}; try { (JSON.parse(store('dd.cfilter') || '[]') || []).forEach(function (k) { o[k] = true; }); } catch (err) { /* ignore a damaged value */ } return o; }
  function saveCf() { store('dd.cfilter', JSON.stringify(Object.keys(state.cf).filter(function (k) { return state.cf[k]; }))); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  /* Attribute values arrive as Verse source. A string literal is shown decoded: runs of UTF-8 code units ({0oE2}{0o80}{0o94}) and
     code points ({0u2014}) become characters, \n and \t become whitespace, and any other backslash escape (\< \> \{ \} \" \\)
     becomes the character itself. */
  function verseString(s) {
    s = s.replace(/(?:\{0o[0-9A-Fa-f]{2}\})+/g, function (run) {
      try { return decodeURIComponent(run.replace(/\{0o([0-9A-Fa-f]{2})\}/g, '%$1')); } catch (err) { return run; }
    });
    s = s.replace(/\{0u([0-9A-Fa-f]{1,6})\}/g, function (m, h) { var c = parseInt(h, 16); return c <= 0x10FFFF ? String.fromCodePoint(c) : m; });
    return s.replace(/\\(.)/g, function (m, c) { return c === 'n' ? '\n' : c === 't' ? '\t' : c === 'r' ? '' : c; });
  }
  function unquote(v) { v = String(v || '').trim(); if (/^".*"$/.test(v)) v = verseString(v.slice(1, -1)); return v; }
  function codeNum(v) { return String(v).replace(/^(-?\d+)\.(\d*?)0+$/, function (_, a, b) { return a + '.' + (b || '0'); }); }
  function prettyNum(v) { var n = parseFloat(v); if (isNaN(n)) return unquote(v); return (Math.round(n * 1e6) / 1e6).toLocaleString('en-US'); }
  function byName(a, b) { return a.n.localeCompare(b.n, 'en', { sensitivity: 'base' }) || (a.key < b.key ? -1 : 1); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function has(a, x) { return (a || []).indexOf(x) >= 0; }
  /* Async, Failable and Predicts as the filter, the search scopes and the badges see them: a function's effects, plus
     <predicts> written on a declaration's name (data members and events carry it there). */
  function hasMark(e, x) { return has(e.ef, x) || (x === 'predicts' && has(e.lhs, x)); }
  var ICON = {
    layers: '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.2 14 5.3 8 8.4 2 5.3z" fill="currentColor" fill-opacity=".18"/><path d="M2 8.2l6 3.1 6-3.1"/><path d="M2 11.1l6 3.1 6-3.1"/></svg>',
    chev: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5 6.5 5 3 8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg class="dd" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.8 3.5 5 6.7l3.2-3.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    module: '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M8 1.8 14 5v6l-6 3.2L2 11V5z"/><path d="M2 5l6 3.2L14 5M8 8.2v6"/></svg>',
    root: '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c2.1 2.1 2.1 10.3 0 12.4M8 1.8c-2.1 2.1-2.1 10.3 0 12.4"/></svg>',
    check: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5 5.5 10.5 11.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1.5v7M1.5 5h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mod: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5h6M2 6.5h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    bang: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1.6v4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="5" cy="8.2" r="1" fill="currentColor"/></svg>',
    minus: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.8 5h6.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  var CHANGE = { added: ['Added', ICON.plus], modified: ['Modified', ICON.mod], deprecated: ['Deprecated', ICON.bang], removed: ['Removed', ICON.minus] };
  function coin(st) { return st ? '<span class="coin ' + st + '" role="img" aria-label="' + CHANGE[st][0] + '" title="' + CHANGE[st][0] + '">' + CHANGE[st][1] + '</span>' : ''; }
  /* Kind letters are fixed vector shapes, not text: outlines taken from Cascadia Mono (SIL Open Font License 1.1) and
     placed so each outline's true bounds are centered in a 16-unit box. No device font, zoom or theme can shift them. */
  var KIND_PATHS = {
    "C": 'M8.73 11.91Q5.18 11.91 5.18 7.99Q5.18 6.13 6.08 5.11Q6.97 4.09 8.6 4.09Q9.38 4.09 9.97 4.34Q10.55 4.59 10.82 5.05L10.03 5.84Q9.78 5.47 9.41 5.28Q9.04 5.08 8.61 5.08Q7.57 5.08 6.95 5.82Q6.33 6.57 6.33 7.94Q6.33 10.92 8.91 10.92Q9.68 10.92 10.44 10.6L10.68 11.54Q9.75 11.91 8.73 11.91Z',
    "S": 'M7.76 11.91Q7.12 11.91 6.55 11.8Q5.99 11.7 5.51 11.49L5.65 10.41Q6.23 10.66 6.78 10.79Q7.33 10.92 7.85 10.92Q8.6 10.92 8.96 10.66Q9.33 10.4 9.33 9.86Q9.33 9.18 8.63 8.87L7.31 8.27Q6.54 7.91 6.12 7.42Q5.71 6.92 5.71 6.18Q5.71 5.18 6.31 4.64Q6.91 4.09 8.01 4.09Q8.77 4.09 9.36 4.32Q9.95 4.54 10.49 5.05L9.74 5.81Q9.27 5.43 8.86 5.25Q8.45 5.08 8.01 5.08Q7.46 5.08 7.16 5.34Q6.85 5.61 6.85 6.13Q6.85 6.5 7.05 6.73Q7.25 6.96 7.64 7.14L8.75 7.67Q9.59 8.06 10.03 8.56Q10.47 9.06 10.47 9.84Q10.47 10.87 9.8 11.39Q9.13 11.91 7.76 11.91Z',
    "In": 'M5.35 11.2L5.35 4.8L6.25 4.8L6.25 11.2L5.35 11.2ZM3.86 11.2L3.86 10.34L7.75 10.34L7.75 11.2L3.86 11.2ZM3.86 5.66L3.86 4.8L7.75 4.8L7.75 5.66L3.86 5.66ZM11.19 11.2L11.19 8.09Q11.19 7.66 10.96 7.42Q10.74 7.19 10.33 7.19Q9.2 7.19 9.2 8.51L8.92 7.29L9.29 7.29Q9.33 6.81 9.65 6.57Q9.96 6.33 10.56 6.33Q11.31 6.33 11.73 6.79Q12.14 7.25 12.14 8.09L12.14 11.2L11.19 11.2ZM8.25 11.2L8.25 6.42L9.11 6.42L9.2 7.43L9.2 11.2L8.25 11.2Z',
    "E": 'M5.48 11.8L5.48 4.2L6.55 4.2L6.55 11.8L5.48 11.8ZM5.48 11.8L5.48 10.78L10.52 10.78L10.52 11.8L5.48 11.8ZM5.48 8.5L5.48 7.49L9.55 7.49L9.55 8.5L5.48 8.5ZM5.48 5.22L5.48 4.2L10.52 4.2L10.52 5.22L5.48 5.22Z',
    "U": 'M7.98 11.85Q5.54 11.85 5.54 9.31L5.54 4.15L6.61 4.15L6.61 9.31Q6.61 10.07 6.94 10.45Q7.28 10.84 8 10.84Q9.39 10.84 9.39 9.31L9.39 4.15L10.46 4.15L10.46 9.31Q10.46 10.58 9.83 11.22Q9.2 11.85 7.98 11.85Z',
    "T": 'M7.46 11.8L7.46 4.2L8.54 4.2L8.54 11.8L7.46 11.8ZM5.22 5.22L5.22 4.2L10.78 4.2L10.78 5.22L5.22 5.22Z',
    "M": 'M7.82 8.7L7.98 7.46L8.04 7.46L8.91 4.2L9.67 4.2L9.67 5.55L9.36 5.55L8.49 8.7L7.82 8.7ZM5.47 11.8L5.47 4.2L6.5 4.2L6.5 11.8L5.47 11.8ZM7.51 8.7L6.64 5.55L6.33 5.55L6.33 4.2L7.09 4.2L7.96 7.46L8 7.46L8.11 8.7L7.51 8.7ZM9.5 11.8L9.5 4.2L10.53 4.2L10.53 11.8L9.5 11.8Z',
    "V": 'M7.17 11.8L5.03 4.2L6.17 4.2L7.95 10.89L8.05 10.89L9.83 4.2L10.97 4.2L8.83 11.8L7.17 11.8Z',
    "@": 'M8.64 12.5Q7.51 12.5 6.8 12.03Q6.09 11.56 5.75 10.57Q5.42 9.58 5.42 8Q5.42 3.5 8.16 3.5Q10.58 3.5 10.58 6.42Q10.58 6.9 10.58 7.36Q10.58 7.81 10.58 8.4L9.66 8.4Q9.66 7.82 9.66 7.37Q9.66 6.92 9.66 6.45Q9.66 4.41 8.16 4.41Q6.32 4.41 6.32 8Q6.32 9.86 6.87 10.7Q7.42 11.54 8.64 11.54Q9.31 11.54 9.7 11.4L9.7 12.37Q9.27 12.5 8.64 12.5ZM8.46 10.41Q7.75 10.41 7.36 9.75Q6.96 9.09 6.96 7.89Q6.96 6.62 7.36 6Q7.75 5.37 8.47 5.37Q8.88 5.37 9.18 5.7Q9.48 6.02 9.59 6.61L9.99 6.61L9.99 9.17L9.59 9.17Q9.5 9.76 9.2 10.08Q8.9 10.41 8.46 10.41ZM8.77 9.39Q9.2 9.39 9.43 9.07Q9.66 8.74 9.66 8.15Q9.66 7.23 9.45 6.81Q9.24 6.39 8.85 6.39Q8.41 6.39 8.17 6.75Q7.93 7.11 7.93 7.89Q7.93 8.6 8.15 9Q8.37 9.39 8.77 9.39ZM9.66 10.3L9.66 7.08L10.58 7.08L10.58 10.3L9.66 10.3Z',
    "c": 'M8.46 10.94Q7.01 10.94 6.22 10.18Q5.43 9.42 5.43 7.99Q5.43 6.6 6.17 5.83Q6.92 5.06 8.31 5.06Q9.14 5.06 9.73 5.36Q10.32 5.67 10.57 6.23L9.7 6.89Q9.46 6.5 9.08 6.29Q8.71 6.07 8.26 6.07Q7.46 6.07 7.02 6.56Q6.57 7.04 6.57 7.94Q6.57 8.9 7.1 9.42Q7.62 9.93 8.59 9.93Q8.98 9.93 9.38 9.89Q9.77 9.85 10.15 9.79L10.28 10.78Q9.84 10.88 9.37 10.91Q8.9 10.94 8.46 10.94Z',
    "f": 'M6.97 8.65L6.97 5.83Q6.97 2.9 9.64 2.9Q10.25 2.9 10.81 3.01L10.69 3.99Q10.36 3.94 10.1 3.93Q9.85 3.91 9.61 3.91Q8.1 3.91 8.1 5.77L8.1 8.65L6.97 8.65ZM5.24 13.1L5.19 12.1L5.77 12.02Q6.39 11.93 6.68 11.51Q6.97 11.1 6.97 10.23L6.97 8.52L8.1 8.52L8.1 10.06Q8.1 11.07 7.84 11.69Q7.58 12.31 7.05 12.63Q6.51 12.95 5.66 13.05L5.24 13.1ZM5.19 7.56L5.19 6.64L10.41 6.64L10.41 7.56L5.19 7.56Z',
    "Co": 'M6.27 11.29Q3.29 11.29 3.29 7.99Q3.29 6.43 4.04 5.57Q4.79 4.71 6.16 4.71Q6.83 4.71 7.32 4.92Q7.81 5.13 8.03 5.52L7.37 6.18Q7.16 5.87 6.85 5.71Q6.54 5.54 6.17 5.54Q5.3 5.54 4.78 6.17Q4.25 6.79 4.25 7.95Q4.25 10.46 6.42 10.46Q7.08 10.46 7.71 10.19L7.92 10.98Q7.14 11.29 6.27 11.29ZM10.62 11.29Q9.63 11.29 9.08 10.64Q8.53 9.99 8.53 8.81Q8.53 7.63 9.08 6.98Q9.63 6.33 10.62 6.33Q11.62 6.33 12.16 6.98Q12.71 7.63 12.71 8.81Q12.71 9.99 12.16 10.64Q11.62 11.29 10.62 11.29ZM10.62 10.43Q11.15 10.43 11.43 10.01Q11.72 9.59 11.72 8.81Q11.72 8.03 11.43 7.61Q11.15 7.19 10.62 7.19Q10.09 7.19 9.81 7.61Q9.52 8.03 9.52 8.81Q9.52 9.59 9.81 10.01Q10.09 10.43 10.62 10.43Z',
    "Ev": 'M3.29 11.2L3.29 4.8L4.19 4.8L4.19 11.2L3.29 11.2ZM3.29 11.2L3.29 10.34L7.53 10.34L7.53 11.2L3.29 11.2ZM3.29 8.42L3.29 7.57L6.72 7.57L6.72 8.42L3.29 8.42ZM3.29 5.66L3.29 4.8L7.53 4.8L7.53 5.66L3.29 5.66ZM9.73 11.2L8.02 6.42L9.04 6.42L10.33 10.39L10.41 10.39L11.69 6.42L12.71 6.42L11 11.2L9.73 11.2Z',
    "Ex": 'M3.41 11.2L3.41 4.8L4.31 4.8L4.31 11.2L3.41 11.2ZM3.41 11.2L3.41 10.34L7.64 10.34L7.64 11.2L3.41 11.2ZM3.41 8.42L3.41 7.57L6.83 7.57L6.83 8.42L3.41 8.42ZM3.41 5.66L3.41 4.8L7.64 4.8L7.64 5.66L3.41 5.66ZM8.14 11.2L10.04 8.57L11.51 6.42L12.59 6.42L10.62 9.14L9.22 11.2L8.14 11.2ZM11.51 11.2L10.06 9.14L8.14 6.42L9.22 6.42L10.69 8.57L12.59 11.2L11.51 11.2Z'
  };
  function kicon(k, size) {
    var info = KINDS[k], cls = 'kicon', inner;
    if (k === 'root' || k === 'module') { cls += ' mod kc-mod'; inner = k === 'root' ? ICON.root : ICON.module; info = info || { label: 'Digest' }; }
    else {
      cls += ' kc-' + info.kc;
      inner = KIND_PATHS[info.g] ? '<svg class="kg" viewBox="0 0 16 16" aria-hidden="true"><path d="' + KIND_PATHS[info.g] + '"/></svg>' : '<span class="kg">' + esc(info.g) + '</span>';
    }
    return '<span class="' + cls + (size ? ' ' + size : '') + '" role="img" aria-label="' + esc(info.label) + '" title="' + esc(info.label) + '">' + inner + '</span>';
  }

  /* ---------- state ---------- */
  /* Which declarations the change summaries count and list. Remembered between visits. */
  /* Globals are module-level functions, constants and variables; members live inside a type. Type aliases count as types. */
  var CH_SCOPES = { all: ['All', 'declarations', 'declaration'], modules: ['Modules', 'modules', 'module'], globals: ['Globals', 'globals', 'global'], types: ['Types', 'types', 'type'], members: ['Members', 'members', 'member'] };
  var state = { cf: loadCf(), gfs: DEFAULT_GFS, rel: LATEST, cmp: '', internal: store('dd.internal') === '1', exact: store('dd.exact') === '1', theme: store('dd.theme') || 'auto',
    route: '/', filter: '', tags: {}, expanded: {}, fexp: {}, chFilter: '', chKinds: {}, chScope: CH_SCOPES[store('dd.chscope')] ? store('dd.chscope') : 'all' };
  function diffOn() { return !!state.cmp && RELEASES.indexOf(state.cmp) > RELEASES.indexOf(state.rel) && !!partIds(state.gfs, state.cmp, false); }
  function query(o) {
    var s = Object.assign({ gfs: state.gfs, rel: state.rel, cmp: state.cmp, internal: state.internal }, o || {}), q = [];
    if (s.gfs !== DEFAULT_GFS) q.push('gfs=' + s.gfs);
    if (s.rel !== LATEST) q.push('rel=' + s.rel);
    if (s.cmp) q.push('changes=' + s.cmp);
    if (s.internal) q.push('internal=1');
    return q.length ? '?' + q.join('&') : '';
  }
  function href(route, o) { return '#' + route + query(o); }
  function docHref(key) { return href('/doc' + encKey(key)); }
  /* A removed declaration still has its page in the release it was removed from; the link opens that release (no comparison),
     whose page then notes the removal itself (see fateOf). */
  function goneHref(e) { return href('/doc' + encKey(e.key), { rel: state.cmp, cmp: '' }); }
  /* Each declaration's history across all releases comes from the build (data/history, one file per root): when it
     appeared, was first marked deprecated, and disappeared. Events are runs like a12d30r41 (release indexes oldest first). */
  function histFile(key) {
    var root = ROOTS.filter(function (r) { return key === r || key.indexOf(r + '/') === 0; })[0];
    return root ? ((M.history || {})[state.gfs] || {})[root] : null;
  }
  function histOf(key) {
    var id = histFile(key), H = id && DD.hist[id];
    if (!H) return null;
    var s, first;
    if (state.internal) { s = key in H.all ? H.all[key] : key in H.pub ? H.pub[key] : 'a' + H.first; first = H.first; }
    else { first = H.firstPub; s = key in H.pub ? H.pub[key] : first == null ? '' : 'a' + first; }
    var ev = [], re = /([adr])(\d+)/g, m;
    while ((m = re.exec(s))) ev.push({ t: m[1], i: +m[2] });
    return { ev: ev, first: first };
  }
  function fateOf(key) {
    var h = histOf(key), ci = OLDEST.indexOf(state.rel), e = W().byKey[key], out = { added: '', dep: '', removed: '', back: '' };
    if (!h || !e || ci < 0) return out;
    var adds = h.ev.filter(function (x) { return x.t === 'a' && x.i <= ci; }), add = adds[adds.length - 1];
    if (adds.length && adds[0].i > h.first) out.added = OLDEST[adds[0].i];
    if (adds.length > 1) out.returned = OLDEST[add.i];   // gone in between and back since
    var rem = h.ev.filter(function (x) { return x.t === 'r' && x.i > ci; })[0];
    if (rem) {
      out.removed = OLDEST[rem.i];
      var back = h.ev.filter(function (x) { return x.t === 'a' && x.i > rem.i; })[0];
      if (back) out.back = OLDEST[back.i];
    }
    if (!isDeprecated(e)) {
      var d = h.ev.filter(function (x) { return x.t === 'd' && x.i > ci && (!rem || x.i < rem.i); })[0];
      if (d) out.dep = OLDEST[d.i];
    }
    return out;
  }
  function fateHtml(key, f) {
    var h = '';
    if (f.dep) h += '<div class="aside dep"><span class="t">Deprecated in ' + esc(f.dep.slice(1)) + '</span><p><span class="depmsg"></span>' + (have(f.dep) ? '<a href="' + href('/doc' + encKey(key), { rel: f.dep, cmp: '' }) + '">Read its ' + esc(f.dep.slice(1)) + ' page</a>.' : '') + '</p></div>';
    if (f.removed) h += '<div class="aside gone"><span class="t">Removed in ' + esc(f.removed.slice(1)) + '</span><p>This declaration is not in ' + esc(f.removed.slice(1)) + '. You are reading its page from ' + esc(state.rel.slice(1)) + '.' + (f.back ? ' It returns in ' + relLink(f.back, href('/doc' + encKey(key), { rel: f.back, cmp: '' }), esc(f.back.slice(1))) + '.' : '') + (have(f.removed) ? ' <a href="' + href('/changes', { rel: f.removed, cmp: '' }) + '">See what changed in ' + esc(f.removed.slice(1)) + '</a>.' : '') + '</p></div>';
    return h;
  }
  /* Fills the history notes of a page once its root's history file is in; Epic's deprecation message comes from the
     release that deprecates it, loaded only when needed. */
  function fillFate(key) {
    var want = location.hash, id = histFile(key);
    if (!id) return;
    if (!DD.hist[id]) { loadParts([id], function (ok) { if (ok && location.hash === want) fillFate(key); }, 'history'); return; }
    var f = fateOf(key), box = $('fate'), add = $('hadd');
    if (add) add.innerHTML = (f.added ? '<span class="it" title="First appears in the ' + esc(f.added.slice(1)) + ' digests">Added in ' + esc(f.added.slice(1)) + '</span>' : '') +
      (f.returned ? '<span class="it" title="Missing from some releases before ' + esc(f.returned.slice(1)) + '">Back in ' + esc(f.returned.slice(1)) + '</span>' : '');
    if (!box) return;
    box.innerHTML = fateHtml(key, f);
    if (f.dep && have(f.dep)) {
      var ids = partIds(state.gfs, f.dep, state.internal) || [];
      loadParts(ids, function (ok) {
        if (!ok || location.hash !== want) return;
        var x = world(f.dep).byKey[key], d = x && attrOf(x, 'deprecated'), slot = box.querySelector('.depmsg');
        if (!slot || !d) return;
        if (d.f && d.f.Message) { slot.innerHTML = inline(unquote(d.f.Message), W().byKey[key]) + ' '; return; }
        /* Older digests put the reason in the comment instead: use its first sentence when it speaks of the deprecation. */
        var said = (x.doc || '').split(/\n/)[0];
        if (/deprecat/i.test(said)) slot.innerHTML = inline(said, W().byKey[key]) + ' ';
      });
    }
  }


  /* ---------- worlds ---------- */
  var worlds = {}, waiting = {};
  function refPath(x) { var m = /^@\{([^}]*)\}/.exec(x || ''); return m ? m[1] : null; }
  function partIds(gfs, rel, internal) {
    var s = (M.sets[rel] || {})[gfs];
    if (!s) return null;
    return internal ? s.pub.concat(s['int']) : s.pub.slice();
  }
  function loadParts(ids, done, dir) {
    dir = dir || 'parts';
    var store = dir === 'history' ? DD.hist : DD.parts, left = ids.length, ok = true;
    if (!left) { done(true); return; }
    ids.forEach(function (id) {
      var wk = dir + '/' + id, first = !waiting[wk];
      (waiting[wk] = waiting[wk] || []).push(function (good) { ok = ok && good; if (--left === 0) done(ok); });
      if (!first) return;
      var s = document.createElement('script');
      s.src = 'data/' + dir + '/' + id + '.js';
      s.onload = function () { var w = waiting[wk]; delete waiting[wk]; w.forEach(function (f) { f(!!store[id]); }); };
      s.onerror = function () { var w = waiting[wk]; delete waiting[wk]; w.forEach(function (f) { f(false); }); };
      document.head.appendChild(s);
    });
  }
  function hasInternal(gfs, rel) { var s = (M.sets[rel] || {})[gfs]; return !!(s && s['int'] && s['int'].length); }
  function world(rel) {
    var wk = state.gfs + '|' + rel + '|' + (state.internal ? 1 : 0);
    if (worlds[wk]) return worlds[wk];
    var list = [];
    (partIds(state.gfs, rel, state.internal) || []).forEach(function (id) {
      var part = DD.parts[id];
      /* ix holds what only the internal digests say about a public declaration (a parent, attributes, a longer doc):
         applied with the internal digests on, left out otherwise. */
      if (part) part.syms.forEach(function (s) { var c = Object.assign({}, s, state.internal ? s.ix : null); delete c.ix; list.push(c); });
    });
    var w = { list: list, byKey: {}, kids: {}, byShort: {}, removedBy: {}, subs: {}, attrUse: {}, removed: [], diffWith: '' };
    ROOTS.forEach(function (r) { w.byKey[r] = { key: r, p: r, n: r.slice(1), k: 'root', at: [], lhs: [], rhs: [], 'var': [], ef: [], st: '', io: false, par: null, doc: '' }; });
    list.forEach(function (e) {
      if (!e.par) e.par = ROOTS.filter(function (r) { return e.p.indexOf(r + '/') === 0; })[0] || null;
      w.byKey[e.key] = e;
    });
    list.forEach(function (e) {
      (w.kids[e.par] = w.kids[e.par] || []).push(e);
      if (TYPES[e.k]) (w.byShort[e.n] = w.byShort[e.n] || []).push(e);
      (e.at || []).forEach(function (a) { (w.attrUse[a.n] = w.attrUse[a.n] || []).push(e); });
    });
    var isAttr = {};
    function attrCheck(e, depth) {
      if (!e || depth > 12) return false;
      if (isAttr[e.key] != null) return isAttr[e.key];
      var r = (e.pr || []).some(function (x) { if (x === 'attribute') return true; var p = refPath(x); return p && attrCheck(w.byKey[p], depth + 1); });
      isAttr[e.key] = r; return r;
    }
    list.forEach(function (e) { if (e.k === 'class' && attrCheck(e, 0)) e.k = 'attribute'; });
    list.forEach(function (e) { (e.pr || []).forEach(function (x) { var p = refPath(x); if (p) (w.subs[p] = w.subs[p] || []).push(e); }); });
    worlds[wk] = w;
    return w;
  }
  /* What counts as a change. Specifier and attribute order is ignored: the digests were reformatted at 42.30 (specifiers
     reordered), which changes nothing about a declaration. */
  function fingerprint(e) {
    var srt = function (xs) { return (xs || []).slice().sort(); };
    var at = (e.at || []).map(function (a) { return JSON.stringify(a); }).sort();
    return JSON.stringify([e.k, srt(e.lhs), srt(e.rhs), srt(e['var']), srt(e.ef), e.pa, e.rt, e.dt, e.rc, e.pr, e.ex, e.tp, at, e.since, e.val, e.dv, e.body, e.prn, e.wh]);
  }
  /* Marks each declaration added, modified or deprecated against an older release, collects the removed ones,
     and marks the enclosing types and modules of any change as modified (members only). */
  function applyDiff(w, cmp) {
    if (w.diffWith === cmp) return;
    w.list.forEach(function (e) { e.st = ''; e.old = null; e.membersOnly = false; });
    w.removed = []; w.removedBy = {}; w.diffWith = cmp;
    if (!cmp) return;
    var o = world(cmp);
    w.list.forEach(function (e) {
      var p = o.byKey[e.key];
      if (!p) { e.st = 'added'; return; }
      if (fingerprint(e) !== fingerprint(p)) { e.old = p; e.st = attrOf(e, 'deprecated') && !attrOf(p, 'deprecated') ? 'deprecated' : 'modified'; }
    });
    o.list.forEach(function (p) {
      if (w.byKey[p.key]) return;
      var r = Object.assign({}, p, { st: 'removed' });
      w.removed.push(r); (w.removedBy[r.par] = w.removedBy[r.par] || []).push(r);
    });
    function bubble(key) {
      var a = w.byKey[key];
      while (a && a.k !== 'root') {
        if (!a.st) { a.st = 'modified'; a.membersOnly = true; a.old = o.byKey[a.key] || null; }
        a = w.byKey[a.par];
      }
    }
    w.list.forEach(function (e) { if (e.st && !e.membersOnly) bubble(e.par); });
    w.removed.forEach(function (r) { bubble(r.par); });
  }
  function W() { var w = world(state.rel); applyDiff(w, diffOn() ? state.cmp : ''); return w; }
  function visible(e) { return !!e && (!e.io || state.internal); }
  /* Content filters (the filter menu in the top bar) thin the lists on the pages; the navigator has its own filter. */
  var CF = [['dep', 'Hide deprecated'], ['exp', 'Hide experimental'], ['epic', 'Hide Epic internal']];
  function cfOn(k) { return !!state.cf[k] && (k !== 'epic' || state.internal); }
  function cfAny() { return CF.some(function (c) { return cfOn(c[0]); }); }
  function cfPass(e) {
    if (cfOn('dep') && isDeprecated(e)) return false;
    if (cfOn('exp') && isExperimental(e)) return false;
    if (cfOn('epic')) { var r = restriction(e); if (r && r.kind === 'epic') return false; }
    return true;
  }
  function shown(e) { return visible(e) && cfPass(e); }
  function contentKids(key) { return kidsOf(key).filter(cfPass); }
  function status(e) { return diffOn() ? (e.st || '') : ''; }
  function kidsOf(key) { return (W().kids[key] || []).filter(visible); }
  function attrOf(e, n) { return (e.at || []).filter(function (a) { return a.n === n; })[0]; }
  function isDeprecated(e) { return !!attrOf(e, 'deprecated'); }
  /* A module Epic did not mark deprecated, but whose visible members all are (a member module counts when the same holds
     for it). Returns the member count, or 0. Our own count, so it is never shown as an Epic mark. Memoized per world. */
  function depModuleCount(e) {
    if (!e || e.k !== 'module' || isDeprecated(e)) return 0;
    var w = W(), memo = w.depMods || (w.depMods = {});
    if (e.key in memo) return memo[e.key];
    memo[e.key] = 0;
    var ks = kidsOf(e.key);
    memo[e.key] = ks.length && ks.every(function (k) { return isDeprecated(k) || depModuleCount(k) > 0; }) ? ks.length : 0;
    return memo[e.key];
  }
  function isExperimental(e) { return !!attrOf(e, 'experimental'); }
  function ancestorsOf(key) { var out = [], e = W().byKey[key]; while (e && e.par) { out.unshift(e.par); e = W().byKey[e.par]; } return out; }
  function parentType(e) { var p = W().byKey[e.par]; return p && p.k !== 'module' && p.k !== 'root' ? p : null; }
  function attrBase(e) { return e.n.replace(/_attribute$/, ''); }

  /* names: Apple-style titles use parameter names, abridged forms use types */
  /* Type parameters: a parametric type lists them after its name, a parametric function in where clauses. */
  function splitTop(s) {
    var out = [], cur = '', d = 0;
    String(s || '').split('').forEach(function (ch) { if ('([{'.indexOf(ch) >= 0) d++; if (')]}'.indexOf(ch) >= 0) d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; });
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  /* where clauses: a list of [position, constraints] pairs, position rc (receiver), pa (parameter list), rt (return type) or dt (data type). */
  function whList(e) { return !e.wh ? [] : typeof e.wh === 'string' ? [['pa', e.wh]] : e.wh; }
  function whAt(e, pos) { return whList(e).filter(function (w) { return w[0] === pos; }).map(function (w) { return w[1]; }).join(', '); }
  function whereTokens(text) { return text ? [tk(' '), tk('where', 's-kw'), tk(' ')].concat(exprTokens(text)) : []; }
  function typeParams(e) {
    var list = [];
    if (TYPES[e.k] && e.tp) list = splitTop(e.tp);
    else if (FUNCS[e.k] || e.k === 'data' || e.k === 'var') {
      whList(e).map(function (w) { return 'where ' + w[1]; }).concat((e.pa || []).map(function (q) { return q.t; }), [e.rt]).forEach(function (x) {
        var m = /\bwhere\s+(.*)$/.exec(x || '');
        if (m) splitTop(m[1]).forEach(function (w) { if (list.indexOf(w) < 0) list.push(w); });
      });
    }
    return list.map(function (x) { var i = x.indexOf(':'); return { n: (i < 0 ? x : x.slice(0, i)).trim(), c: i < 0 ? '' : x.slice(i + 1).trim() }; });
  }
  /* Type parameters in scope on the current page: the page's own and those of its enclosing types. */
  var TPC = {};
  function setTypeParams(e) {
    TPC = {};
    var cur = e;
    while (cur) {
      if (TYPES[cur.k] || cur === e) typeParams(cur).forEach(function (x) { if (!TPC[x.n]) TPC[x.n] = { owner: cur, c: x.c }; });
      cur = W().byKey[cur.par];
    }
  }
  function tpUsed(exprs) {
    var seen = {};
    exprs.forEach(function (x) { String(x || '').replace(/@\{[^}]*\}/g, ' ').replace(/[A-Za-z_]\w*/g, function (w) { if (TPC[w]) seen[w] = 1; return w; }); });
    return Object.keys(seen);
  }
  function tpNote(exprs, self) {
    return tpUsed(exprs).map(function (n) {
      var x = TPC[n], code = '<code>' + esc(n) + '</code>';
      var a = x.owner === self ? phrase('typeparam.own', { name: code }) : phrase('typeparam.outer', { name: code, owner: '<a href="' + docHref(x.owner.key) + '"><code>' + esc(titleText(x.owner)) + '</code></a>' });
      return a.html + (x.c ? ' ' + phrase('typeparam.declared', { decl: '<code>' + esc(n + ': ' + plainType(x.c)) + '</code>' }).html : '') + (a.conf === 'inferred' ? confMark('inferred') : '');
    }).join(' ');
  }
  function titleHtml(e) { return esc(titleText(e)).replace(/([:(])(?=[^)])/g, '$1<wbr>').replace(/\?/g, '?\u2060'); }
  /* One parameter as every short signature writes it: label and type. */
  function paramText(p) { return (p.named ? '?' : '') + (p.n ? p.n + ': ' : '') + plainType(p.t); }
  function paramsText(e) { QUALIFY = collided(e); var s = '(' + (e.pa || []).map(paramText).join(', ') + ')'; QUALIFY = false; return s; }
  function titleText(e) {
    if (TYPES[e.k] && e.tp != null) return e.n + '(' + typeParams(e).map(function (x) { return x.n; }).join(', ') + ')';
    if (FUNCS[e.k]) return e.n + '(' + (e.pa || []).map(function (p) { return (p.named ? '?' : '') + (p.n || '_') + ':'; }).join('') + ')';
    if (e.k === 'attribute') return '@' + attrBase(e);
    return e.n;
  }
  /* Overloads that differ only by which module's type they take (their page key spells the module out) show
     the module qualifier the digest itself writes, (/Verse.org/SpatialMath:)vector3, on the types that share a name. */
  var QUALIFY = false;
  function collided(e) { var i = (e.key || '').indexOf('('); return i >= 0 && e.key.indexOf('/', i) >= 0; }
  function qualifier(path) { return QUALIFY && shortLabel(path) ? '(' + path.slice(0, path.lastIndexOf('/')) + ':)' : ''; }
  function plainType(expr) { return String(expr || '').replace(/@\{([^}]*)\}/g, function (_, p) { return qualifier(p) + last(p); }); }
  function navText(e) {
    if (FUNCS[e.k]) return (e.rc ? '(' + plainType(e.rc.t) + ').' : '') + e.n + paramsText(e);
    if (e.k === 'var') return 'var ' + e.n + ': ' + plainType(e.dt);
    if (e.k === 'data' || e.k === 'event') return e.n + ': ' + plainType(e.dt);
    return titleText(e);
  }
  function kindLabel(e) {
    if (e.k === 'root') return 'Digest';
    if (e.k === 'data' && parentType(e)) return 'Field';
    if (e.k === 'var' && parentType(e)) return 'Variable Field';
    if (TYPES[e.k] && e.tp) return 'Parametric ' + KINDS[e.k].label;
    if (FUNCS[e.k] && typeParams(e).length) return 'Parametric ' + KINDS[e.k].label;
    return KINDS[e.k].label;
  }

  /* ---------- access ---------- */
  function ownAccess(e) { return (e.lhs || []).filter(function (s) { return ACCESS_NAMES[s]; })[0] || null; }
  function restriction(e) {
    var cur = e;
    while (cur) {
      var a = ownAccess(cur);
      if (a === 'epic_internal') return { kind: 'epic', from: cur };
      if (a === 'internal') return { kind: 'internal', from: cur };
      cur = W().byKey[cur.par];
    }
    return e.io ? { kind: 'digest', from: e } : null;
  }
  function accessBadge(e) {
    var r = restriction(e);
    if (!r) return '';
    if (r.kind === 'epic') return '<span class="badge epic" title="Only Epic\'s own code can use this">Epic internal</span>';
    if (r.kind === 'internal') return '<span class="badge int" title="Only code in its own module can use this">Internal</span>';
    return '<span class="badge int" title="Listed in the internal digests">Internal digest</span>';
  }
  function sinceOf(e) { var cur = e; while (cur) { if (cur.since) return cur.since; cur = W().byKey[cur.par]; } return null; }

  /* ---------- semantics ---------- */
  /* Every explanation comes from the semantics file, which records each one's source and confidence. */
  function phrase(key, vars) {
    var p = (SEM.phrases || {})[key];
    if (!p) return { html: '', conf: 'inferred' };
    return { html: esc(p.text).replace(/\{(\w+)\}/g, function (_, k) { return vars && vars[k] != null ? vars[k] : ''; }), conf: p.confidence, short: p.short || '' };
  }
  function specInfo(name, pos) {
    var s = (SEM.specifiers || {})[name] || {}, short = (s.short || {})[pos] || cap(name.replace(/_/g, ' '));
    if (pos === 'type_keyword' && ACCESS_NAMES[name] && (SEM.phrases || {})['construction.' + name]) {
      var c = SEM.phrases['construction.' + name];
      return { text: c.text, conf: c.confidence, short: short };
    }
    var t = (s.positions || {})[pos] || '';
    return { text: cap(t.replace(/^On an? (type|member|class|function)[^:]*:\s*/, '')), conf: s.confidence || 'inferred', short: short };
  }
  function semSpec(name, pos) { return specInfo(name, pos).text; }
  function confMark(conf) { return conf === 'inferred' ? ' <span class="inf" title="No source states this. It is reasoned from how the digests use it.">Inferred</span>' : ''; }
  function semAttr(name) { return (SEM.attributes || {})[name] || null; }
  function attrMeaning(n) { var a = semAttr(n); return a && a.meaning ? a.meaning : ''; }
  function attrConf(n) { var a = semAttr(n); return a ? a.confidence : 'inferred'; }
  function attrClass(n) {
    var w = W(), c = (w.byShort[n] || []).concat(w.byShort[n + '_attribute'] || []).filter(function (e) { return e.k === 'attribute'; });
    return c[0] || null;
  }

  /* ---------- tokens and syntax highlighting (declarations only) ---------- */
  function shortLabel(path) {
    var same = (W().byShort[last(path)] || []).filter(visible);
    if (same.length < 2) return '';
    var segs = path.split('/');
    for (var i = 1; i < segs.length - 1; i++) {
      var seg = segs[i];
      if (same.some(function (o) { return o.p !== path && o.p.split('/')[i] !== seg; })) return seg.replace(/\.(com|org)$/, '');
    }
    return '';
  }
  function tk(t, c, x) { var o = { t: t, c: c || '' }; if (x) Object.keys(x).forEach(function (k) { o[k] = x[k]; }); return o; }
  function exprTokens(expr) {
    var out = [], re = /@\{([^}]*)\}|("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?)|([A-Za-z_]\w*)|(\s+)|([^@A-Za-z_\d"\s]+|@)/g, m;
    expr = String(expr || '');
    while ((m = re.exec(expr))) {
      if (m[1]) { var path = m[1], e = W().byKey[path], q = qualifier(path); if (q) out.push(tk(q, 's-cm')); out.push(tk(last(path), 's-ty', { h: e && visible(e) ? docHref(path) : null, title: path, dis: shortLabel(path) })); }
      else if (m[2]) out.push(tk(m[2], 's-str'));
      else if (m[3]) out.push(tk(codeNum(m[3]), 's-num'));
      else if (m[4] && TPC[m[4]]) { var tpx = TPC[m[4]]; out.push(tk(m[4], 's-ty s-tp', { h: docHref(tpx.owner.key), title: 'Type parameter of ' + titleText(tpx.owner) + (tpx.c ? ': ' + m[4] + ': ' + plainType(tpx.c) : '') })); }
      else if (m[4]) out.push(tk(m[4], BUILTIN[m[4]] ? 's-ty' : KEYWORDS[m[4]] ? 's-kw' : ''));
      else out.push(tk(m[5] || m[6]));
    }
    return out;
  }
  /* Specifiers get their own colors by family, apart from keywords: access, effects, and everything else. */
  var SPEC_EFFECTS = { transacts: 1, computes: 1, reads: 1, writes: 1, allocates: 1, decides: 1, suspends: 1, converges: 1, predicts: 1, varies: 1, no_rollback: 1 };
  function specClass(name) { return ACCESS_NAMES[name] ? 's-acc' : SPEC_EFFECTS[name] ? 's-fx' : 's-sp'; }
  function specTok(name, pos) { return tk('<' + name + '>', specClass(name) + ' s-spec', { title: semSpec(name, pos) }); }
  function attrTokens(a) {
    var t = [tk('@' + a.n, 's-at', { title: attrMeaning(a.n) })];
    if (a.a) t = t.concat([tk('(')], exprTokens(a.a), [tk(')')]);
    var keys = Object.keys(a.f || {});
    if (keys.length) {
      t.push(tk(' { '));
      keys.forEach(function (k, i) { if (i) t.push(tk('; ')); t.push(tk(k)); t.push(tk(' := ')); t = t.concat(exprTokens(a.f[k])); });
      t.push(tk(' }'));
    }
    return t;
  }
  function declAttrs(e) { return (e.at || []).filter(function (a) { return !SHOWN_IN_HERO[a.n] && !ENGINE_ATTRS[a.n] && !/^attribscope_/.test(a.n); }); }
  /* ---------- declaration wrapping ----------
     A port of the house style the uefn repository's digests are written in (verse_digests/wrap.py):
     - A line that fits stays as it is.
     - Breaks happen only after an opening bracket and after a separator. Each item of the broken list
       goes on its own line two spaces deeper, and the closing bracket returns to the line's indentation,
       followed by the rest of the line. Separators stay exactly as written.
     - The list broken first is a class parent list, then the parameter list after the declared name
       (or an attribute's braces), then other lists, widest first, and a type literal only when nothing
       else can break. Qualifiers, strings, specifiers, empty brackets, '[...]' and where clauses never break.
     - The smallest change wins: one list broken with flat items if that fits, otherwise the first list
       broken and every part laid out the same way again.
     - A list whose only item is another list (tuple(...), (...) where ...) opens and closes with it.
     - A list holding inline attributes always breaks, each attribute on its own line above its item.
     - When no layout keeps every line within the limit, the line stays as it is.
     The width is the number of characters the declaration box holds, at most the house limit of 120. */
  var HouseWrap = (function () {
    var SPECIAL = ' \t"\'()[]{},;:<', PAIRS = { '(': ')', '[': ']', '{': '}' }, TYPE_KINDS = { 'class': 1, struct: 1, 'interface': 1 };
    var QUAL = /^\((?:\/[^()\s]*|[A-Za-z_]\w*):\)/, SPEC = /^<[A-Za-z_]\w*(?:\s*\{[^{}]*\})?>/;
    function T(kind, text) { return { kind: kind, text: text }; }
    function tokenize(text) {
      var out = [], i = 0, n = text.length, m, end;
      while (i < n) {
        var c = text[i];
        if (c === ' ' || c === '\t') { end = i; while (end < n && (text[end] === ' ' || text[end] === '\t')) end++; out.push(T('space', text.slice(i, end))); }
        else if (c === '"' || c === "'") { end = i + 1; while (end < n && text[end] !== c) end += text[end] === '\\' ? 2 : 1; end = Math.min(end + 1, n); out.push(T('string', text.slice(i, end))); }
        else if (c === '(' && (m = QUAL.exec(text.slice(i)))) { end = i + m[0].length; out.push(T('qualifier', m[0])); }
        else if ('([{'.indexOf(c) >= 0) { end = i + 1; out.push(T('open', c)); }
        else if (')]}'.indexOf(c) >= 0) { end = i + 1; out.push(T('close', c)); }
        else if (c === ',') { end = i + 1; out.push(T('comma', c)); }
        else if (c === ';') { end = i + 1; out.push(T('semicolon', c)); }
        else if (c === ':') { end = text.substr(i, 2) === ':=' ? i + 2 : i + 1; out.push(T(end === i + 2 ? 'define' : 'colon', text.slice(i, end))); }
        else if (c === '<' && out.length && /^(word|string|specifier|close)$/.test(out[out.length - 1].kind) && (m = SPEC.exec(text.slice(i)))) { end = i + m[0].length; out.push(T('specifier', m[0])); }
        else {
          end = i + 1;
          while (end < n && SPECIAL.indexOf(text[end]) < 0) end++;
          if (out.length && out[out.length - 1].kind === 'word' && c === '<') { out[out.length - 1] = T('word', out[out.length - 1].text + text.slice(i, end)); i = end; continue; }
          out.push(T('word', text.slice(i, end)));
        }
        i = end;
      }
      return out;
    }
    function textOf(nodes) { return nodes.map(function (x) { return x.text; }).join(''); }
    function isTok(x) { return !x.group; }
    function trim(nodes) {
      var s = 0, e = nodes.length;
      while (s < e && isTok(nodes[s]) && nodes[s].kind === 'space') s++;
      while (e > s && isTok(nodes[e - 1]) && nodes[e - 1].kind === 'space') e--;
      return nodes.slice(s, e);
    }
    function makeGroup(open, close, inner) {
      var g = { group: true, open: open, close: close, items: [], separators: [], trailing: '', text: '', typeLiteral: false, closed: true };
      var seps = open === '{' ? { comma: 1, semicolon: 1 } : { comma: 1 }, cur = [], afterWhere = false;
      inner.forEach(function (x) {
        if (isTok(x) && seps[x.kind] && !afterWhere) { g.items.push(trim(cur)); g.separators.push(x.text); cur = []; return; }
        if (isTok(x) && x.kind === 'word' && x.text === 'where') afterWhere = true;
        cur.push(x);
      });
      var lastItem = trim(cur);
      if (lastItem.length) g.items.push(lastItem);
      else if (g.separators.length) g.trailing = g.separators.pop();
      return g;
    }
    function build(tokens, start, close) {
      var nodes = [], i = start;
      while (i < tokens.length) {
        var t = tokens[i];
        if (t.kind === 'close' && t.text === close) return [nodes, i + 1, true];
        if (t.kind === 'open') {
          var r = build(tokens, i + 1, PAIRS[t.text]), g = makeGroup(t.text, PAIRS[t.text], r[0]);
          g.text = textOf(tokens.slice(i, r[1]));
          g.closed = r[2];
          var prev = trim(nodes);
          g.typeLiteral = t.text === '{' && prev.length > 0 && /type$/.test(prev[prev.length - 1].text || '');
          nodes.push(g);
          i = r[1];
          continue;
        }
        nodes.push(t);
        i++;
      }
      return [nodes, i, false];
    }
    function isAttribute(item) { return item.length > 0 && isTok(item[0]) && item[0].kind === 'word' && item[0].text.charAt(0) === '@'; }
    function needsBreak(nodes) {
      return nodes.some(function (x) { return x.group && (x.items.some(isAttribute) || x.items.some(needsBreak)); });
    }
    function previous(nodes, i) { i--; while (i >= 0 && isTok(nodes[i]) && nodes[i].kind === 'specifier') i--; return i >= 0 ? nodes[i] : null; }
    function isParentList(nodes, i) { var p = previous(nodes, i); return !!p && isTok(p) && p.kind === 'word' && !!TYPE_KINDS[p.text]; }
    function followsName(nodes, i) { var p = previous(nodes, i); return !!p && isTok(p) && (p.kind === 'word' || p.kind === 'string'); }
    function breakable(g) { return g.items.length > 0 && g.closed && g.open !== '[' && g.items.every(function (x) { return x.length > 0; }); }
    function candidates(nodes) {
      var ranked = [], primarySeen = false, attrLine = isAttribute(nodes);
      for (var i = 0; i < nodes.length; i++) {
        var x = nodes[i];
        if (isTok(x) && x.kind === 'word' && x.text === 'where') break;
        if (!x.group) continue;
        var isPrimary = false;
        if (attrLine) { isPrimary = x.open === '{' && !primarySeen; primarySeen = primarySeen || isPrimary; }
        else if (!primarySeen && x.open === '(' && followsName(nodes, i) && !isParentList(nodes, i)) { primarySeen = isPrimary = true; }
        if (!breakable(x)) continue;
        var rank = x.items.some(isAttribute) ? 0 : isParentList(nodes, i) ? 1 : x.typeLiteral ? 4 : isPrimary ? 2 : 3;
        ranked.push([rank, rank === 3 ? -x.text.length : 0, i]);
      }
      ranked.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; });
      return ranked.map(function (r) { return r[2]; });
    }
    function hug(g, parentList) {
      if (parentList || g.open !== '(' || g.items.length !== 1 || g.trailing) return null;
      var item = g.items[0];
      for (var k = 0; k < item.length; k++) {
        var x = item[k];
        if (x.group && x.open === '[') continue;
        if (x.group) {
          if (x.open !== '(' || !breakable(x)) return null;
          var rest = item.slice(k + 1), restText = textOf(rest).trim();
          if (restText && restText.indexOf('where ') !== 0) return null;
          return [item.slice(0, k), x, rest.length ? [T('word', textOf(rest))] : []];
        }
        if (!(isTok(x) && (x.kind === 'word' || x.kind === 'specifier' || x.kind === 'qualifier'))) return null;
      }
      return null;
    }
    function chunks(item) {
      var out = [], rest = item;
      while (isAttribute(rest)) {
        var end = 1;
        if (end < rest.length && rest[end].group && rest[end].open === '(') end++;
        var probe = end;
        while (probe < rest.length && isTok(rest[probe]) && rest[probe].kind === 'space') probe++;
        if (probe < rest.length && rest[probe].group && rest[probe].open === '{') end = probe + 1;
        out.push(rest.slice(0, end));
        rest = rest.slice(end);
        while (rest.length && isTok(rest[0]) && rest[0].kind === 'space') rest = rest.slice(1);
      }
      if (rest.length) out.push(rest);
      return out;
    }
    function pad(n) { return new Array(n + 1).join(' '); }
    function part(nodes, indent, reserve, deep, W) {
      if (deep) return layout(nodes, indent, reserve, W);
      if (needsBreak(nodes)) return null;
      return [pad(indent) + textOf(nodes)];
    }
    function brk(nodes, i, indent, reserve, deep, W) {
      var g = nodes[i], opener = [T('open', g.open)], closer = [T('close', g.close)], items = g.items, seps = g.separators, trailing = g.trailing;
      var h = hug(g, isParentList(nodes, i));
      if (h) {
        opener = [T('open', g.open)].concat(h[0], [T('open', h[1].open)]);
        closer = [T('close', h[1].close)].concat(h[2], [T('close', g.close)]);
        items = h[1].items; seps = h[1].separators; trailing = h[1].trailing;
      }
      var lines = part(nodes.slice(0, i).concat(opener), indent, 0, deep, W);
      if (!lines) return null;
      for (var p = 0; p < items.length; p++) {
        var sep = p < seps.length ? seps[p] : trailing, ch = chunks(items[p]);
        for (var c = 0; c < ch.length; c++) {
          var lastC = c === ch.length - 1, pt = part(ch[c], indent + 2, lastC ? sep.length : 0, deep, W);
          if (!pt) return null;
          if (lastC) pt[pt.length - 1] += sep;
          lines = lines.concat(pt);
        }
      }
      var tail = part(closer.concat(nodes.slice(i + 1)), indent, reserve, deep, W);
      return tail ? lines.concat(tail) : null;
    }
    function fits(lines, reserve, W) {
      for (var k = 0; k < lines.length - 1; k++) if (lines[k].length > W) return false;
      return lines[lines.length - 1].length + reserve <= W;
    }
    function layout(nodes, indent, reserve, W) {
      var flat = pad(indent) + textOf(nodes);
      if (!needsBreak(nodes) && flat.length + reserve <= W) return [flat];
      var cands = candidates(nodes), lines;
      for (var k = 0; k < cands.length; k++) {
        lines = brk(nodes, cands[k], indent, reserve, false, W);
        if (lines && fits(lines, reserve, W)) return lines;
      }
      if (cands.length) {
        lines = brk(nodes, cands[0], indent, reserve, true, W);
        if (lines && fits(lines, reserve, W)) return lines;
      }
      return null;
    }
    /* A box narrower than the house limit tries the next wider limits, so a declaration that cannot fit a
       phone still gets the house layout and scrolls sideways, instead of staying one long line. */
    return function (text, width) {
      var nodes = build(tokenize(text), 0, null)[0];
      for (var w = Math.min(width, 120); ; w = Math.min(w + 8, 120)) {
        var lines = layout(nodes, 0, 0, w);
        if (lines) return lines;
        if (w >= 120) return [text];
      }
    };
  })();
  /* Lay out a run of display tokens (one declaration line) with the house wrapping. Breaks only fall
     where the flat text has a separator space or a bracket, so tokens are split there and the spaces
     that a break replaces are dropped. */
  function wrapTokens(tokens, width) {
    var flat = tokens.map(function (x) { return x.t; }).join(''), lines = HouseWrap(flat, width);
    if (lines.length < 2) return tokens;
    var wrapped = lines.join('\n'), breaks = {}, i = 0, j = 0;
    while (j < wrapped.length) {
      if (wrapped[j] === '\n') {
        j++; var ind = 0; while (wrapped[j] === ' ') { ind++; j++; }
        while (flat[i] === ' ') i++;
        breaks[i] = ind;
        continue;
      }
      if (wrapped[j] !== flat[i]) return tokens;
      i++; j++;
    }
    var out = [], pos = 0, skip = false;
    tokens.forEach(function (x) {
      var text = x.t, start = pos, seg = '';
      pos += text.length;
      for (var k = 0; k < text.length; k++) {
        var at = start + k;
        if (breaks[at] != null) {
          if (seg) out.push(Object.assign({}, x, { t: seg }));
          seg = '';
          out.push(tk('\n'));
          if (breaks[at]) out.push(tk(new Array(breaks[at] + 1).join(' ')));
          skip = false;
        }
        var nextBreak = false;
        for (var q = at; q < flat.length && flat[q] === ' '; q++) if (breaks[q + 1] != null) { nextBreak = true; break; }
        if (text[k] === ' ' && nextBreak) continue;
        seg += text[k];
      }
      if (seg) out.push(Object.assign({}, x, { t: seg }));
    });
    return out;
  }
  function declTokens(e) {
    QUALIFY = collided(e);
    try { return declTokensOf(e); } finally { QUALIFY = false; }
  }
  function declTokensOf(e) {
    var t = [], push = function (x) { t = t.concat(x); };
    declAttrs(e).forEach(function (a) { push(attrTokens(a)); t.push(tk('\n')); });
    var lhs = function () { (e.lhs || []).forEach(function (s) { t.push(specTok(s, 'definition')); }); };
    var name = tk(e.n, TYPES[e.k] && e.k !== 'module' ? 's-id s-idt' : 's-id');
    var k = e.k;
    if (k === 'var') { t.push(tk('var', 's-kw')); (e['var'] || []).forEach(function (s) { t.push(specTok(s, 'var')); }); t.push(tk(' ')); t.push(name); lhs(); t.push(tk(': ')); push(exprTokens(e.dt)); push(whereTokens(whAt(e, 'dt'))); }
    else if (k === 'data' || k === 'event') { t.push(name); lhs(); t.push(tk(': ')); push(exprTokens(e.dt)); push(whereTokens(whAt(e, 'dt'))); }
    else if (k === 'case') { var en = W().byKey[e.par]; if (en) { t.push(tk(en.n, 's-ty', { h: docHref(en.key) })); t.push(tk('.')); } t.push(name); }
    else if (k === 'module') { t.push(name); lhs(); t.push(tk(' := ')); t.push(tk('module', 's-kw')); }
    else if (k === 'typealias') { t.push(name); lhs(); if (e.tp != null) { t.push(tk('(')); push(exprTokens(e.tp)); t.push(tk(')')); } t.push(tk(' := ')); push(exprTokens(e.ex)); }
    else if (TYPES[k]) {
      t.push(name); lhs(); if (e.tp != null) { t.push(tk('(')); push(exprTokens(e.tp)); t.push(tk(')')); } t.push(tk(' := ')); t.push(tk(k === 'attribute' ? 'class' : k, 's-kw'));
      (e.rhs || []).forEach(function (s) { t.push(specTok(s, 'type_keyword')); });
      if (e.pr && e.pr.length) { t.push(tk('(')); e.pr.forEach(function (p, i) { if (i) t.push(tk(', ')); push(exprTokens(p)); }); t.push(tk(')')); }
    } else {
      if (e.rc) { t.push(tk('(')); t.push(tk(e.rc.n)); t.push(tk(': ')); push(exprTokens(e.rc.t)); push(whereTokens(whAt(e, 'rc'))); t.push(tk(').')); }
      t.push(name); lhs();
      var ps = (e.pa || []).map(function (p) {
        var pt = [];
        if (p.named) pt.push(tk('?'));
        if (p.n) { pt.push(tk(p.n)); pt.push(tk(': ')); }
        pt = pt.concat(exprTokens(p.t));
        if (p.def) { pt.push(tk(' = ')); pt = pt.concat(exprTokens(p.def)); }
        else if (p.opt) { pt.push(tk(' = ')); pt.push(tk('external', 's-kw')); pt.push(tk(' {}')); }
        return pt;
      });
      t.push(tk('('));
      ps.forEach(function (p, i) { if (i) t.push(tk(', ')); push(p); });
      push(whereTokens(whAt(e, 'pa')));
      t.push(tk(')'));
      (e.ef || []).forEach(function (s) { t.push(specTok(s, 'effect')); });
      if (e.rt) { t.push(tk(': ')); push(exprTokens(e.rt)); push(whereTokens(whAt(e, 'rt'))); }
    }
    return t;
  }
  function tokHtml(x) {
    if (x.t === '\n') return '\n';
    var cls = x.c + (x.mark ? ' ' + x.mark : ''), title = x.title ? ' title="' + esc(x.title) + '"' : '';
    var body = esc(x.t);
    var h = x.h ? '<a class="' + cls + '" href="' + x.h + '"' + title + '>' + body + '</a>' : (cls.trim() || title ? '<span class="' + cls + '"' + title + '>' + body + '</span>' : body);
    return h; /* an ambiguous type name is told apart by its full path in the tooltip */
  }
  /* A run of changed tokens is drawn as one highlight: the spaces between two tokens of the same change are part of it,
     so a changed phrase reads as one marked phrase instead of a row of separate word highlights. Runs stop at line breaks. */
  function tokensHtml(tokens) {
    var out = '', i = 0, n = tokens.length;
    function blank(x) { return x.t !== '\n' && !x.mark && !x.t.trim(); }
    while (i < n) {
      var m = tokens[i].mark;
      if (!m) { out += tokHtml(tokens[i]); i++; continue; }
      var j = i + 1;
      while (j < n) {
        if (tokens[j].mark === m) { j++; continue; }
        var k = j;
        while (k < n && blank(tokens[k])) k++;
        if (k > j && k < n && tokens[k].mark === m) { j = k; continue; }
        break;
      }
      var run = tokens.slice(i, j).map(function (x) { return x.mark ? Object.assign({}, x, { mark: '' }) : x; });
      var lead = /^\s*/.exec(run[0].t)[0], tail = /\s*$/.exec(run[run.length - 1].t)[0];   /* spaces at the edges stay outside */
      if (lead) run[0] = Object.assign({}, run[0], { t: run[0].t.slice(lead.length) });
      if (tail) run[run.length - 1] = Object.assign({}, run[run.length - 1], { t: run[run.length - 1].t.slice(0, run[run.length - 1].t.length - tail.length) });
      out += esc(lead) + '<span class="' + m + '">' + run.map(tokHtml).join('') + '</span>' + esc(tail);
      i = j;
    }
    return out;
  }
  /* Declarations are written as single lines; layoutDecls() wraps them to the width of their box after the page renders. */
  var DECLS = [];
  function linesHtml(tokens) { return tokensHtml(tokens).split('\n').map(function (l) { return '<span class="ln">' + (l || ' ') + '</span>'; }).join(''); }
  function declHtml(tokens, cls, label) {
    var id = DECLS.push(tokens) - 1;
    return '<div class="decl' + (cls ? ' ' + cls : '') + '">' + (label ? '<span class="lbl">' + esc(label) + '</span>' : '') + '<pre data-decl="' + id + '">' + linesHtml(tokens) + '</pre></div>';
  }
  function layoutDecls() {
    var pres = document.querySelectorAll('pre[data-decl]');
    if (!pres.length) return;
    var probe = document.createElement('span');
    probe.textContent = '0000000000';
    pres[0].appendChild(probe);
    var cw = probe.getBoundingClientRect().width / 10;
    probe.parentNode.removeChild(probe);
    if (!cw) return;
    Array.prototype.forEach.call(pres, function (pre) {
      var width = Math.max(24, Math.floor(pre.clientWidth / cw));
      if (pre.getAttribute('data-w') === String(width)) return;
      pre.setAttribute('data-w', width);
      var lines = [[]], out = [];
      (DECLS[pre.getAttribute('data-decl')] || []).forEach(function (x) { if (x.t === '\n') lines.push([]); else lines[lines.length - 1].push(x); });
      lines.forEach(function (l, i) { if (i) out.push(tk('\n')); out = out.concat(wrapTokens(l, width)); });
      pre.innerHTML = linesHtml(out);
    });
  }
  function exprHtml(expr) { return tokensHtml(exprTokens(expr)); }
  /* token diff, like the reference's Current and Previous listings */
  /* Marks the tokens that differ between the current (a) and previous (b) declaration. An unchanged stretch caught
     between two changes and no longer than the smaller of them (a colon, a comma, a short name) is marked too, so a change
     reads as one marked phrase on each side instead of alternating tokens. Line breaks are never folded in. */
  function markDiff(a, b) {
    var A = a.map(function (x) { return x.t; }), B = b.map(function (x) { return x.t; }), n = A.length, m = B.length, L = [], i, j;
    for (i = 0; i <= n; i++) { L.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var runs = [], run = null; i = 0; j = 0;
    function put(eq, ai, bj) {
      if (!run || run.eq !== eq) { run = { eq: eq, a: [], b: [] }; runs.push(run); }
      if (ai != null) run.a.push(ai); if (bj != null) run.b.push(bj);
    }
    while (i < n && j < m) { if (A[i] === B[j]) { put(true, i, j); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) put(false, i++, null); else put(false, null, j++); }
    while (i < n) put(false, i++, null);
    while (j < m) put(false, null, j++);
    var len = function (idx, toks) { return idx.reduce(function (s, k) { return s + toks[k].t.trim().length; }, 0); };
    var size = function (r) { return Math.max(len(r.a, a), len(r.b, b)); };
    for (var k = 1; k + 1 < runs.length; k++) {
      var r = runs[k];
      if (!r.eq || runs[k - 1].eq || runs[k + 1].eq || r.a.some(function (x) { return a[x].t === '\n'; })) continue;
      if (len(r.a, a) <= Math.min(size(runs[k - 1]), size(runs[k + 1]))) {
        var p = runs[k - 1], q = runs[k + 1];
        runs.splice(k - 1, 3, { eq: false, a: p.a.concat(r.a, q.a), b: p.b.concat(r.b, q.b) });
        k = Math.max(0, k - 2);
      }
    }
    runs.forEach(function (r2) {
      if (r2.eq) return;
      r2.a.forEach(function (x) { if (a[x].t.trim() && a[x].t !== '\n') a[x].mark = 't-add'; });
      r2.b.forEach(function (x) { if (b[x].t.trim() && b[x].t !== '\n') b[x].mark = 't-del'; });
    });
  }
  function oldView(e) { var o = Object.assign({}, e); Object.keys(e.old || {}).forEach(function (k) { o[k] = e.old[k]; }); return o; }

  /* abridged declarations (topics, relationships): identifier in link color, the rest secondary */
  function abridged(e, opts) {
    opts = opts || {};
    var id = '<span class="tid">' + esc(titleText(e)) + '</span>', pre = '', post = '';
    var g = function (s) { return esc(s); };
    if (e.k === 'module') pre = 'module ';
    else if (e.k === 'attribute') pre = '';
    else if (TYPES[e.k]) pre = (e.k === 'typealias' ? 'type' : e.k) + ' ';
    else if (FUNCS[e.k]) {
      id = '<span class="tid">' + esc(e.n) + '</span>';
      pre = e.rc ? '(' + plainType(e.rc.t) + ').' : '';
      post = paramsText(e) + (e.ef || []).map(function (s) { return '<' + s + '>'; }).join('') + (e.rt && e.rt !== 'void' ? ': ' + plainType(e.rt) : '');
    } else if (e.k === 'var') { pre = 'var '; post = ': ' + plainType(e.dt); }
    else if (e.k === 'data' || e.k === 'event') post = ': ' + plainType(e.dt);
    var inner = g(pre) + id + g(post);
    if (opts.gone) return '<a class="tt" href="' + goneHref(e) + '" title="Removed in ' + esc(state.rel.slice(1)) + '. Opens its ' + esc(state.cmp.slice(1)) + ' page.">' + inner + '</a>';
    return opts.nolink ? '<span class="tt">' + inner + '</span>' : '<a class="tt" href="' + docHref(e.key) + '">' + inner + '</a>';
  }

  /* ---------- doc comments: render and link ---------- */
  function memberOf(type, name, depth) {
    if (!type || depth > 8) return null;
    var hit = (W().kids[type.key] || []).filter(function (x) { return x.n === name && visible(x); })[0];
    if (hit) return hit;
    var pr = (type.pr || []).map(refPath).filter(Boolean);
    for (var i = 0; i < pr.length; i++) { var r = memberOf(W().byKey[pr[i]], name, depth + 1); if (r) return r; }
    return null;
  }
  function typeNamed(name, ctx) {
    var c = (W().byShort[name] || []).filter(visible);
    if (!c.length) return null;
    if (c.length === 1) return c[0];
    var best = null, bl = -1;
    c.forEach(function (e) { var n = 0; while (n < e.p.length && n < ctx.length && e.p[n] === ctx[n]) n++; if (n > bl) { bl = n; best = e; } });
    return best;
  }
  function resolveMention(text, e) {
    var t = text.replace(/\(.*\)$/, '');
    if (/^\/(Verse\.org|Fortnite\.com|UnrealEngine\.com)/.test(t)) return W().byKey[t] || null;
    var ctxType = TYPES[e.k] ? e : parentType(e);
    var dot = t.split('.');
    if (dot.length === 2) { var ty = typeNamed(dot[0], e.p); return ty ? memberOf(ty, dot[1], 0) || ty : null; }
    var ty2 = typeNamed(t, e.p);
    if (ty2) return ty2;
    if (ctxType) { var m = memberOf(ctxType, t, 0); if (m) return m; }
    return (W().kids[e.par] || []).filter(function (x) { return x.n === t && visible(x); })[0] || null;
  }
  function codeLink(code, e) {
    var r = resolveMention(code, e);
    return r && r.key !== e.key ? '<a href="' + docHref(r.key) + '"><code>' + esc(code) + '</code></a>' : '<code>' + esc(code) + '</code>';
  }
  var AUTO = /(\/(?:Verse\.org|Fortnite\.com|UnrealEngine\.com)(?:\/[A-Za-z_]\w*)*)|\b([a-z][a-z0-9]*(?:_[a-z0-9]+)+\.[A-Z]\w*)\b|\b([a-z][a-z0-9]*(?:_[a-z0-9]+)+)\b|\b([A-Z][a-z0-9]+(?:[A-Z][a-z0-9]*)+)\b|(https?:\/\/[^\s)]+)/g;
  function autolink(text, e) {
    var out = '', i = 0, m;
    AUTO.lastIndex = 0;
    while ((m = AUTO.exec(text))) {
      out += esc(text.slice(i, m.index));
      var tok = m[0], html = null;
      if (m[5]) html = '<a href="' + esc(tok) + '" target="_blank" rel="noreferrer noopener">' + esc(tok) + '</a>';
      else {
        var r = resolveMention(tok, e);
        if (r && r.key !== e.key) html = '<a href="' + docHref(r.key) + '"><code>' + esc(tok) + '</code></a>';
        else if (m[1] || m[2] || (r && r.key === e.key)) html = '<code>' + esc(tok) + '</code>';
      }
      out += html || esc(tok);
      i = m.index + tok.length;
    }
    return out + esc(text.slice(i));
  }
  function codeSpanOk(s) { return !!s && !/^\s|\s$/.test(s) && !/[.!?]\s+[A-Z]/.test(s) && s.length <= 120; }
  function emphasis(html) { return html.replace(/(^|[\s(])\*([^*\s<>][^*<>]*?)\*(?=[\s.,;:)!?]|$)/g, '$1<em>$2</em>'); }
  /* Epic's comments sometimes quote code in single quotes ('GetPlayerInput', '/Verse.org/Input', 'false'). Those become code
     spans; quoted UI labels, messages and plain words ('Max Hiding Time', 'stack') keep their quotes. Apostrophes inside
     words never match. */
  function knownName(q, e) {
    var w = W();
    if (!w.names) { w.names = {}; w.list.forEach(function (x) { w.names[x.n] = 1; (x.pa || []).forEach(function (pa) { w.names[pa.n] = 1; }); }); }
    return !!w.names[q] || !!(e && (e.pa || []).some(function (pa) { return pa.n === q; }));
  }
  function codeQuote(q, e) {
    if (/^\/[\w.\/]+$/.test(q) || /^-?\d+(\.\d+)?$/.test(q) || /^(true|false)$/.test(q) || /^<\w+>$/.test(q)) return true;
    if (/^[A-Za-z_]\w*\([^()]*\)(:\w+)?$/.test(q)) return true;
    return /^[A-Za-z_][\w.]*(\(\))?$/.test(q) && (/[_.]|[a-z][A-Z]|\(\)/.test(q) || knownName(q, e));
  }
  function quotedCode(part, e) {
    part = part.replace(/(^|[\s(])<(suspends|decides|predicts|transacts|reads|writes|allocates|computes|converges|no_rollback)>(?=$|[\s).,;:!?])/g, '$1`<$2>`');
    return part.replace(/(^|[\s(\[{,;:"])'([^'\n]{1,80}?)'(?=$|[\s)\]},.;:!?"\/])/g, function (m, pre, q) { return codeQuote(q, e) ? pre + '`' + q + '`' : m; });
  }
  function inline(text, e) {
    /* A Verse definition written into a sentence without backticks (`x := class(y)`) is shown as code. */
    var s = String(text).split('`').map(function (part, k) { return k % 2 ? part : quotedCode(part, e).replace(/\b[A-Za-z_]\w*(?:<\w+>)*\s*:=\s*(?:class|struct|interface|enum|module)(?:<\w+>)*(?:\([^()]*\))?/g, '`$&`'); }).join('`'), out = '', plain = '', i = 0;
    while (i < s.length) {
      var a = s.indexOf('`', i);
      if (a < 0) { plain += s.slice(i); break; }
      var b = s.indexOf('`', a + 1);
      plain += s.slice(i, a);
      if (b >= 0 && codeSpanOk(s.slice(a + 1, b))) { out += emphasis(autolink(plain, e)) + codeLink(s.slice(a + 1, b), e); plain = ''; i = b + 1; }
      else i = a + 1;
    }
    return out + emphasis(autolink(plain, e));
  }
  /* An indented doc line that reads like Verse rather than prose. */
  function codeLike(s) {
    if (/`/.test(s) || /^[-*]\s/.test(s)) return false;
    if (/[.!?]$/.test(s) && s.split(/\s+/).length > 6) return false;
    return /:=|->|\{\}\s*$|^[A-Za-z_][\w.]*\(.*\)\s*(<\w+>)*\s*$|^[A-Za-z_]\w*\s*:\s*[\[\]?A-Za-z_]/.test(s);
  }
  /* Light Verse highlighting for doc samples; names of known types link to their pages. */
  var SAMPLE_KW = { module: 1, 'class': 1, struct: 1, 'interface': 1, 'enum': 1, union: 1, 'var': 1, 'set': 1, 'if': 1, 'else': 1, 'then': 1, 'for': 1, loop: 1, block: 1, 'return': 1, using: 1, external: 1, where: 1, spawn: 1, sync: 1, race: 1, rush: 1, branch: 1, defer: 1, not: 1, and: 1, or: 1, 'true': 1, 'false': 1, 'break': 1, option: 1, array: 1, map: 1, tuple: 1 };
  /* Doc samples are copied from comments as written; bring braces in line with the house style:
     one space between a closing parenthesis or a type keyword (with its specifiers) and an opening brace.
     Archetypes such as option{X} and vector3{...} stay tight. Strings and comments are left alone. */
  function houseStyle(code) {
    return code.split(/("(?:[^"\\]|\\.)*"|#.*$)/m).map(function (part, i) {
      if (i % 2) return part;
      /* House spacing: spaces around :=, one after every other colon
         except before ) or a line end, one after every comma, and one before a block's opening brace. */
      return part.replace(/(\S)[ \t]*:=[ \t]*(?=\S)/g, '$1 := ').replace(/:(?!=)(?=[^\s)])/g, ': ').replace(/,(?=\S)/g, ', ')
        .replace(/([^\s({])(?=\{)/g, '$1 ').replace(/\{(?=[^\s}])/g, '{ ').replace(/([^\s{])(?=\})/g, '$1 ');
    }).join('');
  }
  /* House block style for doc samples: Epic writes colon-and-indent blocks indented by four; the project writes braces
     indented by two (`if (X) {`, `} else {`, `F(): t = {`). A line ending in `:` or `=` whose next code line is deeper
     opens a block, which closes before the first line that is not deeper than its opener. Existing braces are kept,
     every line is re-indented two spaces per level, and continuation lines keep half their extra indentation. */
  function codePart(line) {
    var q = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (q && c === '\\') { i++; continue; }
      if (c === '"') q = !q; else if (!q && c === '#' && line[i - 1] !== '<') return line.slice(0, i);
    }
    return line;
  }
  function blockStyle(code) {
    var lines = code.split('\n'), out = [], stack = [], root = { child: null };
    function ind(l) { return /^ */.exec(l)[0].length; }
    function pad(n) { return new Array(n + 1).join('  '); }
    function nextCode(i) { for (var j = i + 1; j < lines.length; j++) if (lines[j].trim() && !/^\s*#/.test(lines[j])) return j; return -1; }
    function closeBlocks(oi) {
      var at = -1;
      while (stack.length && !stack[stack.length - 1].brace && oi <= stack[stack.length - 1].oi) {
        stack.pop();
        var k = out.length; while (k > 0 && !out[k - 1].trim()) k--;
        out.splice(k, 0, pad(stack.length) + '}'); at = k;
      }
      return at;
    }
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i].replace(/\s+$/, ''), s = raw.trim(), oi = ind(raw);
      if (!s) { out.push(''); continue; }
      var closedAt = closeBlocks(oi), cp = codePart(s).replace(/\s+$/, '');
      if (/^\}/.test(cp) && stack.length && stack[stack.length - 1].brace) stack.pop();
      var frame = stack.length ? stack[stack.length - 1] : root;
      if (frame.child == null) frame.child = oi;
      var lead = pad(stack.length) + new Array(Math.max(0, Math.round((oi - frame.child) / 2)) + 1).join(' ');
      var n = /^#/.test(s) ? -1 : nextCode(i), opener = n >= 0 && ind(lines[n]) > oi && /[^:<>=!]:$|[^:<>=!]=$/.test(cp);
      var text = opener ? cp.slice(0, -1).replace(/\s+$/, '') + (cp.slice(-1) === '=' ? ' = {' : ' {') + s.slice(cp.length) : s;
      if (closedAt >= 0 && closedAt === out.length - 1 && /^(else|then)\b/.test(s)) out[closedAt] = out[closedAt] + ' ' + text;
      else out.push(lead + text);
      if (opener) { stack.push({ oi: oi, brace: false, child: null }); continue; }
      var delta = (cp.match(/\{/g) || []).length - (cp.match(/\}/g) || []).length + (/^\}/.test(cp) ? 1 : 0);
      for (var d = 0; d < delta; d++) stack.push({ oi: oi, brace: true, child: null });
      for (; d < 0; d++) if (stack.length && stack[stack.length - 1].brace) stack.pop();
    }
    closeBlocks(-1);
    while (out.length && !out[out.length - 1].trim()) out.pop();
    return out.join('\n');
  }
  /* Only blocks that read as Verse get the house layout; doc comments also indent prose, tables and diagrams. */
  function isVerse(code) { return code.split('\n').some(function (l) { return /:=|[{}]|[)>]\s*:\s*[\w\[?]|=\s*$/.test(codePart(l)); }); }
  function sampleHtml(code) {
    if (isVerse(code)) code = houseStyle(blockStyle(code));
    var re = /(#.*$)|("(?:[^"\\]|\\.)*")|(<[A-Za-z_]\w*>)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([^#"<A-Za-z_\d]+|<|\d)/gm, m, out = '';
    while ((m = re.exec(code))) {
      if (m[1]) out += '<span class="s-cm">' + esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="s-str">' + esc(m[2]) + '</span>';
      else if (m[3]) out += '<span class="' + specClass(m[3].slice(1, -1)) + '">' + esc(m[3]) + '</span>';
      else if (m[4]) out += '<span class="s-num">' + esc(m[4]) + '</span>';
      else if (m[5]) {
        var w = m[5], hits = (W().byShort[w] || []).filter(visible);
        if (SAMPLE_KW[w]) out += '<span class="s-kw">' + w + '</span>';
        else if (hits.length === 1) out += '<a class="s-ty" href="' + docHref(hits[0].key) + '">' + esc(w) + '</a>';
        else if (BUILTIN[w]) out += '<span class="s-ty">' + w + '</span>';
        else out += esc(w);
      } else out += esc(m[6]);
    }
    return out;
  }
  /* Doc comments are loose Markdown: bullets, rule lines over a section heading, indented code samples. */
  /* A line of an ASCII diagram: arrows, slashes or rule runs. */
  function artLike(s) { return /-{3,}|->|<-|\/\\|\\\/|\\-|-\//.test(s); }
  /* Epic often opens a comment with a one-sentence deprecation note; the page shows that note in its own aside. */
  function dropDeprecated(text) { return String(text).replace(/^DEPRECATED\b.*?[.!?](\s+|$)/i, ''); }
  /* The deprecation sentence a comment opens with, without its leading label, for the Deprecated box. */
  function depNote(e) {
    var b = docBlocks(e.doc).filter(function (x) { return x.t === 'p'; })[0], m = b && /^DEPRECATED\b[:\s-]*(.*?[.!?])(\s+|$)/i.exec(b.text);
    return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) : '';
  }
  /* Epic's comment generator sometimes reflows bullets into running text (`to:   * Turn ...`). A `*` before a capital is
     split back out after a run of spaces, or anywhere once the comment has bullet lines; never inside backticks. Lines
     after a split bullet continue it. A literal `/n` before a capital is a paragraph break. */
  function splitInlineBullets(text) {
    var lines = text.replace(/[ \t]*\n?[ \t]*\/n(?=[A-Z])/g, '\n\n').split('\n'), has = lines.some(function (l) { return /^\s*\*\s/.test(l); }), out = [], cont = false;
    lines.forEach(function (l) {
      if (!l.trim()) { cont = false; out.push(l); return; }
      var ind = /^\s*/.exec(l)[0], parts = [], last = 0, re = has ? /\s+\*\s+(?=[A-Z`'])/g : /\s{2,}\*\s+(?=[A-Z`'])/g, m;
      while ((m = re.exec(l))) if (l.slice(last, m.index).trim() && (l.slice(0, m.index).match(/`/g) || []).length % 2 === 0) { parts.push(l.slice(last, m.index)); last = m.index + m[0].length; }
      parts.push(l.slice(last));
      if (parts.length > 1) { out.push(cont && !/^\s*\*\s/.test(l) ? ind + '   ' + parts[0].trim() : parts[0]); parts.slice(1).forEach(function (x) { out.push(ind + '* ' + x); }); cont = true; return; }
      if (/^\s*\*\s/.test(l)) cont = false;
      out.push(cont ? ind + '   ' + l.trim() : l);
    });
    return out;
  }
  function docBlocks(doc) {
    var lines = splitInlineBullets(String(doc || '').replace(/^#\s+/, '')), blocks = [], cur = null, heading = false;
    var minInd = Math.min.apply(null, lines.filter(function (l) { return l.trim(); }).map(function (l) { return /^\s*/.exec(l)[0].length; }).concat([99]));
    function flush() {
      if (cur && cur.t === 'pre') {
        var ls = cur.lines; while (ls.length && !ls[ls.length - 1].trim()) ls.pop();
        var cut = Math.min.apply(null, ls.filter(function (l) { return l.trim(); }).map(function (l) { return /^\s*/.exec(l)[0].length; }));
        cur = { t: 'pre', text: ls.map(function (l) { return l.slice(cut); }).join('\n') };
      }
      if (cur) blocks.push(cur);
      cur = null;
    }
    function lastText() { var b = cur || blocks[blocks.length - 1]; return b && (b.t === 'p' || b.t === 'ul' || b.t === 'ol') ? b : null; }
    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, ''), s = line.trim(), ind = /^\s*/.exec(line)[0].length - minInd;
      if (!s) { if (cur && cur.t === 'pre') cur.lines.push(''); else flush(); return; }
      if (/^[=\-_*~#]{8,}$/.test(s)) { flush(); heading = true; return; }
      if (s === '.') { var lt = lastText(); if (lt && lt.t === 'p') lt.text += '.'; else if (lt) lt.items[lt.items.length - 1] += '.'; flush(); return; }
      if (heading) { heading = false; if (s.length <= 80 && !/[.:;,]$/.test(s)) { flush(); blocks.push({ t: 'h', text: s }); return; } }
      if (cur && cur.t === 'pre' && (ind >= cur.ind || artLike(s))) { cur.lines.push(line.slice(minInd)); return; }
      if (cur && cur.t === 'pre') flush();
      var listing = cur && cur.t === 'p' && /:$/.test(cur.text) && ind >= cur.ind + 3;
      if ((!cur && (ind >= 4 || (ind >= 2 && codeLike(s)))) || listing) { flush(); cur = { t: 'pre', lines: [line.slice(minInd)], ind: ind }; return; }
      var b = /^(\s*)[-*]\s+(.*)$/.exec(line), o = /^\s*(\d{1,2})[.):]\s+(.*)$/.exec(line);
      if (b) { if (!cur || cur.t !== 'ul') { flush(); cur = { t: 'ul', items: [] }; } cur.items.push(b[2]); cur.ind = ind; return; }
      if (o && (!cur || cur.t !== 'ol' || +o[1] === cur.start + cur.items.length)) {
        if (!cur || cur.t !== 'ol') { flush(); cur = { t: 'ol', items: [], start: +o[1] }; }
        cur.items.push(o[2]); cur.ind = ind; return;
      }
      if (cur && (cur.t === 'ul' || cur.t === 'ol') && /^(Note|Warning|Important):/.test(s)) { flush(); cur = { t: 'p', text: s, ind: ind }; return; }
      if (cur && (cur.t === 'ul' || cur.t === 'ol') && ind > cur.ind) { cur.items[cur.items.length - 1] += ' ' + s; return; }
      if (!cur || cur.t !== 'p') { flush(); cur = { t: 'p', text: s, ind: ind }; } else cur.text += ' ' + s;
    });
    flush();
    return blocks.reduce(function (acc, b) {
      if (b.t === 'p' && /\s\*\s+`/.test(b.text)) { var bits = b.text.split(/\s\*\s+/); acc.push({ t: 'p', text: bits.shift() }); acc.push({ t: 'ul', items: bits }); }
      else acc.push(b);
      return acc;
    }, []);
  }
  function abstractOf(e) {
    var b = docBlocks(e.doc).map(function (x) { return x.t === 'p' ? dropDeprecated(x.text) : ''; }).filter(Boolean)[0];
    if (!b) return '';
    var m = /^(.+?[.!?])(\s|$)/.exec(b), s = m ? m[1] : b;
    return /[.!?]$/.test(s) ? s : s + '.';
  }
  /* Text diagrams in doc comments, redrawn from semantics.json `diagrams`: boxes on a column/row grid joined by arrows
     (straight, `hv` across then down, `vh` down then across, `loop` on the box's left side), with optional dashed
     groups. Box labels link to the members they name. Epic's original text stays in a fold-out. */
  var diagramSeq = 0;
  function diagramHtml(text, e) {
    var d = (SEM.diagrams || []).filter(function (x) { return text.indexOf(x.match) >= 0; })[0];
    if (!d) return '';
    var ctx = document.createElement('canvas').getContext('2d'); ctx.font = '13px ' + getComputedStyle(document.body).getPropertyValue('--mono');
    var CW = [], RH = 32, GX = 56, GY = 30, PX = 14, M = 28, by = {};
    d.nodes.forEach(function (n) { n.w = Math.ceil(ctx.measureText(n.label).width) + PX * 2; CW[n.c] = Math.max(CW[n.c] || 0, n.w); by[n.id] = n; });
    var rows = Math.max.apply(null, d.nodes.map(function (n) { return n.r; })) + 1, colX = [], x = M + 24;
    CW.forEach(function (w, i) { colX[i] = x; x += w + GX; });
    var SW = x - GX + M, SH = M * 2 + rows * RH + (rows - 1) * GY;
    d.nodes.forEach(function (n) { n.x = colX[n.c] + (CW[n.c] - n.w) / 2; n.y = M + n.r * (RH + GY); n.cx = n.x + n.w / 2; n.cy = n.y + RH / 2; });
    var id = 'dga' + (++diagramSeq), svg = '';
    svg += '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1 9 5 1 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>';
    (d.groups || []).forEach(function (g) {
      var ns = g.nodes.map(function (k) { return by[k]; }), x0 = Math.min.apply(null, ns.map(function (n) { return n.x; })) - 12, y0 = Math.min.apply(null, ns.map(function (n) { return n.y; })) - 10;
      var x1 = Math.max.apply(null, ns.map(function (n) { return n.x + n.w; })) + 12, y1 = Math.max.apply(null, ns.map(function (n) { return n.y + RH; })) + 10;
      svg += '<rect class="dg-group" x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" rx="12"/>';
    });
    d.edges.forEach(function (ed) {
      var a = by[ed[0]], b = by[ed[1]], how = ed[2] || (a.c === b.c ? 'v' : a.r === b.r ? 'h' : 'hv'), p;
      if (how === 'loop') p = 'M' + a.x + ' ' + (a.cy - 7) + ' C' + (a.x - 34) + ' ' + (a.cy - 22) + ' ' + (a.x - 34) + ' ' + (a.cy + 22) + ' ' + (a.x - 2) + ' ' + (a.cy + 7);
      else if (how === 'v') p = b.r > a.r ? 'M' + a.cx + ' ' + (a.y + RH) + ' V' + (b.y - 2) : 'M' + a.cx + ' ' + a.y + ' V' + (b.y + RH + 2);
      else if (how === 'h') p = b.c > a.c ? 'M' + (a.x + a.w) + ' ' + a.cy + ' H' + (b.x - 2) : 'M' + a.x + ' ' + a.cy + ' H' + (b.x + b.w + 2);
      else if (how === 'hv') p = 'M' + (b.cx > a.cx ? a.x + a.w : a.x) + ' ' + a.cy + ' H' + b.cx + ' V' + (b.r > a.r ? b.y - 2 : b.y + RH + 2);
      else p = 'M' + a.cx + ' ' + (b.r > a.r ? a.y + RH : a.y) + ' V' + b.cy + ' H' + (b.cx > a.cx ? b.x - 2 : b.x + b.w + 2);
      svg += '<path class="dg-edge" d="' + p + '" marker-end="url(#' + id + ')"/>';
    });
    d.nodes.forEach(function (n) {
      var base = n.label.replace(/<.*$/, ''), m = kidsOf(e.key).filter(function (k) { return k.n === base && visible(k); })[0];
      var label = '<text x="' + n.cx + '" y="' + (n.cy + 4.5) + '" text-anchor="middle">' + esc(n.label) + '</text>';
      svg += '<g class="dg-node' + (m ? ' dg-link' : '') + '">' + (m ? '<a href="' + docHref(m.key) + '">' : '') + '<rect x="' + n.x + '" y="' + n.y + '" width="' + n.w + '" height="' + RH + '" rx="8"/>' + label + (m ? '</a>' : '') + '</g>';
    });
    return '<figure class="diagram"><div class="dg-scroll"><svg style="min-width: ' + Math.round(SW * 0.85) + 'px" viewBox="0 0 ' + SW + ' ' + SH + '" width="' + SW + '" role="img" aria-label="' + esc(d.nodes.map(function (n) { return n.label; }).join(', ')) + '">' + svg + '</svg></div>' +
      '<details class="dg-src"><summary>Original text diagram</summary><pre class="listing"><code>' + esc(text) + '</code></pre></details></figure>';
  }
  /* Indented prose in a doc comment is still prose: plain sentences without code punctuation, diagram strokes or column alignment. */
  function proseLike(text) {
    var lines = text.split('\n').filter(function (l) { return l.trim(); });
    return !isVerse(text) && (text.match(/[A-Za-z]+/g) || []).length >= 6 && lines.every(function (l) { l = l.trim(); return !artLike(l) && !/\S {2,}\S/.test(l) && /^[A-Za-z(][^<>{}\[\]|]*$/.test(l) && !/^\w+\s*=\s*\S/.test(l); });
  }
  /* An indented numbered list (`1.` or `1)` lines, indented continuations) is still a list. */
  function listHtml(text, e) {
    var lines = text.split('\n'), items = [], start = null;
    for (var i = 0; i < lines.length; i++) {
      var m = /^(\d{1,2})[.)]\s+(.*)$/.exec(lines[i]);
      if (m) { if (start == null) start = +m[1]; else if (+m[1] !== start + items.length) return ''; items.push(m[2].replace(/\s{2,}/g, ' ')); }
      else if (/^\s{2,}\S/.test(lines[i]) && items.length) items[items.length - 1] += ' ' + lines[i].trim(); else return '';
    }
    return items.length > 1 ? '<ol' + (start !== 1 ? ' start="' + start + '"' : '') + '>' + items.map(function (x) { return '<li>' + inline(x, e) + '</li>'; }).join('') + '</ol>' : '';
  }
  function proseHtml(text, e) { return proseLike(text) ? text.split(/\n\s*\n/).map(function (para) { return '<p>' + inline(para.split('\n').map(function (l) { return l.trim(); }).join(' '), e) + '</p>'; }).join('') : ''; }
  /* Doc comments that list `Name: description` with indented continuations read as a definition list. */
  function defListHtml(text, e) {
    var lines = text.split('\n'), items = [];
    if (!/^[A-Z]\w*:\s+\S/.test(lines[0])) return '';
    for (var i = 0; i < lines.length; i++) {
      var m = /^([A-Z]\w*):\s+(.*)$/.exec(lines[i]);
      if (m) items.push([m[1], m[2]]); else if (/^\s{2,}\S/.test(lines[i]) && items.length) items[items.length - 1][1] += ' ' + lines[i].trim(); else return '';
    }
    return items.length > 1 ? '<dl class="deflist">' + items.map(function (x) { return '<dt><code>' + esc(x[0]) + '</code></dt><dd>' + inline(x[1], e) + '</dd>'; }).join('') + '</dl>' : '';
  }
  function renderDoc(e) {
    var abs = abstractOf(e).replace(/\.$/, ''), used = false;
    var blocks = docBlocks(e.doc).map(function (b) { return b.t === 'p' && isDeprecated(e) ? { t: 'p', text: dropDeprecated(b.text) } : b; }).filter(function (b) { return !(b.t === 'p' && !b.text); });
    return blocks.map(function (b) {
      if (b.t === 'ul') return '<ul>' + b.items.map(function (x) { return '<li>' + inline(x, e) + '</li>'; }).join('') + '</ul>';
      if (b.t === 'ol') return '<ol' + (b.start !== 1 ? ' start="' + b.start + '"' : '') + '>' + b.items.map(function (x) { return '<li>' + inline(x, e) + '</li>'; }).join('') + '</ol>';
      if (b.t === 'h') return '<h3 class="doc-h">' + inline(b.text, e) + '</h3>';
      if (b.t === 'pre') return diagramHtml(b.text, e) || defListHtml(b.text, e) || listHtml(b.text, e) || proseHtml(b.text, e) || '<pre class="listing"><code>' + sampleHtml(b.text) + '</code></pre>';
      var t = b.text;
      if (!used && abs && t.indexOf(abs) === 0) { used = true; t = t.slice(abs.length).replace(/^[.!?]?\s*/, ''); if (!t) return ''; }
      return '<p' + (/^[A-Z][A-Za-z ]{2,40}:$/.test(t) ? ' class="doc-label"' : '') + '>' + inline(t, e) + '</p>';
    }).join('');
  }

  /* ---------- top bar and popovers ---------- */
  function renderNav() {
    var rel = state.rel.slice(1);
    $('ctxBtn').innerHTML = '<span class="lbl">' + esc(state.gfs) + '&nbsp;</span><b>' + rel + '</b>' + (state.internal ? '<span class="ichip" role="img" title="Including the internal digests" aria-label="Including the internal digests">' + ICON.layers + '</span>' : '') + ICON.down;
    $('ctxBtn').setAttribute('aria-label', 'Feature set ' + state.gfs + ', release ' + rel + (state.internal ? ', internal digests included' : ''));
    $('chgBtn').innerHTML = '<span class="lbl">API Changes:&nbsp;</span><b>' + (diffOn() ? state.cmp.slice(1) : 'None') + '</b>' + ICON.down;
    $('chgBtn').setAttribute('aria-label', 'API changes: ' + (diffOn() ? 'compared with ' + state.cmp.slice(1) : 'none'));
    var cfN = CF.filter(function (c) { return cfOn(c[0]); }).length, cfTip = 'Filter page content' + (cfN ? ' (' + cfN + ' on)' : '');
    $('cfBtn').classList.toggle('cf-on', cfN > 0);
    $('cfBtn').setAttribute('aria-label', cfTip); $('cfBtn').title = cfTip;
  }
  /* Releases as a compact grid: one row per major version, newest first, with a filter. Releases without the feature set
     are disabled; with internal digests on, releases that have none are dimmed. */
  function relGrid(list, what, cur) {
    var rows = [], byMaj = {};
    list.forEach(function (r) { var maj = r.slice(1).split('.')[0]; if (!byMaj[maj]) { byMaj[maj] = []; rows.push(maj); } byMaj[maj].push(r); });
    var dim = false;
    var html = rows.map(function (maj) {
      return '<div class="relrow" data-maj="' + maj + '"><span class="maj">' + maj + '</span><span class="vs">' + byMaj[maj].map(function (r) {
        var local = have(r), there = local && !!partIds(state.gfs, r, false), pubOnly = there && state.internal && !hasInternal(state.gfs, r);
        dim = dim || pubOnly;
        var tip = 'Fortnite ' + r.slice(1) + (REL_DATE[r] ? ', ' + REL_DATE[r] : '') + (!local ? ', not downloaded' : there ? '' : ', no ' + state.gfs + ' digests') + (pubOnly ? ', public digests only' : '');
        return '<button type="button" class="rchip' + (pubOnly ? ' pubonly' : '') + '" data-set="' + what + ':' + r + '" data-r="' + r.slice(1) + '" aria-pressed="' + (r === cur) + '" title="' + esc(tip) + '"' + (there ? '' : ' disabled') + '>' + r.slice(1) + '</button>';
      }).join('') + '</span></div>';
    }).join('');
    var absent = list.filter(function (r) { return !have(r); }).length;
    var absentNote = absent && M.localNote ? '<div class="note">Grayed-out releases are not downloaded. ' + esc(M.localNote) + '</div>' : '';
    return '<div class="relfind"><input type="search" placeholder="Filter releases" data-relfind autocomplete="off" spellcheck="false" aria-label="Filter releases"></div><div class="relgrid">' + html + '</div>' +
      (dim ? '<div class="note">Dimmed releases have public digests only.</div>' : '') + absentNote;
  }
  function renderPops() {
    $('ctxPop').innerHTML = '<h4>Feature set</h4>' + GFS.map(function (g) { var there = !!partIds(g, state.rel, false); return '<button class="opt" data-set="gfs:' + g + '"' + (there ? '' : ' disabled') + '><span class="chk">' + (g === state.gfs ? ICON.check : '') + '</span>' + esc(g) + (g === DEFAULT_GFS ? '<span class="sub">Default</span>' : '') + '</button>'; }).join('') +
      '<hr><h4>Release</h4>' + relGrid(RELEASES, 'rel', state.rel) +
      '<hr><label class="opt" style="cursor:pointer"><span class="chk mcb"><input type="checkbox" id="internalSw"' + (state.internal ? ' checked' : '') + '><span class="box">' + ICON.check + '</span></span>Include internal digests<span class="ichip sub">' + ICON.layers + '</span></label>' +
      '<div class="note">Adds declarations from the internal digests. Most are Epic internal (only Epic\'s code can use them); some are internal to their module.' + (state.internal && !hasInternal(state.gfs, state.rel) ? ' <b>' + esc(state.rel.slice(1)) + ' has no internal digests</b>, so only the public ones are shown.' : '') + '</div>';
    var older = RELEASES.slice(RELEASES.indexOf(state.rel) + 1), all = diffOn() ? state.cmp : prevRelease(state.rel);
    $('chgPop').innerHTML = '<h4>Compare with</h4><button class="opt" data-set="cmp:"><span class="chk">' + (!diffOn() ? ICON.check : '') + '</span>None</button>' +
      (older.length ? relGrid(older, 'cmp', diffOn() ? state.cmp : '') : '<div class="note">' + esc(state.rel.slice(1)) + ' is the oldest release here.</div>') +
      '<hr><div class="legend">' + ['added', 'modified', 'deprecated', 'removed'].map(function (s) { return '<span>' + coin(s) + CHANGE[s][0] + '</span>'; }).join('') + '</div>' +
      (all ? '<a class="opt" href="' + href('/changes', { cmp: all }) + '"><span class="chk"></span>All changes in ' + esc(state.rel.slice(1)) + ' since ' + esc(all.slice(1)) + '</a>' : '');
  }
  function renderCfPop() {
    $('cfPop').innerHTML = '<h4>Filter page content</h4>' + CF.map(function (c) {
      var off = c[0] === 'epic' && !state.internal;
      return '<label class="opt' + (off ? ' off' : '') + '" style="cursor:' + (off ? 'default' : 'pointer') + '"><span class="chk mcb"><input type="checkbox" data-cf="' + c[0] + '"' + (state.cf[c[0]] && !off ? ' checked' : '') + (off ? ' disabled' : '') + '><span class="box">' + ICON.check + '</span></span>' + c[1] + '</label>';
    }).join('') +
      '<div class="note">Thins the member lists, What\'s New and the related lists on pages. The navigator has its own filter at its bottom.' + (state.internal ? '' : ' Hide Epic internal applies with the internal digests on.') + '</div>' +
      (cfAny() ? '<hr><button class="opt" data-cf-clear><span class="chk"></span>Clear filters</button>' : '');
  }
  function openPop(id, btn) {
    closePops();
    var pop = $(id), r = btn.getBoundingClientRect();
    renderPops(); renderCfPop();
    pop.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); document.body.classList.add('pop-open');
    var w = pop.offsetWidth;
    pop.style.top = (r.bottom + 6) + 'px';
    pop.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
    var grid = pop.querySelector('.relgrid'), sel = grid && grid.querySelector('.rchip[aria-pressed="true"]');
    if (sel) grid.scrollTop = Math.max(0, sel.offsetTop - grid.offsetTop - grid.clientHeight / 2 + sel.offsetHeight / 2);
  }
  function closePops() {
    ['ctxPop', 'chgPop', 'cfPop', 'treeMenu'].forEach(function (id) { $(id).classList.remove('open'); });
    $('treeMenuBtn').setAttribute('aria-expanded', 'false');
    ['ctxBtn', 'chgBtn', 'cfBtn'].forEach(function (id) { $(id).setAttribute('aria-expanded', 'false'); });
    document.body.classList.remove('pop-open');
  }
  /* Center capital letters in chips and the appearance control on whole device pixels: the box height is chosen so the
     space above and below the caps is equal, from the metrics of whatever font the browser picked. */
  function centerCaps() {
    try {
      var ctx = document.createElement('canvas').getContext('2d'), dpr = window.devicePixelRatio || 1, root = document.documentElement.style;
      var px = function (v) { return Math.round(v * dpr) / dpr + 'px'; };
      [['chip', '600 12px', 16, 18], ['seg', '400 12px', 16, 24]].forEach(function (s) {
        ctx.font = s[1] + ' ' + getComputedStyle(document.body).fontFamily;
        var m = ctx.measureText('H'), A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent, C = m.actualBoundingBoxAscent;
        if (!A || !C) return;
        var lh = s[2], baseline = (lh - A - D) / 2 + A, capTop = baseline - C, below = lh - baseline;
        var gap = Math.round((s[3] - C) / 2), top = gap - capTop, bottom = gap - below;
        if (top < 0 || bottom < 0) return;
        root.setProperty('--' + s[0] + '-pt', px(top));
        root.setProperty('--' + s[0] + '-pb', px(bottom));
      });
    } catch (err) { /* keep the stylesheet defaults */ }
  }
  function applyTheme() {
    var dark = state.theme === 'dark' || (state.theme === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }

  /* ---------- navigator ---------- */
  var TAGS = [['changed', 'Changed'], ['class', 'Classes'], ['struct', 'Structures'], ['interface', 'Interfaces'], ['enum', 'Enumerations'], ['attribute', 'Attributes'], ['func', 'Functions and Methods'], ['event', 'Events'], ['suspends', 'Async'], ['decides', 'Failable'], ['predicts', 'Predicts'], ['nodep', 'Hide Deprecated'], ['noexp', 'Hide Experimental'], ['epic', 'Epic Internal Only']];
  function tagAvailable(t) { return !((t === 'changed' && !diffOn()) || (t === 'epic' && !state.internal)); }  function tagMatch(e) {
    if (state.tags.nodep && (isDeprecated(e) || ancestorsOf(e.key).some(function (k) { return isDeprecated(W().byKey[k]); }))) return false;
    if (state.tags.noexp && isExperimental(e)) return false;
    if (['suspends', 'decides', 'predicts'].some(function (x) { return state.tags[x] && !hasMark(e, x); })) return false;
    if (state.tags.changed && tagAvailable('changed') && !status(e)) return false;
    if (state.tags.epic && tagAvailable('epic')) { var r = restriction(e); if (!r || r.kind !== 'epic') return false; }
    var kinds = ['class', 'struct', 'interface', 'enum', 'attribute', 'func', 'event'].filter(function (k) { return state.tags[k]; });
    if (!kinds.length) return true;
    return kinds.some(function (k) { return k === e.k || (k === 'func' && FUNCS[e.k]); });
  }
  function renderTags() {
    var on = TAGS.filter(function (t) { return state.tags[t[0]] && tagAvailable(t[0]); });
    $('ftokens').innerHTML = on.map(function (t) { return '<button type="button" class="tag token" data-tag="' + t[0] + '" aria-label="Remove filter ' + t[1] + '">' + t[1] + '<span aria-hidden="true">&times;</span></button>'; }).join('');
    $('ftags').innerHTML = TAGS.filter(function (t) { return !state.tags[t[0]] && tagAvailable(t[0]); }).map(function (t) { return '<button type="button" class="tag" data-tag="' + t[0] + '">' + t[1] + '</button>'; }).join('');
  }
  var GROUP_ORDER = [['module', 'Modules'], ['class', 'Classes'], ['interface', 'Interfaces'], ['struct', 'Structures'], ['enum', 'Enumerations'], ['attribute', 'Attributes'], ['typealias', 'Type Aliases'], ['case', 'Cases'], ['event', 'Events'], ['function', 'Functions'], ['method', 'Methods'], ['extension', 'Extension Methods'], ['var', 'Variables'], ['data', 'Constants']];
  function currentKey() { return state.route.indexOf('/doc') === 0 ? decodeURIComponent(state.route.slice(4)) : ''; }
  /* Filter chips persist between visits (browser storage only); unknown keys from older versions are ignored. */
  function saveTags() { store('dd.tags', JSON.stringify(TAGS.map(function (t) { return t[0]; }).filter(function (k) { return state.tags[k]; }))); }
  function loadTags() {
    try { (JSON.parse(store('dd.tags') || '[]') || []).forEach(function (k) { if (TAGS.some(function (t) { return t[0] === k; })) state.tags[k] = true; }); } catch (err) { /* ignore a damaged value */ }
  }
  /* Expand all opens every module; Collapse all closes everything, the top level included. While filtering, Expand all
     goes back to opening the rows that lead to a match. Alt-click on a disclosure triangle opens or closes its whole branch. */
  function treeRoots() { return ROOTS.slice(); }
  function setAllOpen(open) {
    if (filteringNow()) {
      state.fexp = {};
      if (!open) { treeRoots().concat(W().list.map(function (e) { return e.key; })).forEach(function (k) { state.fexp[k] = false; }); }
    } else {
      W().list.forEach(function (e) { if (!kidsOf(e.key).length) return; if (!open) delete state.expanded[e.key]; else if (e.k === 'module') state.expanded[e.key] = true; });
      treeRoots().forEach(function (r) { state.expanded[r] = open; });
    }
    renderTree();
  }
  /* The navigator menu, from the More button (opens above it) or a right-click on the navigator (opens at the pointer;
     on a row with children it also offers that branch). */
  function openTreeMenu(at, btn) {
    closePops();
    var row = at && at.target.closest ? at.target.closest('#tree a.row') : null, tw = row && row.querySelector('[data-tw]'), html = '';
    if (tw) {
      var key = tw.getAttribute('data-tw'), e = W().byKey[key], name = esc(e ? e.n : key.replace(/^\//, ''));
      var deep = kidsOf(key).some(function (k) { return kidsOf(k.key).length; }), mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
      html += '<button type="button" class="mi" role="menuitem" data-treeall="open" data-branch="' + esc(key) + '"><span class="nm">Expand \u201c' + name + '\u201d' + (deep ? ' Fully' : '') + '</span><span class="k">' + (mac ? '\u2325 Click' : 'Alt+Click') + '</span></button>' +
        '<button type="button" class="mi" role="menuitem" data-treeall="close" data-branch="' + esc(key) + '"><span class="nm">Collapse \u201c' + name + '\u201d</span></button><hr>';
    }
    html += '<button type="button" class="mi" role="menuitem" data-treeall="open">Expand All Modules</button><button type="button" class="mi" role="menuitem" data-treeall="close">Collapse All</button>';
    var m = $('treeMenu');
    m.innerHTML = html; m.classList.add('open'); document.body.classList.add('pop-open');
    var w = m.offsetWidth, hgt = m.offsetHeight, x, y;
    if (btn) { var r = btn.getBoundingClientRect(); x = r.left; y = r.top - hgt - 6; btn.setAttribute('aria-expanded', 'true'); }
    else { x = at.clientX; y = at.clientY; }
    m.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x)) + 'px';
    m.style.top = Math.max(8, Math.min(window.innerHeight - hgt - 8, y)) + 'px';
    var first = m.querySelector('.mi'); if (first && !at) first.focus();
  }
  document.addEventListener('contextmenu', function (ev) {
    if (!ev.target.closest || !ev.target.closest('#tree') || narrow()) return;
    ev.preventDefault(); openTreeMenu(ev, null);
  });
  function setBranchOpen(key, open) {
    var target = filteringNow() ? state.fexp : state.expanded;
    (function walk(k) { target[k] = open; kidsOf(k).forEach(function (e) { if (kidsOf(e.key).length) walk(e.key); }); })(key);
    renderTree();
  }
  function filteringNow() { return !!state.filter.trim() || TAGS.some(function (t) { return state.tags[t[0]] && tagAvailable(t[0]); }); }
  /* While filtering, rows open where they lead to a match; state.fexp holds the user's own toggles for the current filter
     and is cleared whenever the filter changes. A filtered tree lists only the matches and the rows that lead to them. */
  function renderTree() {
    var w = W(), cur = currentKey(), q = state.filter.trim();
    var filtering = filteringNow();
    var keep = null, marks = {};
    if (filtering) {
      var scored = [];
      w.list.forEach(function (e) {
        if (!visible(e) || !tagMatch(e)) return;
        if (q) { var m = fuzzy(q, e); if (!m) return; scored.push([m.s, e]); marks[e.key] = m.idx; } else scored.push([0, e]);
      });
      scored.sort(function (a, b) { return b[0] - a[0]; });
      var cap = q ? 300 : 3000, total = scored.length; scored = scored.slice(0, cap);
      keep = {};
      scored.forEach(function (s) { keep[s[1].key] = keep[s[1].key] || 1; ancestorsOf(s[1].key).forEach(function (a) { keep[a] = 2; }); });
      $('treeCount').textContent = total > cap ? cap + ' of ' + total : String(total);
    } else $('treeCount').textContent = '';
    var html = '';
    function rows(key, d) {
      var kids = kidsOf(key).filter(function (e) { return !keep || keep[e.key]; });
      var parentIsType = TYPES[(W().byKey[key] || {}).k] && (W().byKey[key] || {}).k !== 'module';
      GROUP_ORDER.forEach(function (g) {
        var list = kids.filter(function (e) { return e.k === g[0]; }).sort(byName);
        if (!list.length) return;
        if (parentIsType || kids.length > 6) html += '<li class="ghead" style="--d:' + d + '" role="presentation">' + esc(g[1]) + '</li>';
        list.forEach(function (e) {
          var n = kidsOf(e.key).filter(function (k) { return !keep || keep[k.key]; }).length, st = status(e), lead = filtering && keep[e.key] === 2;
          var open = filtering ? (state.fexp[e.key] != null ? state.fexp[e.key] : lead) : !!state.expanded[e.key];
          var label = navText(e);
          html += '<li role="treeitem" aria-expanded="' + (n ? open : 'false') + '"><a class="row" style="--d:' + d + '" href="' + docHref(e.key) + '"' + (e.key === cur ? ' aria-current="page"' : '') + ' title="' + esc(label) + '">' +
            (n ? '<button type="button" class="tw" data-tw="' + esc(e.key) + '" aria-label="' + (open ? 'Collapse ' : 'Expand ') + esc(e.n) + '" aria-expanded="' + open + '">' + ICON.chev + '</button>' : '<span class="tw"></span>') +
            kicon(e.k) + '<span class="nm' + (isDeprecated(e) ? ' dep" title="Deprecated' : depModuleCount(e) ? ' dep" title="All members are deprecated' : '') + '">' + (marks[e.key] && label.indexOf(e.n) >= 0 ? esc(label.slice(0, label.indexOf(e.n))) + highlight(e.n, marks[e.key]) + esc(label.slice(label.indexOf(e.n) + e.n.length)) : esc(label)) + (isDeprecated(e) ? '<span class="sr">, deprecated</span>' : depModuleCount(e) ? '<span class="sr">, all members deprecated</span>' : '') + '</span>' +
            (st ? '<span class="cdot" style="background:var(--chg-' + st + ')" title="' + CHANGE[st][0] + '"></span>' : '') + '</a>';
          if (n && open) { html += '<ul role="group">'; rows(e.key, d + 1); html += '</ul>'; }
          html += '</li>';
        });
      });
    }
    html += '<ul>';
    ROOTS.forEach(function (r) {
      if (keep && !keep[r]) return;
      var open = filtering ? state.fexp[r] !== false : state.expanded[r] !== false;
      html += '<li role="treeitem" aria-expanded="' + open + '"><a class="row root" href="' + docHref(r) + '"' + (r === cur ? ' aria-current="page"' : '') + '><button type="button" class="tw" data-tw="' + r + '" aria-label="Toggle ' + r.slice(1) + '" aria-expanded="' + open + '">' + ICON.chev + '</button>' + kicon('root') + '<span class="nm">' + r.slice(1) + '</span></a>';
      if (open) { html += '<ul role="group">'; rows(r, 1); html += '</ul>'; }
      html += '</li>';
    });
    $('tree').innerHTML = html + '</ul>';
    var cr = $('tree').querySelector('[aria-current="page"]');
    if (cr && !filtering) { var a = cr.getBoundingClientRect(), b = $('tree').getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) cr.scrollIntoView({ block: 'center' }); }
  }

  /* ---------- fuzzy ---------- */
  function boundary(t, i) { if (i === 0) return true; var p = t[i - 1], c = t[i]; return p === '_' || p === '/' || p === '.' || p === ' ' || (p >= 'a' && p <= 'z' && c >= 'A' && c <= 'Z') || (/[0-9]/.test(p) !== /[0-9]/.test(c)); }
  function fuzzyOne(q, text, strict) {
    var lt = strict ? text : text.toLowerCase(), lq = strict ? q : q.toLowerCase();
    var sub = lt.indexOf(lq);
    if (sub >= 0) { var idx = []; for (var k = 0; k < lq.length; k++) idx.push(sub + k); return { s: 100 + lq.length * 12 + (sub === 0 ? 60 : 0) + (boundary(text, sub) ? 30 : 0) + (lt.length === lq.length ? 120 : 0) - lt.length * 0.3, idx: idx }; }
    if (strict) return null;
    var pos = 0, out = [], s = 0, prev = -2;
    for (var i = 0; i < lq.length; i++) {
      var ch = lq[i], f = -1, j;
      for (j = pos; j < lt.length; j++) if (lt[j] === ch && boundary(text, j)) { f = j; break; }
      if (f < 0 || (prev >= 0 && lt[prev + 1] === ch)) for (j = pos; j < lt.length; j++) if (lt[j] === ch) { f = j; break; }
      if (f < 0) return null;
      s += 10 + (f === prev + 1 ? 14 : 0) + (boundary(text, f) ? 18 : 0) - Math.min(f - pos, 8);
      out.push(f); prev = f; pos = f + 1;
    }
    var spread = out[out.length - 1] - out[0] + 1, starts = out.filter(function (x) { return boundary(text, x); }).length;
    if (spread > lq.length * 2 + 4 && starts < Math.ceil(lq.length * 0.6)) return null;
    return { s: s + (out[0] === 0 ? 20 : 0) - lt.length * 0.25, idx: out };
  }
  /* Matching is fuzzy by default: letters may be spread out and case is ignored. With Exact on (state.exact), each word must
     appear unbroken with the same case. A word in double quotes must equal the whole name (or, with a / or ., end the path)
     in either mode; case is ignored there unless Exact is on. */
  function queryTerms(q) {
    var out = [], re = /"([^"]*)"?|(\S+)/g, m;
    q = q.trim().replace(/^@/, '');
    while ((m = re.exec(q))) { if (m[1] !== undefined) { if (m[1].trim()) out.push({ t: m[1].trim(), whole: true }); } else out.push({ t: m[2], whole: false }); }
    return out;
  }
  function pathEnds(p, q) { return q.charAt(0) === '/' ? p === q : p === '/' + q || p.slice(-q.length - 1) === '/' + q; }
  function fuzzy(q, e) {
    var terms = queryTerms(q), total = 0, idx = [], strict = state.exact;
    if (!terms.length) return null;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i].t, isPath = /[\/.]/.test(t);
      if (terms[i].whole) {
        var a = strict ? (isPath ? e.p : e.n) : (isPath ? e.p : e.n).toLowerCase(), b = strict ? t : t.toLowerCase();
        if (isPath ? !pathEnds(a, b) && !pathEnds(a, b.replace(/\./g, '/')) : a !== b) return null;
        total += 400;
        if (!isPath) for (var k = 0; k < e.n.length; k++) idx.push(k);
        continue;
      }
      if (isPath) { var r = fuzzyOne(t.replace(/\./g, '/'), e.p, strict); if (!r) return null; total += r.s * 0.8; continue; }
      var m = fuzzyOne(t, e.n, strict); if (!m) return null; total += m.s; idx = idx.concat(m.idx);
    }
    return { s: total, idx: idx };
  }
  function syncExact() { document.querySelectorAll('[data-exact]').forEach(function (b) { b.setAttribute('aria-pressed', String(state.exact)); }); }
  function setExact(on) {
    state.exact = !!on; store('dd.exact', on ? '1' : '0'); syncExact();
    state.fexp = {}; renderTree();
    if ($('qsScrim').classList.contains('open')) runSearch();
  }
  function highlight(text, idx) {
    var set = {}; (idx || []).forEach(function (i) { set[i] = 1; });
    var out = '', open = false;
    for (var i = 0; i < text.length; i++) {
      if (set[i] && !open) { out += '<mark>'; open = true; }
      if (!set[i] && open) { out += '</mark>'; open = false; }
      out += esc(text[i]);
    }
    return out + (open ? '</mark>' : '');
  }

  /* ---------- page building blocks ---------- */
  var toc = [];
  function section(id, title, body) { if (!body) return ''; toc.push([id, title]); return '<section class="block" id="' + id + '"><h2>' + esc(title) + '</h2>' + body + '</section>'; }
  /* Async, failable and predicted functions change how you call them, so they are marked wherever the function is listed. */
  var EFFECT_MARKS = [['suspends', 'Async', 'Call it from async code and wait for it: it can take several frames.'], ['decides', 'Failable', 'Call it in a failure context, such as if (...) or [...].'], ['predicts', 'Predicts', 'Can run ahead on the player machine for responsiveness, then reconcile with the server.']];
  function effectBadges(e) {
    return EFFECT_MARKS.filter(function (m) { return hasMark(e, m[0]); }).map(function (m) { var own = has(e.ef, m[0]); return '<span class="badge fx fx-' + m[0] + '" title="&lt;' + m[0] + '&gt;: ' + (own ? esc(m[2]) : 'written on the declaration\'s name.') + '">' + m[1] + '</span>'; }).join('');
  }
  function badges(e) { return effectBadges(e) + (isDeprecated(e) ? '<span class="badge dep">Deprecated</span>' : '') + (isExperimental(e) ? '<span class="badge exp">Experimental</span>' : '') + accessBadge(e); }
  function item(e, o) {
    o = o || {};
    var st = o.gone ? 'removed' : status(e), abs = abstractOf(e) || (e.k === 'attribute' ? attrMeaning(attrBase(e)) : '');
    return '<div class="item' + (st ? ' changed ' + st : '') + (o.gone ? ' gone' : '') + '">' +
      '<div>' + coin(st) + abridged(e, { gone: o.gone }) + badges(e) + '</div>' +
      (abs ? '<div class="desc">' + inline(abs, e) + '</div>' : '') + (o.extra ? '<div class="desc" style="color:var(--text-2)">' + o.extra + '</div>' : '') + '</div>';
  }
  function group(title, list, o) {
    if (!list.length) return '';
    var html = list.map(function (x) { return item(x, o); }), bare = list.length > 12 && !(o && o.extra) && html.every(function (h) { return h.indexOf('class="desc"') < 0 && h.indexOf(' changed') < 0; });
    return '<div class="group"><h3>' + esc(title) + '</h3><div class="items' + (bare ? ' bare' : '') + '">' + html.join('') + '</div></div>';
  }
  /* Parents that carry their own @available: the type gains that parent only from that Fortnite version on. */
  function parentNotes(e) {
    var out = {};
    Object.keys(e.prn || {}).forEach(function (i) { var n = e.prn[i], p = refPath((e.pr || [])[+i]) || plainType((e.pr || [])[+i]); if (n.since) out[p] = n.since; });
    return out;
  }
  function sinceNote(v) { return '<span class="relnote" title="Only in projects uploaded with Fortnite ' + verNum(v) + ' or later">Fortnite ' + verNum(v) + '+</span>'; }
  /* Long lists (an entity has well over a thousand prefab subclasses) are grouped by module and collapsed,
     with a filter that opens the groups holding a match. */
  function moduleOf(e) { var a = W().byKey[e.par]; while (a && a.k !== 'module' && a.k !== 'root') a = W().byKey[a.par]; return a || null; }
  function relGrouped(list, withOwner, noun) {
    if (list.length <= 12) return relList(list, withOwner);
    var by = {}, keys = [];
    list.forEach(function (e) { var m = moduleOf(e), k = m ? m.key : ''; if (!by[k]) { by[k] = []; keys.push(k); } by[k].push(e); });
    keys.sort();
    var open = list.length <= 40;
    var li = function (e) { var pt = withOwner ? parentType(e) : null; return '<li data-q="' + esc(((pt ? pt.n + '.' : '') + e.n).toLowerCase()) + '">' + (pt ? '<span class="ow">' + esc(pt.n) + '.</span>' : '') + '<a href="' + docHref(e.key) + '">' + esc(titleText(e)) + '</a> ' + coin(status(e)) + '</li>'; };
    return '<div class="relgroups"><div class="relsum"><span>' + plural(list.length, noun || 'type', (noun || 'type') + 's') + ' in ' + plural(keys.length, 'module', 'modules') + '</span>' +
      '<label class="relfilter"><span class="sr">Filter this list</span><input type="search" placeholder="Filter" autocomplete="off" spellcheck="false" data-relfilter></label></div>' +
      keys.map(function (k) {
        var items = by[k].sort(function (a, b) { return byName(a, b); }), changed = items.filter(function (e) { return status(e); }).length;
        return '<details class="relmod"' + (open ? ' open' : '') + '><summary><svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5 6.5 5 3 8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span class="mname">' + esc(k ? k.replace(/^\//, '') : 'Top level') + '</span><span class="cnt">' + items.length + (changed ? ', ' + changed + ' changed' : '') + '</span></summary><ul class="rel">' + items.map(li).join('') + '</ul></details>';
      }).join('') + '<p class="relnone" hidden>No match.</p></div>';
  }
  function relList(list, withOwner, notes) {
    if (!list.length) return '';
    notes = notes || {};
    var first = list.slice(0, 10), rest = list.slice(10);
    var li = function (e) { var pt = withOwner ? parentType(e) : null; return '<li>' + (pt ? '<span class="ow">' + esc(pt.n) + '.</span>' : '') + '<a href="' + docHref(e.key) + '">' + esc(titleText(e)) + '</a> ' + (notes[e.key] ? sinceNote(notes[e.key]) : '') + coin(status(e)) + '</li>'; };
    return '<ul class="rel">' + first.map(li).join('') + '</ul>' + (rest.length ? '<button class="more" data-more>Show ' + rest.length + ' more</button><ul class="rel" hidden style="margin-top:4px">' + rest.map(li).join('') + '</ul>' : '');
  }

  /* Page body and footer are separate blocks, so a short page can push its footer to the bottom of the window. */
  function paint(html) {
    var i = html.lastIndexOf('<footer class="foot"');
    $('content').innerHTML = i < 0 ? html : '<div class="page-body">' + html.slice(0, i) + '</div>' + html.slice(i);
    placeFoot();
  }
  /* Roomy windows show the footer in its own bar outside the scrolling area (see .footbar); others keep it at the page end. */
  var FOOT_BAR = window.matchMedia('(min-width: 1069px) and (min-height: 640px)');
  function placeFoot() {
    var col = $('footbar').firstElementChild, inPage = $('content').querySelector(':scope > .foot'), inBar = col.querySelector('.foot');
    if (FOOT_BAR.matches) { if (inPage) { col.innerHTML = ''; col.appendChild(inPage); } }
    else if (inBar) { if (!inPage) $('content').appendChild(inBar); col.innerHTML = ''; }
  }
  if (FOOT_BAR.addEventListener) FOOT_BAR.addEventListener('change', placeFoot);
  function footer() {
    return '<footer class="foot"><div class="foot-note"><p class="foot-lead">Unofficial and not affiliated with or endorsed by Epic Games.</p><p class="foot-fine">The digests are Epic\'s generated API listings, reformatted for reading. Not a hosted website: files you open in your own browser.</p></div>' +
      '<span class="foot-end"><nav class="foot-links" aria-label="Site"><a href="' + href('/about') + '">About</a><a href="' + href('/kinds') + '">Symbol kinds</a><button type="button" class="linkbtn" data-open-keys>Keyboard shortcuts</button></nav>' +
      '<span class="seg" role="group" aria-label="Appearance">' + ['light', 'dark', 'auto'].map(function (t) { return '<button type="button" data-theme-set="' + t + '" aria-pressed="' + (state.theme === t) + '">' + cap(t) + '</button>'; }).join('') + '</span></span></footer>';
  }
  function crumbs(e) {
    var chain = ancestorsOf(e.key);
    if (!chain.length) return '';
    var shown = chain.length > 4 ? [chain[0], null].concat(chain.slice(-2)) : chain;
    return '<nav class="crumbs" aria-label="Breadcrumbs">' + shown.map(function (k) { return k === null ? '<span>&hellip;</span>' : '<a href="' + docHref(k) + '">' + esc(W().byKey[k].n) + '</a>'; }).join('<span class="sl">/</span>') + '</nav>';
  }
  function summaryLine(e) {
    var kids = contentKids(e.key);
    if (!kids.length) return 'No description in the digest.';
    var c = {}; kids.forEach(function (k) { c[k.k] = (c[k.k] || 0) + 1; });
    return 'Contains ' + GROUP_ORDER.filter(function (g) { return c[g[0]]; }).map(function (g) { return plural(c[g[0]], KINDS[g[0]].label.toLowerCase(), KINDS[g[0]].plural.toLowerCase()); }).join(', ') + '.';
  }
  function hero(e) {
    var abs = abstractOf(e) || (e.k === 'attribute' ? attrMeaning(attrBase(e)) : '');
    var since = sinceOf(e), r = restriction(e);
    var av = [];
    if (since) av.push('<span class="it" title="Projects uploaded with Fortnite ' + verNum(since) + ' or later">Fortnite ' + verNum(since) + '+</span>');
    if (e.k !== 'root') av.push('<span class="it">' + esc(state.gfs) + '</span>');
    av.push('<span id="hadd" style="display:contents"></span>');
    var b = badges(e);
    var asides = '';
    asides += '<div id="fate"></div>'; setTimeout(function () { fillFate(e.key); }, 0);
    var dep = attrOf(e, 'deprecated');
    if (dep) asides += '<div class="aside dep"><span class="t">Deprecated</span><p>' + (dep.f && dep.f.Message ? inline(unquote(dep.f.Message), e) : depNote(e) ? inline(depNote(e), e) : 'This API is deprecated and may be removed in a later release.') + '</p></div>';
    var depAll = dep ? 0 : depModuleCount(e);
    if (depAll) asides += '<div class="aside dep"><span class="t">All members deprecated</span><p>' + (depAll === 1 ? 'Its only member is deprecated.' : 'All ' + depAll + ' members of this module are deprecated.') + ' The module itself carries no deprecation mark in the digest.</p></div>';
    if (isExperimental(e)) asides += '<div class="aside exp"><span class="t">Experimental</span><p>' + esc(attrMeaning('experimental') || 'This API is experimental and may change or be removed.') + '</p></div>';
    if (r && r.kind === 'epic') asides += '<div class="aside epic"><span class="t">Epic internal</span><p>Only Epic\'s own code can use this' + (r.from !== e ? ', because <a href="' + docHref(r.from.key) + '"><code>' + esc(r.from.n) + '</code></a> is Epic internal' : '') + '. It comes from the internal digests and is shown for reference; your project cannot call it.</p></div>';
    else if (r && r.kind === 'internal') asides += '<div class="aside"><span class="t">Internal</span><p>Only code inside its own module can use this' + (r.from !== e ? ', because <a href="' + docHref(r.from.key) + '"><code>' + esc(r.from.n) + '</code></a> is internal' : '') + '.</p></div>';
    return '<div class="hero">' + crumbs(e) + '<div class="eyebrow">' + esc(kindLabel(e)) + '</div><h1>' + titleHtml(e) + '</h1>' +
      (abs ? '<p class="abstract">' + inline(abs, e) + '</p>' : '<p class="abstract muted">' + esc(summaryLine(e)) + '</p>') +
      (av.length || b ? '<div class="avail">' + av.join('') + b + '</div>' : '') + asides + '</div>';
  }
  function declarationBlock(e) {
    if (e.k === 'root') return '';
    var cur = declTokens(e);
    if (diffOn() && e.old && e.st && e.st !== 'added') {
      var prev = declTokens(oldView(e));
      if (cur.map(function (x) { return x.t; }).join('') !== prev.map(function (x) { return x.t; }).join('')) {
        markDiff(cur, prev);
        return declHtml(cur, '', 'Current') + declHtml(prev, 'prev', 'Previous (' + state.cmp.slice(1) + ')');
      }
    }
    return declHtml(cur);
  }

  /* characteristics: specifiers by the side they sit on, plus absorbed attributes */
  function entry(term, code, text, sub) { return '<dt class="txt">' + term + (code ? '<span class="code">' + code + '</span>' : '') + '</dt><dd>' + text + (sub ? '<span class="sub">' + sub + '</span>' : '') + '</dd>'; }
  function cgroup(title, entries) { return entries.length ? '<div class="group"><h3>' + esc(title) + '</h3><dl class="dl">' + entries.join('') + '</dl></div>' : ''; }
  function citem(answer, tag, html, conf) {
    return '<div class="citem"><div class="ca"><span class="cans">' + answer + '</span>' + (tag ? '<code class="ctag">' + tag + '</code>' : '') + '</div>' + (html ? '<p>' + html + confMark(conf) + '</p>' : '') + '</div>';
  }
  function crow(label, items) {
    items = items.filter(Boolean);
    return items.length ? '<div class="crow"><div class="clabel">' + esc(label) + '</div><div class="cval">' + items.join('') + '</div></div>' : '';
  }
  function specItem(name, pos, tagPrefix) { var i = specInfo(name, pos); return citem(esc(i.short), tagPrefix + '&lt;' + esc(name) + '&gt;', esc(i.text), i.conf); }
  function ownerCode(pt) { return pt ? '<a href="' + docHref(pt.key) + '"><code>' + esc(pt.n) + '</code></a>' : ''; }
  function implItem(e) {
    var pt = parentType(e), p;
    if (has(e.lhs, 'native')) return specItem('native', 'definition', '');
    if (e.body) { p = phrase(pt ? 'impl.verse_body_member' : 'impl.verse_body'); return citem(p.short, '= external {}', p.html, p.conf); }
    if (pt && pt.k === 'interface') { p = phrase('impl.none_interface', { owner: ownerCode(pt) }); return citem(p.short, '', p.html, p.conf); }
    p = phrase(pt ? 'impl.none_class' : 'impl.none_other');
    return citem(p.short, '', p.html, p.conf);
  }
  function valueItem(e) {
    var pt = parentType(e), p;
    if (e.val) { p = phrase('value.literal'); return citem('<span class="mono">' + exprHtml(e.val) + '</span>', '', p.html, p.conf); }
    if (e.dv) { p = phrase(pt ? 'value.default' : 'value.module'); return citem(p.short, '= external {}', p.html, p.conf); }
    if (!pt) return '';
    if (pt.k === 'interface') { p = phrase('value.required_interface', { owner: ownerCode(pt) }); return citem(p.short, '', p.html, p.conf); }
    p = phrase('value.required');
    return citem(p.short, '', p.html, p.conf);
  }
  function characteristics(e) {
    if (e.k === 'root') return '';
    var rows = [], kw = e.k === 'attribute' ? 'class' : e.k, p;
    if (e.k !== 'case') {
      var acc = ownAccess(e), r = restriction(e), A = [];
      if (acc) A.push(specItem(acc, 'definition', ''));
      else if (has(e.lhs, 'override')) { p = phrase('access.override'); A.push(citem(p.short, '', p.html, p.conf)); }
      else { p = phrase('access.default'); A.push(citem('Same module only', '', p.html, p.conf)); }
      if (r && r.from !== e && r.kind !== 'digest') {
        p = phrase('access.limited_by', { what: TYPES[r.from.k] && r.from.k !== 'module' ? 'type' : 'module', label: r.kind === 'epic' ? 'Epic internal' : 'internal' });
        A.push(citem('Limited by ' + ownerCode(r.from), '', p.html, p.conf));
      }
      rows.push(crow('Who can use it', A));
    }
    if (e.k === 'var') {
      var wa = (e['var'] || []).filter(function (s) { return ACCESS_NAMES[s]; })[0];
      if (wa) rows.push(crow('Who can change it', [specItem(wa, 'var', 'var')]));
      else { p = phrase('access.var_default'); rows.push(crow('Who can change it', [citem(p.short, '', p.html, p.conf)])); }
    }
    var rhs = e.rhs || [];
    rows.push(crow('Who can create one', rhs.filter(function (s) { return ACCESS_NAMES[s]; }).map(function (s) { return specItem(s, 'type_keyword', kw); })));
    rows.push(crow('Creating one', rhs.filter(function (s) { return EFFECTS[s]; }).map(function (s) { return specItem(s, 'type_keyword', kw); })));
    rows.push(crow(TYPES[e.k] ? 'Type traits' : 'Traits', rhs.filter(function (s) { return !ACCESS_NAMES[s] && !EFFECTS[s]; }).map(function (s) { return specItem(s, 'type_keyword', kw); })
      .concat((e.lhs || []).filter(function (s) { return !ACCESS_NAMES[s] && s !== 'native'; }).map(function (s) { return specItem(s, 'definition', ''); }))));
    var tps = typeParams(e);
    if (!TYPES[e.k]) tpUsed([e.dt, e.rt, e.val].concat((e.pa || []).map(function (q) { return q.t; }))).forEach(function (n) { if (TPC[n].owner !== e) rows.push(crow('Type parameters', [citem('<span class="mono">' + esc(n) + '</span>', esc(n + (TPC[n].c ? ': ' + plainType(TPC[n].c) : '')), tpNote([n], e), 'stated')])); });
    rows.push(crow('Type parameters', tps.map(function (x) {
      var m = /^(\w+)\((.*)\)$/.exec(x.c), kind = x.c === 'type' ? 'type' : m ? m[1] : '', target = m ? '<span class="mono">' + exprHtml(m[2]) + '</span>' : '';
      var ph = phrase('constraint.' + kind, { target: target });
      return citem('<span class="mono">' + esc(x.n) + '</span>', esc(x.n) + ': ' + esc(plainType(x.c)), ph.html || '', ph.conf);
    })));
    var cond = [], pn = parentNotes(e);
    Object.keys(pn).forEach(function (path) {
      var pe = W().byKey[path], nm = pe ? ownerCode(pe) : '<code>' + esc(last(path)) + '</code>';
      cond.push(citem('From Fortnite ' + verNum(pn[path]), '@available', (pe && pe.k === 'interface' ? 'Conforms to ' : 'Inherits from ') + nm + ' only in projects uploaded with Fortnite ' + verNum(pn[path]) + ' or later. Older projects see the type without it.', 'stated'));
    });
    (e.pa || []).forEach(function (q) { if (q.since) cond.push(citem('From Fortnite ' + verNum(q.since), '@available', 'The parameter <code>' + esc(q.n || '_') + '</code> exists only in projects uploaded with Fortnite ' + verNum(q.since) + ' or later.', 'stated')); });
    rows.push(crow('Conditional parts', cond));
    if (FUNCS[e.k]) rows.push(crow('Implementation', [implItem(e)]));
    else if (has(e.lhs, 'native')) rows.push(crow('Implementation', [specItem('native', 'definition', '')]));
    if (e.k === 'data' || e.k === 'var') rows.push(crow('Initial value', [valueItem(e)]));
    if (FUNCS[e.k]) {
      var order = { suspends: 0, decides: 1, predicts: 2 }, efs = (e.ef || []).slice().sort(function (a, b) { return (a in order ? order[a] : 9) - (b in order ? order[b] : 9); });
      if (efs.length) rows.push(crow('Effects', efs.map(function (s) { return specItem(s, 'effect', '(&hellip;)'); })));
      else { p = phrase('effects.none'); rows.push(crow('Effects', [citem('Default effects', '', p.html, p.conf)])); }
    }
    rows.push(crow('Networking', (e.at || []).filter(function (a) { return NET_ATTRS[a.n]; }).map(function (a) {
      var label = { replicated: 'Replicated', replicatable: 'Can be replicated', transient: 'Runtime only' }[a.n];
      var extra = a.n === 'replicated' && /RepNotify/.test(a.a) ? ' Clients are notified when the copied value changes (RepNotify).' : '';
      return citem(label, '@' + esc(a.n) + (a.a ? '(' + esc(plainType(a.a)) + ')' : ''), esc(attrMeaning(a.n) + extra), attrConf(a.n));
    })));
    rows.push(crow('Native name', (e.at || []).filter(function (a) { return ENGINE_ATTRS[a.n] === 'Native binding'; }).map(function (a) {
      return citem('<span class="mono">' + esc(unquote(a.a)) + '</span>', '@' + esc(a.n), esc(attrMeaning(a.n)), attrConf(a.n));
    })));
    rows.push(crow('Engine notes', (e.at || []).filter(function (a) { return ENGINE_ATTRS[a.n] === 'Engine detail'; }).map(function (a) {
      return citem(esc(cap(a.n.replace(/_/g, ' '))), '@' + esc(a.n) + (a.a ? '(' + esc(plainType(a.a)) + ')' : ''), esc(attrMeaning(a.n) || 'No source describes it.'), attrMeaning(a.n) ? attrConf(a.n) : 'observed');
    })));
    var html = rows.join('');
    return html ? '<div class="ctable">' + html + '</div>' : '';
  }
  function editorSection(e) {
    var list = (e.at || []).filter(function (a) { return EDITOR_ATTRS[a.n]; });
    if (!list.length) return '';
    var rows = [];
    list.forEach(function (a) {
      var cls = attrClass(a.n), tag = cls ? '<a href="' + docHref(cls.key) + '">@' + esc(a.n) + '</a>' : '@' + esc(a.n);
      var f = a.f || {};
      if (/^editable/.test(a.n)) {
        var what = { editable: 'Editable property', editable_number: 'Number field', editable_slider: 'Slider', editable_text_box: 'Text box', editable_container: 'Editable list', editable_option: 'Optional value', editable_vector_number: 'Vector fields', editable_vector_slider: 'Vector sliders' }[a.n] || cap(a.n.replace(/_/g, ' '));
        rows.push(entry(what, tag + (a.a ? '(' + esc(plainType(a.a)) + ')' : ''), esc(attrMeaning(a.n))));
        if (f.MinValue != null || f.MaxValue != null) rows.push(entry('Range', '', esc((f.MinValue != null ? prettyNum(f.MinValue) : 'No minimum') + ' to ' + (f.MaxValue != null ? prettyNum(f.MaxValue) : 'no maximum'))));
        Object.keys(f).forEach(function (k) { if (k === 'MinValue' || k === 'MaxValue') return; rows.push(entry(k.replace(/([a-z])([A-Z])/g, '$1 $2'), '', '<span class="mono">' + exprHtml(f[k]) + '</span>', esc((semAttr(a.n) || { fields: {} }).fields[k] || ''))); });
      } else if (a.n === 'hide_in_editor') rows.push(entry('Hidden in the editor', tag, esc(attrMeaning(a.n))));
      else if (a.n === 'units') rows.push(entry('Unit', tag, esc(unquote(a.a))));
      else rows.push(entry({ category: 'Category', tool_tip: 'Tooltip', display_name: 'Display name' }[a.n] || a.n, tag, esc(unquote(a.a) || Object.keys(f).map(function (k) { return unquote(f[k]); }).join(', '))));
    });
    return '<dl class="dl">' + rows.join('') + '</dl>';
  }

  /* structured change list (diff mode) */
  function changesFor(e) {
    var out = [];
    if (e.st === 'added') return [['added', 'Added in ' + state.rel.slice(1) + '.']];
    var o = e.old;
    if (o) {
      var nowP = e.pr || [], wasP = o.pr || [];
      nowP.filter(function (x) { return wasP.indexOf(x) < 0; }).forEach(function (x) { var t = W().byKey[refPath(x)]; out.push(['added', (t && t.k === 'interface' ? 'Now implements ' : 'Now inherits from ') + '<code>' + esc(plainType(x)) + '</code>.']); });
      wasP.filter(function (x) { return nowP.indexOf(x) < 0; }).forEach(function (x) { out.push(['removed', 'No longer derives from <code>' + esc(plainType(x)) + '</code>.']); });
      [['lhs', 'on the name', 'definition'], ['rhs', 'on the type keyword', 'type_keyword'], ['var', 'on var', 'var'], ['ef', 'as an effect', 'effect']].forEach(function (side) {
        var now = e[side[0]] || [], was = o[side[0]] || [];
        now.filter(function (s) { return was.indexOf(s) < 0; }).forEach(function (s) { out.push(['added', 'Added <code>&lt;' + esc(s) + '&gt;</code> ' + side[1] + '.<span class="was">' + esc(semSpec(s, side[2])) + '</span>']); });
        was.filter(function (s) { return now.indexOf(s) < 0; }).forEach(function (s) { out.push(['removed', 'Removed <code>&lt;' + esc(s) + '&gt;</code> ' + side[1] + '.']); });
      });
      if (JSON.stringify(e.pa || null) !== JSON.stringify(o.pa || null)) out.push(['modified', 'Parameters changed.']);
      if ((e.rt || '') !== (o.rt || '')) out.push(['modified', 'Return type is now <code>' + esc(plainType(e.rt)) + '</code>.<span class="was">Was <code>' + esc(plainType(o.rt)) + '</code>.</span>']);
      if ((e.dt || '') !== (o.dt || '')) out.push(['modified', 'Type is now <code>' + esc(plainType(e.dt)) + '</code>.<span class="was">Was <code>' + esc(plainType(o.dt)) + '</code>.</span>']);
      var an = (e.at || []).map(function (a) { return a.n; }), ao = (o.at || []).map(function (a) { return a.n; });
      an.filter(function (n) { return ao.indexOf(n) < 0; }).forEach(function (n) {
        if (n === 'deprecated') { var d = attrOf(e, 'deprecated'); out.push(['deprecated', 'Deprecated' + (d.f && d.f.Message ? ': ' + inline(unquote(d.f.Message), e) : '.')]); }
        else if (n === 'experimental') out.push(['modified', 'Now experimental.']);
        else out.push(['added', 'Added <code>@' + esc(n) + '</code>.']);
      });
      ao.filter(function (n) { return an.indexOf(n) < 0; }).forEach(function (n) {
        if (n === 'experimental') out.push(['modified', 'No longer experimental.']);
        else if (n === 'deprecated') out.push(['modified', 'No longer deprecated.']);
        else out.push(['removed', 'Removed <code>@' + esc(n) + '</code>.']);
      });
      (e.at || []).forEach(function (a) {
        var b = (o.at || []).filter(function (x) { return x.n === a.n; })[0];
        if (!b || JSON.stringify(a.f) === JSON.stringify(b.f)) return;
        Object.keys(Object.assign({}, a.f, b.f)).forEach(function (k) { if ((a.f || {})[k] !== (b.f || {})[k]) out.push(['modified', '<code>@' + esc(a.n) + '</code> ' + esc(k) + ' is now ' + esc(prettyNum((a.f || {})[k] || 'unset')) + '.<span class="was">Was ' + esc(prettyNum((b.f || {})[k] || 'unset')) + '.</span>']); });
      });
      if ((o.since || null) !== (e.since || null)) out.push(['modified', 'Available from Fortnite ' + verNum(e.since) + '.']);
    }
    var kids = contentKids(e.key), add = 0, mod = 0, dep = 0, rem = (W().removedBy[e.key] || []).filter(shown).length;
    kids.forEach(function (k) { if (k.st === 'added') add++; else if (k.st === 'modified') mod++; else if (k.st === 'deprecated') dep++; });
    var bits = [];
    if (add) bits.push(add + ' added'); if (mod) bits.push(mod + ' modified'); if (dep) bits.push(dep + ' deprecated'); if (rem) bits.push(rem + ' removed');
    if (bits.length) out.push(['modified', 'Members: ' + bits.join(', ') + '. <a href="javascript:void(0)" data-jump="topics">See Topics</a>']);
    return out;
  }
  function changesBlock(e) {
    if (!diffOn() || !e.st) return '';
    var list = changesFor(e);
    return list.length ? '<div class="changes-list" aria-label="Changes since ' + state.cmp.slice(1) + '">' + list.map(function (c) { return '<div class="chg">' + coin(c[0]) + '<div>' + c[1] + '</div></div>'; }).join('') + '</div>' : '';
  }

  /* ---------- pages ---------- */
  function pageDoc(key) {
    var e = W().byKey[key];
    TPC = {};
    if (e) setTypeParams(e);
    if (!e) {
      var gone = diffOn() && W().removed.filter(function (r) { return r.key === key; })[0];
      return '<div class="hero"><h1>Not in ' + esc(state.rel.slice(1)) + '</h1><p class="abstract">' + (gone ? esc(gone.n) + ' was removed after ' + esc(state.cmp.slice(1)) + '. <a href="' + goneHref(gone) + '">Read its ' + esc(state.cmp.slice(1)) + ' page</a>.' : 'This declaration is not part of ' + esc(state.gfs) + ' ' + esc(state.rel.slice(1)) + (state.internal ? '' : ', or it is only in the internal digests') + '.') + (state.rel !== LATEST ? ' <a href="' + href(state.route, { rel: LATEST, cmp: null }) + '">Show it in ' + esc(LATEST.slice(1)) + '</a>.' : '') + '</p></div>' + footer();
    }
    if (!visible(e)) return '<div class="hero"><div class="eyebrow">' + esc(kindLabel(e)) + '</div><h1>' + esc(titleText(e)) + '</h1><p class="abstract">This comes from the internal digests. Turn on "Include internal digests" in the release menu to read it.</p></div>' + footer();
    var top = hero(e) + declarationBlock(e) + changesBlock(e) + (e.k === 'root' ? '' : '<hr class="rule">');
    if (e.k === 'root' || e.k === 'module') return top + pageModule(e);
    if (TYPES[e.k]) return top + pageType(e);
    return top + pageMember(e);
  }
  function pageModule(e) {
    var kids = contentKids(e.key), g = '';
    GROUP_ORDER.forEach(function (x) { g += group(KINDS[x[0]].plural, kids.filter(function (k) { return k.k === x[0]; }).sort(byName)); });
    if (diffOn()) g += group('Removed since ' + state.cmp.slice(1), (W().removedBy[e.key] || []).filter(shown).sort(byName), { gone: true });
    var html = section('topics', 'Topics', g);
    if (e.k === 'module') html += '<p style="color:var(--text-2);font-size:15px;margin-top:40px">To use it, add <code>using { ' + esc(e.p) + ' }</code> to your file.</p>';
    return html + footer();
  }
  function pageType(e) {
    var kids = contentKids(e.key), html = '';
    var doc = renderDoc(e);
    html += section('overview', 'Overview', doc ? '<div class="prose">' + doc + '</div>' : '');
    if (e.k === 'attribute') html += section('usage', 'Usage', attributeUsage(e));
    html += section('editor', 'In the Editor', editorSection(e));
    var isOv = function (x) { return (x.lhs || []).indexOf('override') >= 0; }, g = '';
    GROUP_ORDER.forEach(function (x) { if (TYPES[x[0]]) return; g += group(KINDS[x[0]].plural, kids.filter(function (k) { return k.k === x[0] && !isOv(k); }).sort(byName)); });
    g += group('Overrides', kids.filter(isOv).sort(byName));
    g += group('Nested Types', kids.filter(function (k) { return TYPES[k.k]; }).sort(byName));
    if (diffOn()) g += group('Removed since ' + state.cmp.slice(1), (W().removedBy[e.key] || []).filter(shown).sort(byName), { gone: true });
    html += section('topics', 'Topics', g);
    html += section('characteristics', 'Characteristics', characteristics(e));
    var pr = (e.pr || []).map(function (x) { return W().byKey[refPath(x)]; }).filter(visible);
    var subs = (W().subs[e.key] || []).filter(shown).sort(byName), rel = '';
    var inh = pr.filter(function (x) { return x.k !== 'interface'; }), imp = pr.filter(function (x) { return x.k === 'interface'; });
    if ((e.pr || []).indexOf('attribute') >= 0) rel += '<div class="group"><h3>Inherits From</h3><ul class="rel"><li>attribute</li></ul></div>';
    var pn = parentNotes(e);
    if (inh.length) rel += '<div class="group"><h3>Inherits From</h3>' + relList(inh, false, pn) + '</div>';
    if (imp.length) rel += '<div class="group"><h3>Conforms To</h3>' + relList(imp, false, pn) + '</div>';
    if (subs.length) rel += '<div class="group"><h3>' + (e.k === 'interface' ? 'Conforming Types' : 'Inherited By') + '</h3>' + relGrouped(subs) + '</div>';
    html += section('relationships', 'Relationships', rel);
    html += section('see-also', 'See Also', seeAlso(e));
    return html + footer();
  }
  function attributeUsage(e) {
    var name = attrBase(e);
    var scopes = (e.at || []).filter(function (a) { return /^attribscope_/.test(a.n); }).map(function (a) { return a.n.replace('attribscope_', ''); });
    var fields = contentKids(e.key).filter(function (k) { return k.k === 'data' || k.k === 'var'; });
    var ex = [tk('@' + name, 's-at')];
    if (fields.length) { ex.push(tk(' { ')); fields.forEach(function (f, i) { if (i) ex.push(tk('; ')); ex.push(tk(f.n)); ex.push(tk(' := ')); ex.push(tk('\u2026', 's-cm')); }); ex.push(tk(' }')); }
    var users = (W().attrUse[name] || []).concat(name !== e.n ? (W().attrUse[e.n] || []) : []).filter(shown);
    var SC = { 'class': 'classes', struct: 'structures', data: 'data members', 'function': 'functions', 'enum': 'enumerations', 'interface': 'interfaces', module: 'modules', enumerator: 'enumeration cases', typedefinition: 'type definitions' };
    var html = declHtml(ex);
    if (scopes.length) html += '<p style="margin-top:14px">You can put it on ' + esc(scopes.map(function (s) { return SC[s] || s; }).join(', ').replace(/, ([^,]*)$/, ' and $1')) + '.</p>';
    html += '<div class="group" style="padding-top:18px"><h3>Used in this release</h3>' + (users.length ? '<p style="margin:0 0 10px;color:var(--text-2)">' + plural(users.length, 'declaration', 'declarations') + '</p>' + relGrouped(users, true, 'declaration') : '<p style="margin:0;color:var(--text-2)">Not used in the loaded digests.</p>') + '</div>';
    return html;
  }
  function seeAlso(e) {
    var tokens = e.n.split('_').filter(function (t) { return t.length > 2 && t !== 'fort'; });
    var sibs = contentKids(e.par).filter(function (x) { return x.key !== e.key && x.k === e.k; });
    var sc = sibs.map(function (x) { var n = 0; tokens.forEach(function (t) { if (x.n.indexOf(t) >= 0) n++; }); return [n, x]; }).filter(function (s) { return s[0] > 0; });
    sc.sort(function (a, b) { return b[0] - a[0] || byName(a[1], b[1]); });
    var list = sc.slice(0, 5).map(function (s) { return s[1]; });
    return list.length ? group('Related ' + KINDS[e.k].plural, list) : '';
  }
  function pageMember(e) {
    var html = '';
    if (FUNCS[e.k]) {
      var prm = (e.rc ? ['<dt>' + esc(e.rc.n) + '</dt><dd><span class="mono">' + exprHtml(e.rc.t) + '</span><span class="sub">The value the method is called on.</span></dd>'] : [])
        .concat((e.pa || []).map(function (p) { return '<dt>' + (p.named ? '?' : '') + esc(p.n || '_') + (p.since ? ' ' + sinceNote(p.since) : '') + '</dt><dd><span class="mono">' + exprHtml(p.t) + '</span>' + (tpUsed([p.t]).length ? '<span class="sub">' + tpNote([p.t], e) + '</span>' : '') + (p.named || p.opt ? '<span class="sub">' + (p.named ? phrase('param.named', { name: esc(p.n) }).html + ' ' : '') + (p.opt ? (p.def ? 'Optional; defaults to <code>' + esc(plainType(p.def)) + '</code>.' : phrase('param.optional').html) : '') + '</span>' : '') + '</dd>'; }));
      html += section('parameters', 'Parameters', prm.length ? '<dl class="dl">' + prm.join('') + '</dl>' : '');
      if (e.rt && e.rt !== 'void') html += section('return', 'Return Value', '<p class="mono" style="margin:0">' + exprHtml(e.rt) + '</p>' + (tpUsed([e.rt]).length ? '<p style="color:var(--text-2);margin:6px 0 0">' + tpNote([e.rt], e) + '</p>' : '') + ((e.ef || []).indexOf('decides') >= 0 ? '<p style="color:var(--text-2);margin:6px 0 0">Fails instead of returning when there is no result; call it in a failure context such as <code>if</code>.</p>' : ''));
      else if ((e.ef || []).indexOf('decides') >= 0) html += section('return', 'Return Value', '<p style="margin:0">Succeeds or fails; there is no value. Call it in a failure context such as <code>if</code>.</p>');
    } else if (e.k === 'event') html += section('payload', 'Payload', '<p class="mono" style="margin:0">' + exprHtml((e.dt || '').replace(/^listenable\((.*)\)$/, '$1')) + '</p>' + (tpUsed([e.dt]).length ? '<p style="color:var(--text-2);margin:6px 0 0">' + tpNote([e.dt], e) + '</p>' : '') + '<p style="color:var(--text-2);margin:6px 0 0">The value each signal carries. Wait for it with <code>Await()</code> or listen with <code>Subscribe()</code>.</p>');
    var doc = renderDoc(e);
    html += section('discussion', 'Discussion', doc ? '<div class="prose">' + doc + '</div>' : '');
    html += section('editor', 'In the Editor', editorSection(e));
    html += section('characteristics', 'Characteristics', characteristics(e));
    var pt = parentType(e), rel = '';
    if (pt && (e.lhs || []).indexOf('override') >= 0) {
      var base = null; (pt.pr || []).map(refPath).some(function (p) { base = memberOf(W().byKey[p], e.n, 0); return !!base; });
      if (base) rel += group('Overrides', [base]);
    }
    var holder = pt || W().byKey[e.par];
    if (holder) {
      var cat = KINDS[e.k].kc, sibs = contentKids(holder.key).filter(function (x) { return x.key !== e.key && KINDS[x.k] && KINDS[x.k].kc === cat; }).sort(byName).slice(0, 6);
      if (sibs.length) rel += group(KINDS[e.k].plural + ' in ' + holder.n, sibs);
    }
    html += section('see-also', 'See Also', rel);
    return html + footer();
  }
  function inChScope(e) {
    var sc = state.chScope;
    if (sc === 'all') return true;
    if (sc === 'modules') return e.k === 'module';
    if (sc === 'types') return !!TYPES[e.k] && e.k !== 'module';
    if (TYPES[e.k]) return false;
    return (parentKind(e) === 'module') === (sc === 'globals');
  }
  function parentKind(e) {
    var w = W();
    if (!w.kindOf) { w.kindOf = {}; w.list.concat(w.removed).forEach(function (x) { w.kindOf[x.key] = x.k; }); }
    return w.kindOf[e.par] || 'module';
  }
  function counts() {
    var c = { added: 0, modified: 0, deprecated: 0, removed: 0 }, w = W();
    w.list.forEach(function (e) { if (shown(e) && e.st && inChScope(e)) c[e.st]++; });
    w.removed.forEach(function (e) { if (shown(e) && inChScope(e)) c.removed++; });
    return c;
  }
  function chUnit(n) { return CH_SCOPES[state.chScope][n === 1 ? 2 : 1]; }
  function chScopeSeg() {
    return '<div class="seg ch-scope" role="group" aria-label="Count">' + Object.keys(CH_SCOPES).map(function (k) { return '<button type="button" data-chscope="' + k + '" aria-pressed="' + (state.chScope === k) + '">' + CH_SCOPES[k][0] + '</button>'; }).join('') + '</div>';
  }
  function pageHome() {
    var w = W(), c = null, prev = prevRelease(state.rel);
    if (prev) { var saveCmp = state.cmp; state.cmp = prev; c = counts(); state.cmp = saveCmp; w = W(); }
    var cards = ROOTS.map(function (r) {
      var mods = 0, types = 0; w.list.forEach(function (e) { if (!visible(e) || e.p.indexOf(r + '/') !== 0) return; if (e.k === 'module') mods++; else if (TYPES[e.k]) types++; });
      return '<a class="card colored" href="' + docHref(r) + '"><span class="tier">' + esc(TIER_LABEL[ROOT_TIER[r]] || '') + '</span><span class="t">' + kicon('root', 'lg') + esc(r.slice(1)) + '</span><span class="d">' + (phrase('root.' + r).html || phrase('root.fallback', { name: esc(r.slice(1)) }).html) + '</span><span class="n">' + mods + ' modules, ' + types + ' types</span></a>';
    }).join('');
    var html = '<div class="hero"><div class="eyebrow">' + esc(state.gfs) + ' &middot; Fortnite ' + state.rel.slice(1) + '</div><h1>UEFN Digest Docs</h1><p class="abstract">The Verse API digests that ship with UEFN, as readable documentation. Pick a feature set and release, compare releases, and include the internal digests when you need them.</p>' +
      '<button class="hero-search" data-open-search><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.5"/><path d="M11.6 11.6 16 16"/></svg>Search symbols<kbd>S</kbd></button></div>' +
      '<section class="block" style="padding-top:12px"><h2>Digests</h2><div class="cards">' + cards + '</div></section>';
    if (c) html += '<section class="block"><h2>What\'s New in ' + esc(state.rel.slice(1)) + '</h2>' + chScopeSeg() + '<div class="tiles">' + ['added', 'modified', 'deprecated', 'removed'].map(function (s) { return '<a class="tile" href="' + href('/changes', { cmp: prev }) + '"><span class="l">' + coin(s) + CHANGE[s][0] + '</span><span class="n">' + c[s].toLocaleString('en-US') + '</span><span class="l">' + chUnit(c[s]) + ' since ' + esc(prev.slice(1)) + '</span></a>'; }).join('') + '</div></section>';
    return html + footer();
  }
  function pageChanges() {
    var cmp = diffOn() ? state.cmp : prevRelease(state.rel);
    if (!cmp) return '<div class="hero"><h1>API Changes</h1><p class="abstract">' + esc(state.rel.slice(1)) + ' is the oldest release here, so there is nothing to compare it with.</p></div>' + footer();
    var saveCmp = state.cmp; state.cmp = cmp;
    var w = W(), c = counts(), q = state.chFilter.trim(), active = Object.keys(state.chKinds).filter(function (k) { return state.chKinds[k]; });
    var entries = w.list.filter(function (e) { return shown(e) && e.st && inChScope(e); }).concat(w.removed.filter(function (e) { return shown(e) && inChScope(e); }));
    entries = entries.filter(function (e) { if (active.length && active.indexOf(e.st) < 0) return false; return !q || !!fuzzy(q, e); });
    var byMod = {}; entries.forEach(function (e) { (byMod[e.par] = byMod[e.par] || []).push(e); });
    var mods = Object.keys(byMod).sort(), ORD = ['modified', 'added', 'deprecated', 'removed'];
    var html = '<div class="hero"><div class="eyebrow">' + esc(state.gfs) + '</div><h1>What\'s New in ' + esc(state.rel.slice(1)) + '</h1><p class="abstract">Changed ' + CH_SCOPES[state.chScope][1] + ' since ' + esc(cmp.slice(1)) + '. Open one to read its changes in detail.</p><div class="avail"><span class="it">' + (state.internal ? 'Public and internal digests' : 'Public digests') + '</span></div></div>' +
      '<section class="block" style="padding-top:8px">' + chScopeSeg() + '<div class="tiles">' + ORD.map(function (s) { return '<button type="button" class="tile" data-ckind="' + s + '" aria-pressed="' + !!state.chKinds[s] + '"><span class="l">' + coin(s) + CHANGE[s][0] + '</span><span class="n">' + c[s].toLocaleString('en-US') + '</span><span class="l">' + chUnit(c[s]) + '</span></button>'; }).join('') + '</div>' +
      '<div class="fbox inline-filter"><label class="fline"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M4.5 8h7M7 12.5h2"/></svg><span class="sr">Filter changes</span><input id="chFilter" type="search" placeholder="Filter" value="' + esc(state.chFilter) + '" autocomplete="off"><span class="count">' + entries.length + '</span></label></div>';
    mods.forEach(function (m, i) {
      var list = byMod[m].sort(function (a, b) { return ORD.indexOf(a.st) - ORD.indexOf(b.st) || byName(a, b); });
      var cnt = {}; list.forEach(function (e) { cnt[e.st] = (cnt[e.st] || 0) + 1; });
      html += '<details class="mod"' + (i < 10 || q || active.length ? ' open' : '') + '><summary><svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5 6.5 5 3 8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>' + esc((m || '').replace(/^\//, '')).replace(/\//g, '/<wbr>') + '</span><span class="cnt">' +
        ORD.filter(function (s) { return cnt[s]; }).map(function (s) { return '<span>' + coin(s) + cnt[s] + '</span>'; }).join('') + '</span></summary><div class="items">' +
        list.map(function (e) {
          var gone = e.st === 'removed', why = gone ? [] : changesFor(e).slice(0, 2).map(function (x) { return x[1].replace(/<span class="was">.*?<\/span>/g, '').replace(/<a [^>]*data-jump[^>]*>.*?<\/a>/g, '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'); });
          return item(e, { gone: gone, extra: esc(why.join(' ')) });
        }).join('') + '</div></details>';
    });
    state.cmp = saveCmp; W();
    return html + '</section>' + footer();
  }
  function pageKinds() {
    var c = {}; W().list.forEach(function (e) { if (visible(e)) c[e.k] = (c[e.k] || 0) + 1; });
    return '<div class="hero"><h1>Symbol Kinds</h1><p class="abstract">Each kind of declaration has its own icon. Icons are gray on pages and tinted in the navigator and search.</p></div>' +
      '<section class="block" style="padding-top:8px"><div class="kinds colored">' + Object.keys(KINDS).map(function (k) { return '<div class="kind-card">' + kicon(k, 'lg') + '<div><b>' + esc(KINDS[k].label) + '</b><span>' + esc(KINDS[k].desc) + '</span><br><span>' + (k === 'union' ? 'Expected with a later Verse release' : (c[k] || 0) + ' in this release') + '</span></div></div>'; }).join('') + '</div></section>' +
      '<section class="block"><h2>Change Markers</h2><div class="changes-list" style="margin-top:0">' + ['added', 'modified', 'deprecated', 'removed'].map(function (s) { return '<div class="chg">' + coin(s) + '<div><b>' + CHANGE[s][0] + '</b>: ' + { added: 'new since the compared release.', modified: 'its declaration, attributes or members changed.', deprecated: 'newly marked deprecated.', removed: 'in the compared release, gone now.' }[s] + '</div></div>'; }).join('') + '</div></section>' +
      '<section class="block"><h2>Access Labels</h2><dl class="dl">' + entry('<span class="badge epic">Epic internal</span>', '&lt;epic_internal&gt;', phrase('label.epic').html) + entry('<span class="badge int">Internal</span>', '&lt;internal&gt;', phrase('label.internal').html) + entry('<span class="badge int">Internal digest</span>', '', phrase('label.digest').html) + '</dl></section>' + footer();
  }
  function pageAbout() {
    return '<div class="hero"><h1>About</h1></div><div class="prose">' +
      '<p>An unofficial reader for the Verse API digests that UEFN generates. It is not affiliated with, endorsed by or connected to Epic Games. Fortnite, UEFN, Unreal Engine and Verse are trademarks of their owners.</p>' +
      '<p>The digests are Epic\'s generated output, reformatted for reading and comparing. Declarations and comments are Epic\'s words; the explanations of specifiers and attributes are ours.</p>' +
      '<p>This is not offered as a website or a service. It is a set of files you open in your own browser. Nothing is collected and nothing is sent anywhere.</p>' +
      '<p>Provided as is, for study and comparison, without warranty. Check the digests of your own UEFN install before relying on anything here.</p>' +
      '<p>The letters in the symbol kind icons are drawn from the outlines of Cascadia Mono by Microsoft, used under the SIL Open Font License 1.1.</p>' +
      '<h3 class="doc-h">Releases</h3><p>Each release comes from the digests of this Fortnite build:</p><ul>' + (M.releases || []).map(function (r) { return '<li>' + esc(r.id.slice(1)) + (r.date ? ' (' + esc(r.date) + ')' : '') + (r.build ? ': <code>' + esc(r.build) + '</code>' : '') + '</li>'; }).join('') + '</ul></div>' + footer();
  }

  /* ---------- quick search ---------- */
  var qs = { scope: 'all', sel: 0, res: [] };
  function openSearch() { closePops(); $('qsScrim').classList.add('open'); renderScope(); runSearch(); setTimeout(function () { $('qsInput').focus(); $('qsInput').select(); }, 0); }
  function closeSearch() { $('qsScrim').classList.remove('open'); }
  function renderScope() {
    var s = [['all', 'All'], ['types', 'Types'], ['members', 'Members'], ['modules', 'Modules'], ['attrs', 'Attributes'], ['suspends', 'Async'], ['decides', 'Failable'], ['predicts', 'Predicts']];
    if (diffOn()) s.push(['changed', 'Changed']);
    $('qsScope').innerHTML = s.map(function (x) { return '<button type="button" class="tag" data-scope="' + x[0] + '" aria-pressed="' + (qs.scope === x[0]) + '">' + x[1] + '</button>'; }).join('');
  }
  function runSearch() {
    var q = $('qsInput').value, out = [];
    var fxScope = qs.scope === 'suspends' || qs.scope === 'decides' || qs.scope === 'predicts';
    if (!q.trim() && fxScope) {
      W().list.forEach(function (e) { if (visible(e) && hasMark(e, qs.scope)) out.push({ e: e, s: 0, idx: [] }); });
      out.sort(function (a, b) { return byName(a.e, b.e); });
      qs.res = out.slice(0, 200); qs.sel = 0;
      $('qsCount').textContent = plural(out.length, 'function', 'functions') + (out.length > 200 ? ', first 200 shown' : '');
      renderResults(); return;
    }
    if (!q.trim()) { $('qsList').innerHTML = '<div class="qs-empty">Type any part of a name. Letters can be spread out: <code>crouch comp</code>, <code>fcc</code>, <code>btn dev</code>. Add a path part to narrow it down: <code>SceneGraph/ent</code>. For a strict lookup, put a name in quotes for that exact name, <code>"player_input"</code>, or turn on <b>Exact</b> so words must match unbroken, case included.</div>'; $('qsCount').textContent = ''; qs.res = []; return; }
    W().list.forEach(function (e) {
      if (!visible(e)) return;
      var sc = qs.scope;
      if (sc === 'types' && !(TYPES[e.k] && e.k !== 'module')) return;
      if (sc === 'members' && TYPES[e.k]) return;
      if (sc === 'modules' && e.k !== 'module') return;
      if (sc === 'attrs' && e.k !== 'attribute') return;
      if ((sc === 'suspends' || sc === 'decides' || sc === 'predicts') && !hasMark(e, sc)) return;
      if (sc === 'changed' && !status(e)) return;
      var m = fuzzy(q, e); if (!m) return;
      out.push({ e: e, s: m.s + (TYPES[e.k] ? 8 : 0) - (isDeprecated(e) ? 15 : 0), idx: m.idx });
    });
    out.sort(function (a, b) { return b.s - a.s || a.e.p.length - b.e.p.length; });
    qs.res = out.slice(0, 60); qs.sel = 0;
    $('qsCount').textContent = out.length ? plural(out.length, 'result', 'results') : '';
    renderResults();
  }
  function renderResults() {
    if (!qs.res.length) { $('qsList').innerHTML = '<div class="qs-empty">No matches. Try fewer letters, or include the internal digests in the release menu.</div>'; return; }
    $('qsList').innerHTML = qs.res.map(function (r, i) {
      var e = r.e, t = titleText(e), at = t.indexOf(e.n);
      var name = at >= 0 ? esc(t.slice(0, at)) + highlight(e.n, r.idx) + esc(t.slice(at + e.n.length)) : esc(t);
      return '<a class="qs-item" role="option" id="qs-' + i + '" aria-selected="' + (i === qs.sel) + '" href="' + docHref(e.key) + '">' + kicon(e.k) + '<span class="txt"><span class="n">' + name + '</span><span class="p">' + esc(kindLabel(e)) + ' in ' + esc(ancestorsOf(e.key).map(function (k) { return W().byKey[k].n; }).join(' / ')) + '</span></span>' + badges(e) + coin(status(e)) + '</a>';
    }).join('');
    var s = $('qs-' + qs.sel); if (s) s.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- routing ---------- */
  function parseHash() {
    var h = decodeURI(location.hash.slice(1) || '/'), qi = h.indexOf('?');
    var route = qi >= 0 ? h.slice(0, qi) : h, params = {};
    (qi >= 0 ? h.slice(qi + 1) : '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) params[p[0]] = p[1] || ''; });
    state.gfs = GFS.indexOf(params.gfs) >= 0 ? params.gfs : DEFAULT_GFS;
    state.rel = RELEASES.indexOf(params.rel) >= 0 ? params.rel : LATEST;
    state.cmp = RELEASES.indexOf(params.changes) > RELEASES.indexOf(state.rel) && have(params.changes) ? params.changes : '';
    state.internal = params.internal != null ? params.internal === '1' : store('dd.internal') === '1';
    state.route = route || '/';
  }
  function requiredParts() {
    var ids = partIds(state.gfs, state.rel, state.internal);
    if (!ids) return null;
    var cmp = diffOn() ? state.cmp : (state.route === '/' || state.route === '/changes' ? prevRelease(state.rel) : '');
    var more = cmp ? partIds(state.gfs, cmp, state.internal) : null;
    return more ? ids.concat(more) : ids;
  }
  function render() {
    DECLS = [];
    parseHash(); applyTheme(); closePops();
    if (!have(state.rel)) {
      renderNav();
      paint('<div class="hero"><h1>Not downloaded</h1><p class="abstract">' + missingNote(state.rel) + ' <a href="' + href(state.route, { rel: LATEST, cmp: '' }) + '">Read ' + esc(LATEST.slice(1)) + ' instead</a>.</p></div>');
      return;
    }
    var need = requiredParts();
    if (!need) {
      renderNav();
      paint('<div class="hero"><h1>Not in ' + esc(state.rel.slice(1)) + '</h1><p class="abstract">The ' + esc(state.gfs) + ' feature set has no digests in ' + esc(state.rel.slice(1)) + '. <a href="' + href(state.route, { gfs: DEFAULT_GFS }) + '">Show ' + esc(DEFAULT_GFS) + '</a>.</p></div>');
      return;
    }
    var missing = need.filter(function (id) { return !DD.parts[id]; });
    if (missing.length) {
      renderNav();
      paint('<div class="hero"><p class="abstract muted">Loading ' + esc(state.gfs) + ' ' + esc(state.rel.slice(1)) + '&hellip;</p></div>');
      var want = location.hash;
      loadParts(missing, function (ok) {
        if (location.hash !== want) return;
        if (ok) render();
        else paint('<div class="hero"><h1>Could not load the data</h1><p class="abstract">A data file is missing. Download a complete copy again.</p></div>');
      });
      return;
    }
    var key = currentKey();
    if (key) ancestorsOf(key).forEach(function (a) { state.expanded[a] = true; });
    renderNav(); renderTags(); renderTree();
    toc = [];
    var r = state.route, html;
    if (r.indexOf('/doc') === 0) html = pageDoc(key);
    else if (r === '/changes') html = pageChanges();
    else if (r === '/kinds') html = pageKinds();
    else if (r === '/about') html = pageAbout();
    else html = pageHome();
    paint(html);
    layoutDecls();
    $('toc').innerHTML = toc.length > 2 ? '<h4>On This Page</h4>' + toc.map(function (t) { return '<a href="javascript:void(0)" data-jump="' + t[0] + '">' + esc(t[1]) + '</a>'; }).join('') : '';
    var e = key && W().byKey[key];
    document.title = (e ? titleText(e) + ' | ' : '') + 'UEFN Digest Docs';
    document.body.classList.remove('side-open');
  }
  var lastRoute = null;
  window.addEventListener('hashchange', function () { var b = lastRoute; render(); lastRoute = state.route; if (b !== state.route) { window.scrollTo(0, 0); document.querySelector('.main').scrollTop = 0; $('content').focus({ preventScroll: true }); } });

  /* ---------- events ---------- */
  function go(o) { location.hash = href(state.route, o).slice(1); }
  /* Keyboard shortcuts: one list feeds the panel (H or the footer link), so the panel always matches the handler. Advertised
     keys are letters and Ctrl/Cmd combinations, which need no Shift or AltGr on common layouts; / and ? (Shift or AltGr on
     many layouts) stay as unlisted extras. A letter matches the key's own label, or its physical key on non-Latin layouts. */
  function isKey(ev, letter) { var k = ev.key || ''; return k.toLowerCase() === letter || (!/^[a-z]$/i.test(k) && ev.code === 'Key' + letter.toUpperCase()); }
  var MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  var MOD = MAC ? '\u2318' : 'Ctrl';
  var KEYS = [
    ['Search all symbols', [['S'], [MOD, 'K']]],
    ['Filter the navigator', [['F']]],
    ['Move through search results', [['\u2191'], ['\u2193']]],
    ['Open the selected result', [[MAC ? 'Return' : 'Enter']]],
    ['Close search, a menu or the filter', [['Esc']]],
    ['Show these shortcuts', [['H']]]
  ];
  function keysHtml() {
    return '<table class="keys-list"><tbody>' + KEYS.map(function (r) {
      return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + r[1].map(function (combo) { return combo.map(function (k) { return '<kbd>' + esc(k) + '</kbd>'; }).join(' '); }).join('<span class="keys-or">or</span>') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  var keysReturn = null;
  function openKeys() { closePops(); closeSearch(); keysReturn = document.activeElement; $('keysBody').innerHTML = keysHtml(); $('keysScrim').classList.add('open'); setTimeout(function () { document.querySelector('#keysScrim .keys-x').focus(); }, 0); }
  function closeKeys() { $('keysScrim').classList.remove('open'); if (keysReturn && keysReturn.focus) keysReturn.focus(); keysReturn = null; }
  function focusFilter() {
    closePops();
    if (narrow()) document.body.classList.add('side-open'); else document.body.classList.remove('side-hidden');
    setTimeout(function () { var f = $('filterInput'); f.focus(); f.select(); }, 0);
  }
  function narrow() { return window.matchMedia('(max-width: 860px)').matches; }
  /* The filter chips stay open while the filter box is in use. Focus alone cannot carry that: iOS Safari does not focus a
     tapped button, so the field's blur hid the chips before the tap's click arrived. */
  var lastPointer = 'mouse';
  function setFilterOpen(on) { $('fbox').classList.toggle('open', !!on); }
  document.addEventListener('pointerdown', function (ev) { lastPointer = ev.pointerType || 'mouse'; setFilterOpen(!!(ev.target.closest && ev.target.closest('#fbox'))); }, true);
  document.addEventListener('focusin', function (ev) { setFilterOpen(!!(ev.target.closest && ev.target.closest('#fbox'))); });
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var tw = t.closest('[data-tw]');
    var all = t.closest('[data-treeall]');
    if (all) { ev.preventDefault(); closePops(); var br = all.getAttribute('data-branch'); if (br) setBranchOpen(br, all.getAttribute('data-treeall') === 'open'); else setAllOpen(all.getAttribute('data-treeall') === 'open'); return; }
    if (t.closest('#treeMenuBtn')) { ev.preventDefault(); if ($('treeMenu').classList.contains('open')) closePops(); else openTreeMenu(null, $('treeMenuBtn')); return; }
    if (tw && ev.altKey) { ev.preventDefault(); ev.stopPropagation(); setBranchOpen(tw.getAttribute('data-tw'), tw.getAttribute('aria-expanded') !== 'true'); return; }
    if (tw) { ev.preventDefault(); ev.stopPropagation(); (filteringNow() ? state.fexp : state.expanded)[tw.getAttribute('data-tw')] = tw.getAttribute('aria-expanded') !== 'true'; renderTree(); return; }
    var set = t.closest('[data-set]');
    if (set) { var kv = set.getAttribute('data-set').split(':'), o = {}; o[kv[0]] = kv[1]; if (kv[0] === 'rel' && RELEASES.indexOf(state.cmp) <= RELEASES.indexOf(kv[1])) o.cmp = ''; closePops(); go(o); return; }
    var ex = t.closest('[data-exact]');
    if (ex) { ev.preventDefault(); setExact(!state.exact); if (ex.closest('.qs')) $('qsInput').focus(); return; }
    var tag = t.closest('[data-tag]');
    if (tag) { ev.preventDefault(); var k = tag.getAttribute('data-tag'); state.tags[k] = !state.tags[k]; saveTags(); state.fexp = {}; renderTags(); renderTree(); setFilterOpen(true); if (lastPointer === 'mouse') $('filterInput').focus(); return; }
    var sc = t.closest('[data-scope]');
    if (sc) { qs.scope = sc.getAttribute('data-scope'); renderScope(); runSearch(); $('qsInput').focus(); return; }
    var ck = t.closest('[data-ckind]');
    var cs = t.closest('[data-chscope]');
    if (cs) { state.chScope = cs.getAttribute('data-chscope'); store('dd.chscope', state.chScope); paint(state.route === '/changes' ? pageChanges() : pageHome()); return; }
    if (ck) { var s = ck.getAttribute('data-ckind'); state.chKinds[s] = !state.chKinds[s]; paint(pageChanges()); return; }
    var th = t.closest('[data-theme-set]');
    if (th) { state.theme = th.getAttribute('data-theme-set'); store('dd.theme', state.theme); applyTheme(); document.querySelectorAll('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === state.theme)); }); return; }
    if (t.closest('[data-more]')) { var m = t.closest('[data-more]'); m.nextElementSibling.hidden = false; m.remove(); return; }
    var jump = t.closest('[data-jump]');
    if (jump) { ev.preventDefault(); var el = $(jump.getAttribute('data-jump')); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (t.closest('#ctxBtn')) { $('ctxPop').classList.contains('open') ? closePops() : openPop('ctxPop', $('ctxBtn')); return; }
    if (t.closest('#chgBtn')) { $('chgPop').classList.contains('open') ? closePops() : openPop('chgPop', $('chgBtn')); return; }
    if (t.closest('#cfBtn')) { $('cfPop').classList.contains('open') ? closePops() : openPop('cfPop', $('cfBtn')); return; }
    if (t.closest('[data-cf-clear]')) { state.cf = {}; saveCf(); render(); openPop('cfPop', $('cfBtn')); return; }
    if (t.closest('#menuBtn')) { if (narrow()) document.body.classList.add('side-open'); else document.body.classList.toggle('side-hidden'); return; }
    if (t.closest('#sideClose') || t.closest('#scrim')) { document.body.classList.remove('side-open'); closePops(); return; }
    if (t.closest('#searchBtn') || t.closest('[data-open-search]')) { openSearch(); return; }
    if (t.closest('[data-open-keys]')) { ev.preventDefault(); openKeys(); return; }
    if (t.closest('[data-close-keys]') || t.id === 'keysScrim') { closeKeys(); return; }
    if (t.closest('#qsClose') || t === $('qsScrim')) { closeSearch(); return; }
    if (t.closest('.qs-item')) { closeSearch(); return; }
    if (!t.closest('.pop')) closePops();
    if (t.closest('.side a.row')) document.body.classList.remove('side-open');
  });
  document.addEventListener('change', function (ev) {
    var cf = ev.target.getAttribute && ev.target.getAttribute('data-cf');
    if (cf) { state.cf[cf] = ev.target.checked; saveCf(); render(); openPop('cfPop', $('cfBtn')); var box = $('cfPop').querySelector('[data-cf="' + cf + '"]'); if (box) box.focus(); }
  });
  document.addEventListener('change', function (ev) { if (ev.target.id === 'internalSw') { store('dd.internal', ev.target.checked ? '1' : '0'); closePops(); go({ internal: ev.target.checked }); } });
  var ft = null;
  document.addEventListener('input', function (ev) {
    var id = ev.target.id;
    if (ev.target.hasAttribute && ev.target.hasAttribute('data-relfilter')) {
      var q = ev.target.value.trim().toLowerCase(), box = ev.target.closest('.relgroups'), any = false;
      box.querySelectorAll('details.relmod').forEach(function (d) {
        var hits = 0;
        d.querySelectorAll('li').forEach(function (l) { var m = !q || l.getAttribute('data-q').indexOf(q) >= 0; l.hidden = !m; if (m) hits++; });
        d.hidden = !hits; if (q) d.open = hits > 0; any = any || hits > 0;
      });
      box.querySelector('.relnone').hidden = any;
      return;
    }
    if (id === 'filterInput') { clearTimeout(ft); var v = ev.target.value; ft = setTimeout(function () { if (v.trim() !== state.filter.trim()) state.fexp = {}; state.filter = v; renderTree(); }, 60); }
    if (id === 'qsInput') runSearch();
    if (ev.target.hasAttribute && ev.target.hasAttribute('data-relfind')) {
      var f = ev.target.value.trim(), grid = ev.target.closest('.pop').querySelector('.relgrid');
      grid.querySelectorAll('.relrow').forEach(function (row) {
        var any = false;
        row.querySelectorAll('.rchip').forEach(function (c) { var m = !f || c.getAttribute('data-r').indexOf(f) === 0 || c.getAttribute('data-r').indexOf(f) >= 0 && f.indexOf('.') >= 0; c.hidden = !m; any = any || m; });
        row.hidden = !any;
      });
    }
    if (id === 'chFilter') { state.chFilter = ev.target.value; var pos = ev.target.selectionStart; paint(pageChanges()); var i = $('chFilter'); i.focus(); i.setSelectionRange(pos, pos); }
  });
  document.addEventListener('keydown', function (ev) {
    var inField = /INPUT|TEXTAREA|SELECT/.test((ev.target && ev.target.tagName) || '');
    if ($('keysScrim').classList.contains('open')) {
      if (ev.key === 'Escape' || ev.key === '?' || (isKey(ev, 'h') && !ev.ctrlKey && !ev.metaKey && !ev.altKey)) { ev.preventDefault(); closeKeys(); }
      else if (ev.key === 'Tab') ev.preventDefault();
      return;
    }
    if ($('qsScrim').classList.contains('open')) {
      if (ev.key === 'Escape') { closeSearch(); return; }
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); qs.sel = Math.max(0, Math.min(qs.res.length - 1, qs.sel + (ev.key === 'ArrowDown' ? 1 : -1))); renderResults(); return; }
      if (ev.key === 'Enter' && qs.res[qs.sel]) { ev.preventDefault(); location.hash = docHref(qs.res[qs.sel].e.key).slice(1); closeSearch(); }
      return;
    }
    if (ev.key === 'Escape') { closePops(); setFilterOpen(false); document.body.classList.remove('side-open'); if (ev.target && ev.target.id === 'filterInput') ev.target.blur(); return; }
    var plain = !inField && !ev.ctrlKey && !ev.metaKey && !ev.altKey;
    if (plain && isKey(ev, 'f')) { ev.preventDefault(); focusFilter(); return; }
    if (plain && (isKey(ev, 'h') || ev.key === '?')) { ev.preventDefault(); openKeys(); return; }
    if (plain && isKey(ev, 's')) { ev.preventDefault(); openSearch(); return; }
    if ((ev.key === '/' && !inField) || (isKey(ev, 'k') && (ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey)) { ev.preventDefault(); openSearch(); }
  });
  var relayout = 0;
  /* Sidebar width, kept between visits. The default stays 300px; it can grow as long as the page keeps room for its
     content, and shrinks back on narrower windows without forgetting the chosen width. */
  (function () {
    var KEY = 'dd.sidew', MIN = 220, DEF = 300, grip = $('sideGrip'), chosen = parseInt(store(KEY), 10) || 0;
    function maxW() { return Math.max(DEF, Math.min(640, window.innerWidth - 640)); }
    function apply(w, save) {
      w = Math.round(Math.max(MIN, Math.min(maxW(), w)));
      if (w === DEF) document.documentElement.style.removeProperty('--side-user'); else document.documentElement.style.setProperty('--side-user', w + 'px');
      grip.setAttribute('aria-valuenow', String(w));
      if (save) { chosen = w; store(KEY, String(w)); }
    }
    function done() { document.body.classList.remove('side-resizing'); window.dispatchEvent(new Event('resize')); }
    if (chosen) apply(chosen, false);
    grip.setAttribute('aria-valuemin', String(MIN));
    grip.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault(); grip.setPointerCapture(ev.pointerId);
      var left = $('side').getBoundingClientRect().left;
      document.body.classList.add('side-resizing');
      function move(e) { apply(e.clientX - left, true); }
      function up() { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); done(); }
      grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    });
    grip.addEventListener('dblclick', function () { apply(DEF, true); done(); });
    grip.addEventListener('keydown', function (ev) {
      var cur = $('side').getBoundingClientRect().width, step = ev.shiftKey ? 64 : 16;
      if (ev.key === 'ArrowLeft') apply(cur - step, true); else if (ev.key === 'ArrowRight') apply(cur + step, true); else if (ev.key === 'Home') apply(DEF, true); else return;
      ev.preventDefault(); done();
    });
    window.addEventListener('resize', function () { if (chosen && !document.body.classList.contains('side-resizing')) apply(chosen, false); grip.setAttribute('aria-valuemax', String(maxW())); });
    grip.setAttribute('aria-valuemax', String(maxW()));
  })();
  window.addEventListener('resize', function () { closePops(); clearTimeout(relayout); relayout = setTimeout(layoutDecls, 80); });
  if (window.ResizeObserver) new ResizeObserver(function () { clearTimeout(relayout); relayout = setTimeout(layoutDecls, 80); }).observe($('content'));
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  $('searchBtn').setAttribute('aria-label', 'Search (S or ' + MOD + ' K)'); $('searchBtn').title = 'Search (S or ' + MOD + ' K)';
  $('searchBtn').setAttribute('aria-keyshortcuts', 'S ' + (MAC ? 'Meta+K' : 'Control+K'));
  loadTags();
  syncExact();
  centerCaps();
  render(); lastRoute = state.route;
})();
