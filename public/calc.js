/* AcharyaDesk Paper: recalculation engine.
   Reads the worked solution of a question, ties every number in it to the data in the question,
   and works the solution out again when that data changes. When a number cannot be tied safely it refuses. */
(function (root) {
  'use strict';
  const PRE = { k: 1e3, M: 1e6, G: 1e9, m: 1e-3, 'μ': 1e-6, 'µ': 1e-6, n: 1e-9, p: 1e-12, c: 1e-2 };
  const BASE = ['m', 's', 'g', 'N', 'J', 'W', 'C', 'V', 'A', 'Ω', 'F', 'H', 'T', 'Hz', 'Pa', 'K', 'mol', 'eV', 'L', 'l', 'rad', 'Wb', 'S', 'M', 'D', 'bar', 'cal'];
  const UNITS = new Map([['min', 60], ['h', 3600], ['hr', 3600], ['Å', 1e-10], ['u', 1], ['amu', 1], ['atm', 1], ['dB', 1], ['rpm', 1 / 60], ['T', 1], ['sr', 1], ['kWh', 3.6e6], ['Wh', 3600], ['cc', 1e-6], ['sec', 1], ['day', 86400], ['fm', 1e-15], ['kgf', 1], ['ohm', 1], ['dioptre', 1], ['Bq', 1], ['Ci', 1], ['rev', 1], ['N', 1]]);
  BASE.forEach(b => { UNITS.set(b, 1); Object.entries(PRE).forEach(([p, f]) => { if (!UNITS.has(p + b)) UNITS.set(p + b, f); }); });
  UNITS.set('kg', 1); UNITS.set('g', 1e-3); UNITS.set('mg', 1e-6); UNITS.set('L', 1e-3); UNITS.set('l', 1e-3); UNITS.set('mL', 1e-6); UNITS.set('ml', 1e-6);
  const GUJ = [['સેમી', 1e-2], ['સે.મી', 1e-2], ['મિમી', 1e-3], ['મિનિટ', 60], ['કલાક', 3600], ['કિમી', 1e3], ['લિટર', 1e-3], ['ગ્રામ', 1e-3]];
  const FN = { sin: x => Math.sin(x), cos: x => Math.cos(x), tan: x => Math.tan(x), log: x => Math.log10(x), ln: x => Math.log(x), exp: x => Math.exp(x) };
  const CONST = [9e9, 9.8, 9.81, 1.6e-19, 1.602e-19, 6.63e-34, 6.6e-34, 6.626e-34, 3.14, 3.1416, 3.142, 96500, 96487, 8.314, 8.31, 8.3, 273, 273.15, 298, 3e8, 9.1e-31, 9.11e-31, 1.67e-27, 1.66e-27, 1.673e-27, 3.6, 1000, 100, 360, 180, 90, 60, 3600, 1.38e-23, 6.022e23, 6.02e23, 6.67e-11, 8.85e-12, 8.854e-12, 1e-7, 4e-7, 2e-7, 1.414, 1.732, 0.693, 0.6931, 2.303, 0.0592, 0.059, 0.0591, 22.4, 13.6, 1240, 1242, 931.5, 931, 2.9e-3, 2.898e-3, 0.5, 1.5, 0.707, 0.866, 1.097e7, 1.1e7, 5.67e-8, 1.22, 0.0821, 0.529, 0.53, 365, 24, 86400, 1.44];
  const FIXED = [9e9, 1.6e-19, 1.602e-19, 6.63e-34, 6.6e-34, 6.626e-34, 3.14, 3.142, 8.85e-12, 8.854e-12, 3e8, 9.1e-31, 9.11e-31, 1.67e-27, 1.66e-27, 1.673e-27, 1e-7, 6.02e23, 6.022e23, 6.67e-11, 1.38e-23, 8.3, 8.31, 8.314, 1240, 1242, 931.5, 931, 96500, 1.44, 1.097e7, 5.67e-8, 2.9e-3];
  const near = (a, b, tol) => a === b || Math.abs(a - b) <= (tol || 1e-6) * Math.max(Math.abs(a), Math.abs(b));
  const CONV = [60, 3600, 1000, 100, 180, 360, 90, 10, 0.5, 1.5, 2.5, 3.5, 0.25, 0.75, 0.1];
  const TRIG = [1.414, 1.41, 1.732, 1.73, 0.707, 0.866, 0.5, 0.87, 0.577, 0.8, 0.6];
  const small = v => Number.isInteger(v) && Math.abs(v) <= 12 || v === 100 || v === 1000;

  // ---- tokens ----
  function lex(s, i, end) {
    const out = [];
    let sp = false;
    const push = t => { t.sp = sp; sp = false; out.push(t); };
    while (i < end) {
      const c = s[i], r = s.slice(i, end);
      let m;
      if (c === ' ' || c === '\u00a0') { sp = true; i++; continue; }
      if (r.startsWith('[[')) {
        let d = 0, j = i, parts = [], from = -1, name = '';
        for (; j < end; j++) {
          if (s.startsWith('[[', j)) { d++; j++; } else if (s.startsWith(']]', j)) { d--; j++; if (!d) break; }
          else if (s[j] === '|' && d === 1) { if (from < 0) name = s.slice(i + 2, j); else parts.push([from, j]); from = j + 1; }
        }
        parts.push([from, j - 1]);
        push({ t: name, a: i, b: j + 1, parts, raw: s.slice(i, j + 1) }); i = j + 1; continue;
      }
      if ((m = /^\^\{([^{}]*)\}/.exec(r))) { push({ t: 'sup', a: i, b: i + m[0].length, parts: [[i + 2, i + m[0].length - 1]], raw: m[0] }); i += m[0].length; continue; }
      if ((m = /^\^([+\-−]?\d+|[a-zA-Z])/.exec(r))) { push({ t: 'sup', a: i, b: i + m[0].length, parts: [[i + 1, i + m[0].length]], raw: m[0] }); i += m[0].length; continue; }
      if ((m = /^_\{([^{}]*)\}|^_[0-9A-Za-z]+/.exec(r))) { push({ t: 'sub', a: i, b: i + m[0].length, parts: [], raw: m[0] }); i += m[0].length; continue; }
      if ((m = /^(?:\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?)/.exec(r))) { push({ t: 'num', a: i, b: i + m[0].length, v: Number(m[0].replace(/,/g, '')), raw: m[0] }); i += m[0].length; continue; }
      if ((m = /^°\s?C\b/.exec(r))) { push({ t: 'w', a: i, b: i + m[0].length, raw: '°C' }); i += m[0].length; continue; }
      if (c === '°' || c === '%') { push({ t: 'w', a: i, b: i + 1, raw: c }); i++; continue; }
      if ((m = /^[A-Za-zÅΩµ\u0370-\u03ff]+['′]?/.exec(r))) { push({ t: 'w', a: i, b: i + m[0].length, raw: m[0] }); i += m[0].length; continue; }
      if ('+-−–×*·⋅/÷()√=≈≃±'.includes(c)) { push({ t: c === '−' || c === '–' ? '-' : c === '*' ? '×' : c === '⋅' ? '·' : c === '≃' ? '≈' : c, a: i, b: i + 1, raw: c }); i++; continue; }
      push({ t: 'brk', a: i, b: i + 1, raw: c }); i++;
    }
    return out;
  }
  // a × 10^b is one number
  function sci(s, toks) {
    const out = [];
    const pw = t => { if (!t || t.t !== 'sup') return null; const e = s.slice(t.parts[0][0], t.parts[0][1]).replace(/[−–]/g, '-').replace(/\s/g, ''); return /^[+-]?\d+$/.test(e) ? Number(e) : null; };
    for (let i = 0; i < toks.length; i++) {
      const a = toks[i];
      if (a.t === 'num') {
        const x = toks[i + 1], ten = toks[i + 2], p = pw(toks[i + 3]);
        if (x && (x.t === '×' || x.t === '·') && ten && ten.raw === '10' && p !== null) { out.push({ t: 'num', a: a.a, b: toks[i + 3].b, v: Number(a.v + 'e' + p), man: a.raw, e: p, raw: s.slice(a.a, toks[i + 3].b), sp: a.sp, link: s.slice(a.b, toks[i + 3].a) }); i += 3; continue; }
        const q = a.raw === '10' ? pw(x) : null;
        if (q !== null && (q < 0 || q > 3)) { out.push({ t: 'num', a: a.a, b: x.b, v: Number('1e' + q), man: '', e: q, raw: s.slice(a.a, x.b), sp: a.sp, link: '×10' }); i++; continue; }
      }
      out.push(a);
    }
    return out;
  }
  // ---- expressions ----
  function unitAt(tk, i, prevNum) {
    // returns {n: tokens used, txt, f} when a unit phrase starts at i
    let j = i, txt = '', f = 1, div = false, any = false;
    while (j < tk.length) {
      const w = tk[j];
      if (w.t !== 'w') break;
      const name = w.raw;
      if (name !== '°' && name !== '%' && name !== '°C' && !UNITS.has(name)) return any ? null : null;
      if (!any && !w.sp && name.length === 1 && !'°%Ω'.includes(name)) return null;
      let p = 1; let k = j + 1;
      if (tk[k] && tk[k].t === 'sup') { p = Number((tk[k].num === undefined ? '1' : tk[k].num)) || 1; k++; }
      const u = name === '%' ? 0.01 : name === '°' || name === '°C' ? 1 : UNITS.get(name);
      f *= Math.pow(u, div ? -p : p); txt += (div ? '/' : any ? '·' : '') + name + (p !== 1 ? p : ''); any = true;
      j = k;
      const nx = tk[j], n2 = tk[j + 1];
      if (nx && (nx.t === '/' || nx.t === '·') && n2 && n2.t === 'w' && UNITS.has(n2.raw)) { if (nx.t === '/') div = true; j++; continue; }
      if (nx && nx.t === '/' && n2 && n2.t === '(') return null;
      if (nx && nx.t === 'w' && nx.sp && UNITS.has(nx.raw)) continue;
      break;
    }
    if (!any) return null;
    if (txt === 'km/h' || txt === 'km/hr') f = 5 / 18;
    return { n: j - i, txt, f };
  }
  function parser(s, units) {
    function run(a, b) { return parse(prep(sci(s, lex(s, a, b)))); }
    function prep(tk) { tk.forEach(t => { if (t.t === 'sup') t.num = s.slice(t.parts[0][0], t.parts[0][1]).replace(/[−–]/g, '-').trim(); }); return tk; }
    function parse(tk) {
      let i = 0;
      const fail = () => { throw 0; };
      function expr() {
        let l = term();
        while (tk[i] && (tk[i].t === '+' || tk[i].t === '-')) { const o = tk[i++].t; const r = term(); l = { k: o, l, r, a: l.a, b: r.b }; }
        return l;
      }
      const starts = t => t && (t.t === 'num' || t.t === 'w' || t.t === 'f' || t.t === 'rt' || t.t === '(' || t.t === '√' || t.t === 'vec' || t.t === 'bar');
      function term() {
        let l = unary();
        for (;;) {
          const t = tk[i];
          if (t && (t.t === '×' || t.t === '·')) { i++; const r = unary(); l = { k: '*', l, r, a: l.a, b: r.b }; }
          else if (t && (t.t === '/' || t.t === '÷')) { i++; const r = unary(); l = { k: '/', l, r, a: l.a, b: r.b }; }
          else if (starts(t)) { if (t.t === 'num' && l.k === 'n' ) fail(); const r = pow(); l = { k: '*', l, r, a: l.a, b: r.b }; }
          else return l;
        }
      }
      function unary() { if (tk[i] && tk[i].t === '-') { const a = tk[i++].a; const x = unary(); return { k: 'neg', l: x, a, b: x.b }; } if (tk[i] && tk[i].t === '+') { i++; return unary(); } return pow(); }
      function withUnit(x) {
        if (units && tk[i] && tk[i].t === 'w' && pure(x)) { const u = unitAt(tk, i); if (u) { i += u.n; x.b = x.b; return Object.assign({}, x, { u: u.txt, uf: u.f, ub: tk[i - 1].b }); } }
        return x;
      }
      function pow() {
        let x = base();
        if (tk[i] && tk[i].t === 'sup') { const t = tk[i++]; const e = run(t.parts[0][0], t.parts[0][1]); x = { k: '^', l: x, r: e, a: x.a, b: t.b }; }
        return withUnit(x);
      }
      function base() {
        const t = tk[i++];
        if (!t) fail();
        if (t.t === 'num') return { k: 'n', v: t.v, a: t.a, b: t.b, tok: t };
        if (t.t === 'f') { const l = run(...t.parts[0]), r = run(...t.parts[1]); return { k: '/', l, r, a: t.a, b: t.b, fr: 1 }; }
        if (t.t === 'rt') { const l = run(...t.parts[0]); return { k: 'rt', l, a: t.a, b: t.b }; }
        if (t.t === '√') { const l = base(); return { k: 'rt', l, a: t.a, b: l.b }; }
        if (t.t === '(') { const l = expr(); if (!tk[i] || tk[i].t !== ')') fail(); const e = tk[i++]; return Object.assign({}, l, { a: t.a, b: e.b, par: 1, in: l, k: 'par', l }); }
        if (t.t === 'vec' || t.t === 'bar') return sym(t, t.raw);
        if (t.t === 'w') {
          if (t.raw === '°' || t.raw === '%') fail();
          const fn = /^(sin|cos|tan|log|ln|exp)(.*)$/.exec(t.raw);
          if (fn) {
            let p = 1; if (!fn[2] && tk[i] && tk[i].t === 'sup') { p = Number(tk[i].num); i++; if (!(p > 0)) fail(); }
            if (!fn[2] && tk[i] && tk[i].t === 'sub') i++;
            const x = fn[2] ? sym(t, fn[2]) : pow();
            const c = { k: 'fn', fn: fn[1], l: x, a: t.a, b: x.ub || x.b };
            return p === 1 ? c : { k: '^', l: c, r: { k: 'n', v: p, a: c.b, b: c.b }, a: t.a, b: c.b };
          }
          if (t.raw === 'π') return { k: 'pi', a: t.a, b: t.b };
          // letters side by side are separate symbols; a subscript belongs to the last one
          const ch = [...t.raw.replace(/['′]$/, '')]; let l = null;
          ch.forEach((c, n) => { const y = c === 'π' ? { k: 'pi', a: t.a, b: t.b } : sym(t, c + (n === ch.length - 1 ? (/['′]$/.test(t.raw) ? "'" : '') : '')); if (n === ch.length - 1 && tk[i] && tk[i].t === 'sub') y.name += tk[i++].raw.replace(/^\[\[sub\||\]\]$|[_{}]/g, ''); l = l ? { k: '*', l, r: y, a: t.a, b: t.b } : y; });
          return l;
        }
        fail();
      }
      function sym(t, name) { return { k: 's', name, a: t.a, b: t.b }; }
      const x = expr();
      if (i < tk.length) fail();
      return x;
    }
    return tk => parse(prep(tk));
  }
  const kids = x => [x.l, x.r].filter(Boolean);
  const pure = x => x.k !== 's' && kids(x).every(pure);
  const walk = (x, f, up) => { f(x, up); kids(x).forEach(c => walk(c, f, x)); };
  function ev(x, val) {
    let v;
    switch (x.k) {
      case 'n': v = val ? val(x) : x.v; break;
      case 'pi': v = Math.PI; break;
      case 's': return NaN;
      case 'par': v = ev(x.l, val); break;
      case 'neg': v = -ev(x.l, val); break;
      case 'rt': v = Math.sqrt(ev(x.l, val)); break;
      case '^': v = Math.pow(ev(x.l, val), ev(x.r, val)); break;
      case 'fn': { let y = ev(x.l, val); if (x.fn !== 'log' && x.fn !== 'ln' && x.fn !== 'exp' && deg(x.l)) y *= Math.PI / 180; v = FN[x.fn](y); if (Math.abs(v) < 1e-12) v = 0; if (Math.abs(v) > 1e12) v = NaN; break; }
      default: { const a = ev(x.l, val), b = ev(x.r, val); v = x.k === '+' ? a + b : x.k === '-' ? a - b : x.k === '*' ? a * b : a / b; }
    }
    return v;
  }
  const deg = x => x.u === '°' || kids(x).some(deg);

  const bare = x => { while (x && x.k === 'par') x = x.l; return x; };
  function nameOf(x) { // "v", "v^2", "sin θ"
    x = bare(x); if (!x) return '';
    if (x.k === 'pi') return 'π';
    if (x.k === 's') return x.name;
    if (x.k === 'fn' && bare(x.l).k === 's') return x.fn + ':' + bare(x.l).name;
    if (x.k === '^' && x.r.k === 'n' && bare(x.l).k === 's') return bare(x.l).name + '^' + x.r.v;
    return '';
  }
  function align(f, x, m) { // same shape: which numbers are the formula's own and which stand for symbols
    f = bare(f); x = bare(x);
    if (f.k === 's') { if (!pure(x)) return false; m.sym.push([f.name, x]); return true; }
    if (f.k !== 'n' && pure(f) && x.k === 'n' && near(ev(f), x.v, 1e-3)) { m.own.push(x); return true; }
    if (f.k === 'n') { if (x.k !== 'n' || !near(f.v, x.v)) return false; m.own.push(x); return true; }
    if (f.k === 'pi') { if (x.k === 'pi') return true; if (x.k === 'n' && Math.abs(x.v - Math.PI) < 0.003) { m.sym.push(['π', x]); return true; } return false; }
    if (f.k === '*' ) {
      const fl = (y, o) => { y = y.k === 'par' && bare(y).k === '*' ? bare(y) : y; if (y.k === '*') { fl(y.l, o); fl(y.r, o); } else o.push(y); return o; };
      const a = fl(f, []), b = fl(x, []); if (a.length !== b.length) return false;
      return a.every((y, i) => align(y, b[i], m));
    }
    if (f.k !== x.k || f.fn !== x.fn) return false;
    return align(f.l, x.l, m) && (!f.r || align(f.r, x.r, m));
  }
  function show(f, val) { // formula with values written in
    const p = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 1 };
    const w = (y, need) => { const t = go(y); const b = y.k === 's' ? (/^−/.test(t) ? 1 : 9) : y.k === '/' && y.fr ? 9 : p[y.k] || 9; return b < need ? `(${t})` : t; };
    const go = y => {
      switch (y.k) {
        case 'n': return y.tok ? y.tok.raw : String(y.v);
        case 'pi': return 'π';
        case 's': return val(y);
        case 'par': { const t = go(y.l); return ['+', '-', 'neg'].includes(bare(y).k) || /[×]/.test(t) ? `(${t})` : t; }
        case 'neg': return '−' + w(y.l, 2);
        case 'rt': return `[[rt|${go(bare(y.l))}]]`;
        case '^': return (['n', 's'].includes(bare(y.l).k) && !/[×^−]|\[\[/.test(go(bare(y.l))) ? go(bare(y.l)) : `(${go(bare(y.l))})`) + `[[sup|${go(y.r)}]]`;
        case 'fn': return y.fn + ' ' + w(y.l, 3);
        case '+': return w(y.l, 1) + ' + ' + w(y.r, 1);
        case '-': return w(y.l, 1) + ' − ' + w(y.r, 2);
        case '*': return w(y.l, 2) + ' × ' + w(y.r, 2);
        case '/': return `[[f|${go(bare(y.l))}|${go(bare(y.r))}]]`;
      }
    };
    return go(f);
  }

  const dim = u => { if (!u) return ''; if (/^(સેમી|સે\.મી|મિમી|કિમી)$/.test(u)) return 'm'; if (/^(મિનિટ|કલાક|min|h|hr)$/.test(u)) return 's'; if (u === 'g' || u === 'kg' || u === 'mg') return 'g'; const m = /^[kMGmμµnpc](.+)$/.exec(u); return m && BASE.includes(m[1]) ? m[1] : u; };
  // every written step a = b = c must agree
  function agree(text) {
    let ok = true;
    pieces(text, 0, text.length).forEach(p => {
      const sg = [[]]; p.forEach(t => { if (t.t === '=' || t.t === '≈') sg.push([]); else sg[sg.length - 1].push(t); });
      let prev = null; sg.forEach(k => { const x = k.length ? tree(text, k) : null; if (!x || !pure(x)) { prev = null; return; } const v = ev(x), si = v * (x.uf || 1); if (!isFinite(v)) { ok = false; return; } if (prev && !near(prev.v, v, 0.02) && !near(prev.si, si, 0.02) && !prev.loose) { const q = Math.abs(v / prev.v), e = Math.log10(q); if (Math.abs(e - Math.round(e)) > 0.009 && !prev.u && !x.u) ok = false; } prev = { v, si, u: x.u }; });
    });
    return ok;
  }

  // ---- split a text into chains a = b = c ----
  function pieces(s, a, b) {
    const out = [];
    const tk = sci(s, lex(s, a, b));
    let cur = [], depth = 0;
    const flush = () => { if (cur.length) out.push(cur); cur = []; };
    for (let i = 0; i < tk.length; i++) {
      const t = tk[i];
      if (t.t === '(') {
        let d = 0, j = i; for (; j < tk.length; j++) { if (tk[j].t === '(') d++; if (tk[j].t === ')' && !--d) break; }
        const inn = tk.slice(i + 1, j);
        if (inn.length === 1 && (inn[0].t === 'num' && /^\d$/.test(inn[0].raw) || /^(i|ii|iii|iv|v|a|b|c|d|A|B|C|D)$/.test(inn[0].raw)) && !cur.length && tk[j]) { i = j; continue; }
        if (j >= tk.length || inn.some(x => x.t === 'brk' || x.t === '=' || x.t === '≈')) { flush(); continue; }
        cur.push(...tk.slice(i, j + 1)); i = j; continue;
      }
      if (t.t === ')' || t.t === 'brk' || t.t === '±') { flush(); continue; }
      cur.push(t);
    }
    flush();
    return out;
  }
  function strip(toks) { // loose words at either end ("N = 5 ... Cu")
    let a = 0, b = toks.length;
    while (a < b && '+×·/÷='.includes(toks[a].t) && toks[a].t !== '=') a++;
    while (b > a && ['+', '-', '×', '·', '/', '÷', '√'].includes(toks[b - 1].t)) b--;
    return toks.slice(a, b);
  }
  function tree(s, toks) {
    toks = strip(toks);
    if (!toks.length) return null;
    for (const u of [true, false]) { try { const x = parser(s, u)(toks); if (u && !pure(x) ) { let ok = true; walk(x, y => { if (y.k === 's') ok = false; }); if (!ok) { try { return parser(s, false)(toks); } catch (e) { return x; } } } return x; } catch (e) { if (e !== 0) throw e; } }
    return null;
  }

  // ---- number style ----
  const digits = raw => raw.replace(/,/g, '').replace(/^0+\.?0*|\./g, '').replace(/^0+/, '').length || 1;
  function sig(v, n) { return Number(v.toPrecision(n)); }
  function plain(v, n) {
    let x = sig(v, 12); let r = sig(v, n), exact = near(x, r, 1e-9);
    let t = Math.abs(r) >= 1e21 ? String(r) : String(r);
    if (/e/.test(t)) t = r.toFixed(Math.min(20, Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(r))))));
    return { t, exact };
  }
  function style(tok, v) { // write v the way the old number was written
    const neg = v < 0; v = Math.abs(v);
    if (v === 0) return { t: '0', exact: true };
    let r;
    if (tok.man !== undefined) {
      let e = tok.e, m = v / Math.pow(10, e);
      if (m < 1 || m >= (Number(tok.man || 1) >= 10 ? 1000 : 10)) { e = Math.floor(Math.log10(v) + 1e-9); m = v / Math.pow(10, e); }
      r = plain(m, Math.max(3, digits(tok.man || '1')) + (near(sig(m, 4), m, 1e-9) ? 1 : 0));
      const old = tok.raw, es = String(e).replace('-', '−');
      const sup = /\^\{/.test(old) ? `^{${es}}` : /\^/.test(old) && !/\[\[/.test(old) ? `^${String(e)}` : `[[sup|${es}]]`;
      const link = tok.link || '×10';
      if (e === 0) r.t = r.t; else r.t = (r.t === '1' && !tok.man ? '10' : r.t + link) + sup;
    } else if (v >= 1e7 || v < 1e-4) {
      const e = Math.floor(Math.log10(v) + 1e-9); r = plain(v / Math.pow(10, e), 3); r.t = `${r.t} × 10[[sup|${String(e).replace('-', '−')}]]`;
    } else {
      const big = v >= 1000 ? Math.floor(Math.log10(v)) + 1 : 0;
      const ex = near(sig(v, 5), v, 1e-9);
      r = plain(v, Math.max(3, digits(tok.raw), ex ? 5 : 0, tok.raw.includes('.') ? 0 : Math.min(big, 4)));
      if (/,/.test(tok.raw) && v >= 1000) { const [a, b] = r.t.split('.'); r.t = a.replace(/(\d)(?=(\d\d)+\d$)/g, '$1,') + (b ? '.' + b : ''); }
    }
    if (neg) r.t = '−' + r.t;
    return r;
  }

  // ---- data in the question ----
  function givens(q) {
    const tk = sci(q, lex(q, 0, q.length)), out = [];
    const add = (t, tl, i) => {
      const u = unitAt(prepNum(q, tl), i + 1);
      const g = { a: t.a, b: t.b, v: t.v, tok: t, u: u ? u.txt : '', f: u ? u.f : 1, i: out.length };
      if (tl[i + 1] && tl[i + 1].t === 'w' && !u && !tl[i + 1].sp && tl[i + 1].raw !== '°') g.coef = 1;
      if (!u) { const rest = q.slice(t.b, t.b + 14).trim(); const h = GUJ.find(x => rest.startsWith(x[0])); if (h) { g.f = h[1]; g.u = h[0]; } }
      if (/^\s*[-–]?\s*(ગુણ|માર્ક)/.test(q.slice(t.b, t.b + 8))) return;
      let j = i - 1; if (tl[j] && tl[j].t === '=') { let nm = ''; while (--j >= 0 && ['w', 'sub', 'vec', 'sup'].includes(tl[j].t)) nm = tl[j].raw + nm; g.name = nm; }
      if (tl[i - 1] && tl[i - 1].t === '(' && tl[i + 1] && tl[i + 1].t === ')' && /^\d$/.test(t.raw)) return;
      const nm = (g.name || '').replace(/\[\[sub\||\]\]/g, '');
      if (FIXED.some(c => near(c, g.v * (g.u === 'km/s' ? 1e3 : 1), 1e-4)) && (nm || /[(,]\s*$/.test(q.slice(Math.max(0, t.a - 2), t.a)) && /^(k|e|h|c|R|G|π|ε)/.test(nm)) || /^(μ0|4πε0|eV|u)$/.test(nm) || g.v === 4 && /^4\s*π\s*[×·]\s*10/.test(q.slice(t.a, t.a + 8)) || /π\s*[×·]\s*$/.test(q.slice(Math.max(0, t.a - 4), t.a))) g.fixed = 1;
      out.push(g);
    };
    const rec = tl => tl.forEach((t, i) => { if (t.t === 'num') add(t, tl, i); else if (t.t === 'f' || t.t === 'rt') t.parts.forEach(p => rec(sci(q, lex(q, p[0], p[1])))); });
    rec(tk);
    return out;
  }
  function prepNum(s, tk) { tk.forEach(t => { if (t.t === 'sup' && t.num === undefined) t.num = s.slice(t.parts[0][0], t.parts[0][1]).replace(/[−–]/g, '-').trim(); }); return tk; }

  // ---- read one question ----
  function read(it) {
    const G = givens(it.q);
    const mc = Array.isArray(it.opts) && it.opts.length;
    const nodes = [];   // {base, now(vals), kind, u, dep:Set}
    const edits = { ans: [], exp: [] }; const bad = []; const amb = new Set(); const used = new Set();
    const perMin = /મિનિટ|minute|rpm/.test(it.q);
    G.forEach(g => {
      const cv = [[1, 0]];
      if (g.f !== 1) cv.push([g.f, 0]);
      if (/^(cm|mm|km|nm|μm)$/.test(g.u)) cv.push([g.f * 100, 0]);
      if (g.u === 'kg') cv.push([1000, 0]);
      if (g.u === 'g' || g.u === 'mg') cv.push([g.f * 1e3, 0]);
      if (/^(L|mL|ml|લિટર)$/.test(g.u)) cv.push([g.f * 1e3, 0], [g.f * 1e6, 0]);
      if (/eV$/.test(g.u)) cv.push([g.f * 1.6e-19, 0]);
      if (/^(m|u)$/.test(g.u) === false && g.u === '°C') cv.push([1, 273], [1, 273.15]);
      if (g.u === 'K') cv.push([1, -273]);
      if (g.u === 'A' || g.u === 'V' || g.u === 'C' || g.u === 'm') cv.push([1e3, 0]);
      if (perMin && !g.u) cv.push([1 / 60, 0]);
      if (g.u === 'days' || g.u === 'day') cv.push([1, 0]);
      const seen = [];
      cv.forEach(([m, c]) => { if (seen.some(x => near(x[0], m) && x[1] === c)) return; seen.push([m, c]); nodes.push({ base: g.v * m + c, now: V => V[g.i] * m + c, g, un: g.u, conv: m !== 1 || c !== 0, dep: new Set([g.i]), kind: 'g' }); });
    });
    const tolOf = t => { const raw = t.man !== undefined ? t.man || '1' : t.raw; const d = (raw.split('.')[1] || '').length; const ulp = Math.pow(10, -d) * (t.man !== undefined ? Math.pow(10, t.e) : 1); return Math.max(1e-6, d || t.man !== undefined && t.man !== '' ? 0.56 * ulp / Math.abs(t.v || 1) : 0); };
    const cap = t => Math.min(tolOf(t), 0.02);
    const eq = (n, t) => near(n.base, t.v, cap(t)) || near(-n.base, t.v, 1e-6) && false;
    const texts = mc || it.cat === 'fib' ? [['exp', it.exp || '']] : [['ans', it.ans || ''], ['exp', it.exp || '']];
    const eqAmb = new Set(); const loose = [];  // small numbers that match data but could also be formula constants
    const bind = {}, bind2 = {}, forms = {};
    G.forEach(g => { if (!g.name) return; const nm = g.name.replace(/\[\[sub\||\]\]|[_{}]/g, ''); if (/[\[|]/.test(nm)) return; const n = { base: g.v * g.f, now: V => V[g.i] * g.f, dep: new Set([g.i]), kind: 'g', u: g.u }; if (/^(km|cm|mm|eV|°|°C|km\/h|%)$/.test(g.u)) return; bind[nm] = bind2[nm] = n; }); const unk = new Set(), seenF = new Set(), reach = new Set();
    const hit = n => n && n.dep.forEach(d => reach.add(d));
    const all = (it.ans || '') + '\n' + (it.exp || '');
    if (/[<>≤≥∝]/.test(all.replace(/=>|->/g, '')) && /[<>≤≥]/.test(all)) bad.push('<>');
    if (/…|\.\.\./.test(it.q)) bad.push('…');
    if (/સાર્થક/.test(it.q + all)) bad.push('sf');

    function link(field, leaf, n, k, name) { const f = k || 1; edits[field].push({ name: leaf.u ? '' : name, a: leaf.tok.a, b: leaf.tok.b, tok: leaf.tok, now: V => n.now(V) * f, dep: n.dep }); n.dep.forEach(d => used.add(d)); }
    const matches = (t, pool) => { const m = (pool || nodes).filter(n => eq(n, t)); const seen = []; return m.filter(n => { const key = n.g ? 'g' + n.g.i : n; if (seen.includes(key)) return false; seen.push(key); return true; }); };

    // several earlier results have this value: take the one with the same unit; if they still differ, it is unsafe
    function pick(comp, u) {
      const du = dim(u); const same = du ? comp.filter(n => dim(n.un) === du) : []; const l = same.length ? same : comp; const n = l[l.length - 1];
      const odd = l.filter(c => !near(Math.abs(c.now(TEST)), Math.abs(n.now(TEST)), 0.004)); if (odd.length) odd.concat(n).forEach(c => c.dep.forEach(d => amb.add(d)));
      return n;
    }
    function derive(t, u) { // a number worked out in the head from the data: 0.3² written as 0.09
      const du = dim(u), same = n => !du || !dim(n.un) || dim(n.un) === du, sm = small(t.v) && !du; const src = nodes.filter(n => n.kind !== 'part' && n.kind !== 'k'); const hit = [];
      const add = (b, now, dep) => { if (near(b, t.v, Math.min(cap(t), 0.004)) && !hit.some(h => h.key === [...dep].join() + '|' + now(TEST).toPrecision(8))) hit.push({ base: b, now, dep, key: [...dep].join() + '|' + now(TEST).toPrecision(8), kind: 'part' }); };
      src.forEach(n => {
        [[x => x * x, 0], [x => Math.sqrt(x), 0], [x => x - 1, 2], [x => 1 - x, 2], [x => 1 + x, 2], [x => x / 2, 1], [x => 2 * x, 1], [x => 1 / x, 0], [x => x * x * x, 0]].forEach(([f, lin]) => { if (sm || small(t.v) && lin !== 1 || lin === 1 && !same(n) || lin === 2 && (dim(n.un) || du)) return; const b = f(n.base); if (isFinite(b)) add(b, V => f(n.now(V)), n.dep); });
      });
      if (!sm) for (let i = 0; i < src.length; i++) for (let j = 0; j < src.length; j++) {
        const p = src[i], q = src[j]; if (p === q || p.g && p.g === q.g) continue; const lin = dim(p.un) === dim(q.un) && same(p) && same(q) && (dim(p.un) || !du);
        const dep = new Set([...p.dep, ...q.dep]);
        if (lin && i < j) add(p.base + q.base, V => p.now(V) + q.now(V), dep);
        if (lin) add(p.base - q.base, V => p.now(V) - q.now(V), dep);
        if (!small(t.v) && digits(t.man !== undefined ? t.man || '1' : t.raw) >= 2 || t.v >= 20) { if (i < j) add(p.base * q.base, V => p.now(V) * q.now(V), dep); }
      }
      derive.many = hit.length > 1;
      return hit.length === 1 ? hit[0] : null;
    }
    const byUnit = (t, u) => u ? nodes.filter(n => n.kind === 'c' && n.un && near(Math.abs(n.base) * n.uf, t.v * u.f, Math.max(cap(t), 0.004))) : [];
    const TEST = G.map((g, i) => g.v * (1 + 0.137 * (i + 1)));

    // constants written in a formula, e.g. the 4 in 4S/r
    const nums = x => { const o = []; walk(x, (y, up) => { if (y.k === 'n') o.push(y.v); }); return o; };

    function chain(field, segs, text) {
      let form = null, first = null, pend = null, name = '';
      const last = { n: null };
      const setBind = (n, x) => { if (!name) return; const b = Object.assign({}, n, { u: x.u || n.u }); if (!bind2[name] || bind[name] !== last.n) bind2[name] = b; bind[name] = last.n = b; const q = /^(.+)\^2$/.exec(name); if (q && n.base >= 0) { const z = { base: Math.sqrt(n.base), now: V => Math.sqrt(n.now(V)), dep: n.dep, kind: 'c' }; bind[q[1]] = bind2[q[1]] = z; } };
      for (let si = 0; si < segs.length; si++) {
        const sg = segs[si];
        const x = tree(text, sg.tk);
        if (!x) { // words or signs that cannot be read: any number in it must be tied on its own
          prose(field, sg.tk, text); if (sg.tk.some(t => t.t !== 'w' && t.t !== 'sub')) { first = null; form = null; pend = null; } continue;
        }
        if (!pure(x)) {
          // number × letters: 20t = 2t², or a formula
          const ns = []; walk(x, y => { if (y.k === 'n' && !small(y.v)) ns.push(y); });
          ns.forEach(y => { const m = matches(y.tok || { raw: String(y.v), v: y.v }); if (y.tok) { if (m.length === 1) link(field, y, m[0]); else if (!CONST.some(c => near(c, y.v))) bad.push(y.tok.raw); } });
          walk(x, y => { if (y.k === 'n' && y.tok && small(y.v)) G.forEach(g => { if (g.coef && near(g.v, y.v)) amb.add(g.i); }); });
          const nm = nameOf(x);
          if (nm) { name = nm; if (x.k !== 's') { form = null; continue; } } else {
            if (name) (forms[name] = forms[name] || []).push(x);
            const eqn = segs.slice(0, si).some(z => { const y = tree(text, z.tk); return y && pure(y); });
            walk(x, y => { if (y.k === 's') { seenF.add(y.name); if (eqn) unk.add(y.name); } });
            if (eqn) walk(x, (y, up) => { if (y.k !== 'n' || !y.tok || !small(y.v) || up && up.k === '^' && up.r === y) return; const m = matches(y.tok); if (m.length === 1 && !ns.includes(y)) link(field, y, m[0]); m.forEach(n => n.dep.forEach(d => eqAmb.add(d))); });
          }
          form = x; continue;
        }
        const val = ev(x);
        if (!isFinite(val)) { bad.push('?'); continue; }
        const single = x.k === 'n' || x.k === 'neg' && x.l.k === 'n' || x.k === 'par' && x.l.k === 'n';
        const leaf = x.k === 'n' ? x : x.l, sgn = x.k === 'neg' ? -1 : 1;
        if (!first) {
          let node = null;
          if (single) {
            const t = leaf.tok; let m = matches(t);
            const comp = m.filter(n => n.kind === 'c');
            const simple = !form || !!nameOf(form) || form.k === '-' && false;
            if (!simple) { // formula = number, with no working shown
              const n = formula(form, val); if (n) { node = n; hit(n); }
              else if (comp.length) node = pick(comp, x.u);
              else { bad.push(t.raw); continue; }
            } else if (bind[name] && near(bind[name].base, val, Math.max(cap(t), 0.002))) node = bind[name];
            else if (byForm(name, val)) { node = byForm(name, val); hit(node); }
            else {
              const nm = m.filter(n => n.g && n.g.name && name && n.g.name.replace(/[^A-Za-zα-ωΑ-Ω0-9]/g, '') === name.replace(/[^A-Za-zα-ωΑ-Ω0-9]/g, ''));
              if (nm.length === 1) m = nm;
              if (!comp.length && name && !nm.length && (unk.has(name) || seenF.has(name) && !bind[name])) { const d = unk.has(name) ? null : derive(t, x.u); if (!d || m.length) { bad.push(name + '=' + t.raw); continue; } }
              if (comp.length && m.length) node = pick(comp, x.u);
              else if (m.length === 1) node = m[0];
              else if (m.length > 1) { const un = m.filter(n => !n.taken); node = un[0] || m[0]; m.forEach(n => amb.add(n.g ? n.g.i : -1)); if (un[0]) { un[0].taken = 1; if (un.length + (m.length - un.length) === m.length && name) m.forEach(n => n.g && amb.delete(n.g.i)); } }
              else if ((node = derive(t, x.u))) { node = { base: node.base, now: node.now, dep: node.dep, kind: 'c' }; nodes.push(node); hit(node); }
              else if (byUnit(t, x.u ? { f: x.uf } : null).length) node = byUnit(t, { f: x.uf }).pop();
              else if (x.u && segs[si + 1] && (() => { const z = tree(text, segs[si + 1].tk); return z && z.k === 'n' && z.u && near(val * x.uf, z.v * z.uf, 1e-3); })()) return;
              else if (CONST.some(c => near(c, Math.abs(val), 1e-4)) || /^[gkeπchFRN]/.test(name) || name && val === 0) { first = { base: val, now: () => val, dep: new Set(), kind: 'k' }; setBind(first, x); continue; }
              else { bad.push(t.raw); continue; }
            }
            if (sgn < 0) { const n0 = node; node = { base: val, now: V => (n0.base * val < 0 ? -1 : 1) * n0.now(V), dep: n0.dep, kind: n0.kind }; }
            link(field, leaf, node, sgn < 0 ? -1 : near(node.base, leaf.v, 0.03) ? 1 : leaf.v / node.base, name); if (sgn > 0 && !near(node.base, leaf.v, 0.03)) { const n0 = node, k0 = leaf.v / node.base; node = { base: leaf.v, now: V => n0.now(V) * k0, dep: n0.dep, kind: n0.kind }; }
          } else node = calc(field, x, form, val, text, name);
          if (!node) continue;
          first = Object.assign({}, node, { u: x.u });
          if (!single) { const c = { base: node.base, now: node.now, dep: node.dep, kind: 'c', un: x.u, uf: x.uf || 1 }; nodes.push(c); first = Object.assign({ fin: c }, first); }
          setBind(first, x); if (single && first.kind === 'c' && x.u) nodes.push({ base: val, now: first.now, dep: first.dep, kind: 'c', un: x.u, uf: x.uf });
          form = null; continue;
        }
        // a later link of the chain must have the same value
        let k = val / first.base; const one = Math.abs(k - 1);
        const tl = single ? Math.max(cap(leaf.tok), 0.006) : 0.02;
        if (one <= tl) k = 1;
        else {
          const p = Math.log10(Math.abs(k)); const r = Math.round(p);
          if (Math.abs(k / Math.pow(10, r) - 1) < tl && r) k = Math.pow(10, r) * Math.sign(k);
          else if ([1.6e-19, 1 / 1.6e-19, 1.6e-13, 1 / 1.6e-13, 3.6, 1 / 3.6, 60, 1 / 60, 3600, 1 / 3600, 180 / Math.PI, Math.PI / 180, 3.6e6, 1 / 3.6e6].some(c => { if (near(c, k, tl)) { k = c; return true; } return false; })) { /* unit change */ }
          else { bad.push('≠' + text.slice(x.a, x.b)); first = null; continue; }
        }
        const f0 = first, now = V => f0.now(V) * k;
        if (single) {
          edits[field].push({ a: leaf.tok.a, b: leaf.tok.b, tok: leaf.tok, now: V => now(V) * sgn, dep: f0.dep, eqAt: sg.at, res: 1 });
          nodes.push({ base: val, now, dep: f0.dep, kind: f0.kind === 'k' ? 'k' : 'c', un: x.u, uf: x.uf || 1 });
          setBind({ base: val, now, dep: f0.dep, kind: 'c' }, x);
        } else {
          // keep the shape when its numbers can be tied, else write the plain value (decided on the new data)
          const parts = []; let ok = true;
          walk(x, (y, up) => { if (y.k !== 'n' || !y.tok) return; if (up && up.k === '^' && up.r === y) return; let m = matches(y.tok, f0.sub || []); if (!m.length) m = matches(y.tok).filter(n => !small(y.v) || n.kind === 'c'); if (m.length) parts.push({ y, n: m[m.length - 1] }); else if (!small(y.v) && !CONST.some(c => near(c, y.v))) { const d = derive(y.tok, y.u); if (d) parts.push({ y, n: d }); else ok = false; } });
          const frac = x.k === '/' && x.l.k === 'n' && x.r.k === 'n';
          edits[field].push({ a: x.a, b: x.b, tree: x, parts: ok ? parts : null, frac, now, dep: f0.dep, text, eqAt: sg.at, single: 0 });
          const sub = subs(x, parts); first = Object.assign({}, first, { sub: (first.sub || []).concat(sub) });
          nodes.push({ base: val, now, dep: f0.dep, kind: 'c' });
        }
      }
    }
    const parts0 = [];
    function subs(x, parts) {
      const m = new Map(parts.map(p => [p.y, p.n])); const o = [];
      walk(x, y => { if (y.k === 'n' || y.k === 'pi' || !pure(y)) return; const b = ev(y); if (!isFinite(b)) return; const dep = new Set(); walk(y, z => { const n = m.get(z); if (n) n.dep.forEach(d => dep.add(d)); }); o.push({ base: b, dep, kind: 'part', now: V => ev(y, z => m.has(z) ? near(m.get(z).base, z.v, 0.03) ? m.get(z).now(V) : z.v : z.v) }); });
      parts0.push(...o); return o;
    }
    // formula worked out from symbols whose values were stated earlier
    function formula(f, val) {
      for (const B of [Object.assign({}, bind), Object.assign({}, bind2)]) {
        let ok = true; const dep = new Set();
        const look = y => { const n = nameOf(y); return n && B[n] ? B[n] : null; };
        const scan = y => { const b = y.k !== 'par' && look(y); if (b) { b.dep.forEach(d => dep.add(d)); return; } if (y.k === 's') { ok = false; return; } if (y.k === 'pi') return; kids(y).forEach(scan); };
        scan(f); if (!ok) continue;
        const sub = V => { const r = y => { const b = y.k !== 'par' && look(y); if (b) return { k: 'n', v: V ? b.now(V) : b.base, u: b.u }; return Object.assign({}, y, y.l ? { l: r(y.l) } : {}, y.r ? { r: r(y.r) } : {}); }; return ev(r(f)); };
        if (near(sub(null), val, 0.006)) return { base: val, now: V => sub(V), dep, kind: 'c', f, look };
      }
      return null;
    }
    function byForm(name, val) { for (const f of (forms[name] || []).slice().reverse()) { const n = formula(f, val); if (n && n.dep.size) return n; } return null; }
    function calc(field, x, form, val, text, name) {
      const F = form && !nameOf(form) && formula(form, val) || name && byForm(name, val);
      if (F && F.dep.size) {
        const keep = { b: bad.length, a: new Set(amb), l: loose.length, e: edits[field].length };
        const n = calc0(field, x, form, val, text);
        const agree = bad.length === keep.b && amb.size === keep.a.size && loose.length === keep.l && [0, 1].concat(G.map((g, i) => i + 2)).every(k => { const V = k < 2 ? TEST : G.map((g, i) => i === k - 2 ? TEST[i] : g.v); return near(n.now(V), F.now(V), 0.02); });
        F.dep.forEach(d => { used.add(d); reach.add(d); });
        if (agree) return Object.assign({}, n, { now: F.now });
        bad.length = keep.b; loose.length = keep.l; edits[field].length = keep.e; amb.clear(); keep.a.forEach(d => amb.add(d));
        edits[field].push({ a: x.a, b: x.b, tree: x, parts: null, now: F.now, dep: F.dep, form: F });
        return { base: val, now: F.now, dep: F.dep, kind: 'c', sub: [] };
      }
      return calc0(field, x, form, val, text);
    }
    function calc0(field, x, form, val, text) {
      const fc = form && form.k !== 's' ? nums(form) : null;
      const map = new Map(), dep = new Set(); let ok = true; const lv = [];
      const al = { own: [], sym: [] }; const fit = !!form && !nameOf(form) && align(form, x, al);
      walk(x, (y, up) => { if (y.k === 'n' && y.tok) lv.push([y, up]); });
      // equal data (two charges of 2 μC): hand them out in order when the counts agree
      const pool = {}; const cnt = {};
      lv.forEach(([y]) => { cnt[y.v] = (cnt[y.v] || 0) + 1; });
      lv.forEach(([y, up]) => {
        const t = y.tok; if (up && up.k === '^' && up.r === y || up && up.k === '/' && up.r === y && false) { return; }
        let inExp = false; walk(x, z => { if (z.k === '^' && z.r !== y) walk(z.r, w => { if (w === y) inExp = true; }); });
        if (inExp) { if (form && hasSymPow(form)) { ok = false; bad.push(t.raw); } return; }
        if (fit && al.own.includes(y)) return;
        let m = matches(t);
        const cst = small(y.v) || CONST.some(c => near(c, y.v, 1e-4));
        const comp = m.filter(n => n.kind === 'c'), giv = m.filter(n => n.kind === 'g');
        let n = null;
        if (!fit && fc && small(y.v) && fc.includes(y.v) && !y.u) {
          const need = fc.filter(v => v === y.v).length; pool['c' + y.v] = (pool['c' + y.v] || 0) + 1;
          if (!m.length || cnt[y.v] <= need) return;      // the formula's own number
          m.forEach(q => q.dep.forEach(d => amb.add(d)));  // cannot tell which is which
          return;
        }
        if (comp.length && giv.length && small(y.v)) { m.forEach(q => q.dep.forEach(d => amb.add(d))); n = comp[comp.length - 1]; }
        else if (comp.length) { n = comp[comp.length - 1]; const alt = comp.filter(c => Math.abs(c.now(TEST) - n.now(TEST)) > 1e-6 * Math.abs(n.now(TEST))); if (alt.length) alt.concat(n).forEach(c => c.dep.forEach(d => amb.add(d))); if (giv.length) giv.forEach(g => g.dep.forEach(d => amb.add(d))); }
        else if (giv.length === 1) n = giv[0];
        else if (giv.length > 1) {
          const key = 'g' + y.v; pool[key] = pool[key] || giv.slice();
          if (cnt[y.v] === giv.length) n = pool[key].shift(); else { n = giv[0]; giv.forEach(g => amb.add(g.g.i)); }
        }
        if (!fit && n && n.kind === 'g' && (small(y.v) || CONV.includes(y.v)) && !y.u) loose.push({ g: n.g.i, v: y.v, y, form: !!fc && small(y.v) });
        if (!fit && n && n.kind === 'c' && !y.u && (small(y.v) || CONV.includes(y.v)) && (cnt[y.v] > 1 || !fc && [1, 2, 3, 4, 8, 10, 12, 100, 1000, 0.5, 1.5].includes(y.v))) n.dep.forEach(d => amb.add(d));
        if (!n && y.v === 0) return;
        if (!n && (!cst || y.u && dim(y.u) !== '°' && y.u !== 'eV' || fit && y.v !== 1)) { n = derive(t, y.u); if (!n && t.man === '' && !derive.many) return; }
        if (!n && fit && small(y.v) && y.v !== 1) { ok = false; bad.push(t.raw); return; }
        if (n) { map.set(y, n); hit(n); link(field, y, n); n.dep.forEach(d => dep.add(d)); return; }
        // 100 may be 10 squared: a power of the data must not pass as a constant
        if (Math.abs(y.v) >= 4) nodes.forEach(q => { if (q.kind === 'g' && q.conv || q.kind === 'part' || !q.dep.size) return; const b = Math.abs(q.base); if (b !== 1 && (near(b * b, y.v, 1e-3) || near(b * b * b, y.v, 1e-3) || near(b, y.v, 1e-3) && q.kind === 'c')) q.dep.forEach(d => amb.add(d)); });
        if (!cst) { ok = false; bad.push(t.raw); return; }
        if (fc && small(y.v) && y.v !== 1 && !fc.some(v => near(v, y.v)) && !/100|1000/.test(t.raw)) { ok = false; bad.push(t.raw); }
      });
      if (/sin|cos|tan/.test(text)) lv.forEach(([y]) => { if (!map.has(y) && TRIG.includes(y.v) || y.v === 2 && /sin|cos|tan/.test(form ? text.slice(form.a, form.b) : '')) G.forEach(g => { if (g.u === '°' && !lv.some(([z]) => z.u === '°')) amb.add(g.i); }); });
      if (form && !nameOf(form)) { const n = formula(form, val); if (n && G.some((g, i) => { const V = G.map(q => q.v); V[i] = TEST[i]; const p = n.now(V), q = ev(x, z => map.has(z) ? map.get(z).now(V) : z.v); return !near(p, q, 0.03); })) bad.push('form'); }
      if (!ok) { /* keep the value for later links, but the question is refused */ }
      G.forEach(g => { // two equal numbers in the data: only safe when their order does not matter
        const y0 = g => { const e = [...map].find(([, n]) => n.kind === 'g' && n.g.i === g.i); return e ? e[1].base : NaN; };
        const ks = [...map].filter(([, n]) => n.kind === 'g' && near(n.base, y0(g), 1e-9)), is = new Set(ks.map(([, n]) => n.g.i));
        if (is.size < 2 || !is.has(g.i)) return; const rv = ks.map(([, n]) => n).reverse(), sw = new Map(map); ks.forEach(([y], i) => sw.set(y, rv[i]));
        if (!near(ev(x, z => map.has(z) ? map.get(z).now(TEST) : z.v), ev(x, z => sw.has(z) ? sw.get(z).now(TEST) : z.v), 1e-6)) is.forEach(i => amb.add(i));
      });
      const now = V => ev(x, z => map.has(z) ? map.get(z).now(V) * (near(map.get(z).base, z.v, 0.03) ? 1 : 1) : z.v);
      return { base: val, now, dep, kind: 'c', used: 1, sub: subs(x, [...map].map(([y, n]) => ({ y, n }))) };
    }
    const hasSymPow = f => { let r = false; walk(f, y => { if (y.k === '^' && !pure(y.r)) r = true; }); return r; };
    function prose(field, tk, text) {
      tk.forEach((t, i) => {
        if (t.t === 'f' || t.t === 'rt') { t.parts.forEach(p => prose(field, sci(text, lex(text, p[0], p[1])), text)); return; }
        if (t.t !== 'num') return;
        if (/^\s*(ગુણ|માર્ક|લા|લી|લું)/.test(text.slice(t.b, t.b + 6))) return;
        const u = unitAt(prepNum(text, tk), i + 1); const m = matches(t);
        const comp = m.filter(n => n.kind === 'c'); const bu = byUnit(t, u);
        if (!m.length && bu.length) { const n = bu[bu.length - 1]; link(field, { tok: t }, n, t.v / n.base); return; }
        if (t.v === 0) return;
        if (m.length && u && small(t.v)) { const w = bu.length ? bu : m.filter(n => dim(n.un) === dim(u.txt) && dim(u.txt)); if (!w.length) { bad.push(t.raw); return; } const n = w[w.length - 1]; link(field, { tok: t }, n, t.v / n.base); return; }
        if (m.length && (u || !small(t.v))) { const n = comp.length ? pick(comp, u && u.txt) : m[0]; if (!comp.length && m.length > 1) m.forEach(x => x.g && amb.add(x.g.i)); link(field, { tok: t }, n); }
        else if (m.length) m.forEach(n => n.dep.forEach(d => loose.push({ g: d, v: t.v, prose: 1 })));
        else if (!small(t.v) && !CONST.some(c => near(c, t.v, 1e-4))) { const ab = nodes.filter(n => n.kind === 'c' && n.base < 0 && near(-n.base, t.v, cap(t))); const pt = parts0.filter(n => n.dep.size && near(n.base, t.v, cap(t))); if (ab.length) link(field, { tok: t }, pick(ab, u && u.txt), -1); else if (pt.length && pt.every(n => near(n.now(TEST), pt[0].now(TEST), 1e-3))) link(field, { tok: t }, pt[0]); else bad.push(t.raw); }
        else if (u && !m.length && !CONST.some(c => near(c, t.v, 1e-4))) bad.push(t.raw);
      });
    }
    texts.forEach(([field, text]) => {
      pieces(text, 0, text.length).forEach(p => {
        const segs = [{ tk: [], at: -1 }];
        p.forEach(t => { if (t.t === '=' || t.t === '≈') segs.push({ tk: [], at: t.a }); else segs[segs.length - 1].tk.push(t); });
        if (segs.length === 1) { const x = tree(text, segs[0].tk); if (x && pure(x) && x.k !== 'n' && !(x.k === 'neg')) { const had = bad.length; calcQuiet(field, x, text); if (bad.length > had) { /* counted */ } } else prose(field, segs[0].tk, text); }
        else chain(field, segs.filter(z => z.tk.length), text);
      });
    });
    function calcQuiet(field, x, text) { const n = calc(field, x, null, ev(x), text); if (n) nodes.push(Object.assign(n, { kind: 'c' })); }

    // small numbers used more than once may be formula constants
    const by = {}; loose.forEach(l => { (by[l.g] = by[l.g] || []).push(l); });
    Object.values(by).forEach(l => { const w = l.filter(x => !x.form && !x.prose); if (w.length > 1 || l.some(x => x.prose)) amb.add(l[0].g); });

    eqAmb.forEach(d => amb.add(d));
    G.forEach(g => { if (/^n/.test(g.name || '') && all.includes(`[[sub|${g.tok.raw}]]`)) amb.add(g.i); });
    if (perMin || /કલાક|km\/h/.test(it.q)) G.forEach(g => { if ((g.v === 60 || g.v === 3600) && /60|3600/.test(all) && !g.u.match(/^°/)) amb.add(g.i); });
    // the final answer
    const aset = [];
    if (mc || it.cat === 'fib') {
      const s = it.ans, off = mc ? (/^\s*\([A-D]\)\s*/.exec(s) || [''])[0].length : 0;
      const tk = sci(s, lex(s, off, s.length)); const L = []; flat(s, tk, L);
      if (!L.length) bad.push('ans');
      if ((s.match(/[\u0A80-\u0AFF]+/g) || []).length > 2) bad.push('words');
      const T = mc ? tree(s, sci(s, lex(s, off, s.length))) : null;
      if (T && pure(T) && T.k !== 'n' && !(T.k === 'neg' && T.l.k === 'n')) { const b = ev(T); const m = nodes.filter(n => n.kind === 'c' && near(n.base, b, 0.002)); if (m.length) { const n = m[m.length - 1]; aset.push({ tree: T, t: { v: b, a: T.a, b: T.b }, n }); L.length = 0; } }
      L.forEach(t => {
        const m = nodes.filter(n => n.kind === 'c' && near(Math.abs(n.base), t.v, Math.max(cap(t), 0.002)));
        const g = nodes.filter(n => n.kind === 'g' && !n.conv && eq(n, t));
        let n = m.length ? m[m.length - 1] : g.length === 1 ? g[0] : null;
        if (!n) { const pt = prepNum(s, tk), bu = byUnit(t, unitAt(pt, pt.findIndex(z => z.a === t.a) + 1)); if (bu.length) { const z = bu[bu.length - 1], k = t.v / Math.abs(z.base); n = { base: z.base * k, now: V => z.now(V) * k, dep: z.dep }; } }
        if (!n) { bad.push('ans ' + t.raw); return; }
        if (m.length && new Set(m.map(q => Math.abs(q.now(TEST)).toPrecision(5))).size > 1 && m.some(q => Math.abs(Math.abs(q.now(TEST)) / Math.abs(n.now(TEST)) - 1) > 0.02)) n.dep.forEach(d => amb.add(d));
        aset.push({ t, n: { base: Math.abs(n.base), now: V => { const v = n.now(V); return n.base < 0 ? -v : v; }, dep: n.dep } });
      });
    } else if (!edits.ans.length && !edits.exp.length) bad.push('none');
    aset.forEach(a => hit(a.n));
    return { G, nodes, edits, bad, amb, used, reach, aset, mc, TEST };
  }
  function flat(s, tk, L) { tk.forEach((t, i) => { if (t.t === 'num') L.push(t); else if (t.t === 'f' || t.t === 'rt') t.parts.forEach(p => flat(s, sci(s, lex(s, p[0], p[1])), L)); }); }

  function apply(text, list, V, ch) {
    let warn = false; const ed = [];
    list.slice().sort((a, b) => a.a - b.a || b.b - a.b).forEach(e => {
      if (ed.some(o => o.a <= e.a && o.b >= e.b)) return;
      const v = e.now(V); if (!isFinite(v)) { warn = true; return; }
      if (e.tree) {
        if (e.parts) {
          const m = new Map(e.parts.map(p => [p.y, p.n.now(V)]));
          const w = ev(e.tree, z => m.has(z) ? m.get(z) : z.v);
          if (near(w, v, 0.004)) { e.parts.forEach(p => { if (near(p.n.now(V), p.y.v, 1e-9)) return; ed.push({ a: p.y.tok.a, b: p.y.tok.b, t: style(p.y.tok, p.n.now(V)).t }); }); return; }
        }
        if (near(ev(e.tree), v, 1e-6) && !(e.form && [...e.dep].some(d => ch.has(d)))) return;
        if (e.form) {
          const F = e.form; const go = y => { if (y.k !== 'par' && F.look(y)) return { k: 's', v: F.look(y) }; return Object.assign({}, y, y.l ? { l: go(y.l) } : {}, y.r ? { r: go(y.r) } : {}); };
          ed.push({ a: e.a, b: e.b, t: show(go(F.f), y => style({ raw: '000' }, y.v.now(V)).t + (y.v.u === '°' ? '°' : '')) }); return;
        }
        if (e.frac) { for (let d = 1; d <= 60; d++) { const n = v * d; if (Math.abs(n) < 1000 && Math.abs(n - Math.round(n)) < 1e-9 * Math.max(1, Math.abs(n))) { ed.push({ a: e.a, b: e.b, t: d === 1 ? String(Math.round(n)) : `[[f|${Math.round(n)}|${d}]]` }); return; } } }
        ed.push({ a: e.a, b: e.b, t: style({ raw: '000' }, v).t }); return;
      }
      if (near(v, e.tok.v, 1e-9) || e.tok.v !== 0 && near(v, e.tok.v, 1e-9)) return;
      const r = style(e.tok, v);
      ed.push({ a: e.a, b: e.b, t: r.t });
      if (e.res && !r.exact && e.eqAt >= 0 && text[e.eqAt] === '=') ed.push({ a: e.eqAt, b: e.eqAt + 1, t: '≈' });
    });
    ed.sort((a, b) => b.a - a.a); let s = text;
    ed.forEach(e => { s = s.slice(0, e.a) + e.t + s.slice(e.b); });
    if (s !== text && !/([=≈]) ?([−+]?[\d.]+)(?: [^=≈\n]{1,10})? [=≈] ?\2(?![\d.])/.test(text)) s = s.replace(/([=≈]) ?([−+]?[\d.]+)(?: [^=≈\n]{1,10})? [=≈] ?\2(?![\d.]| ?[×·])/g, '$1 $2');
    return { s, warn };
  }

  // Work the question out again. vals: new value for each number in the question (same order as givens()).
  function recalc(it, vals) {
    const R = read(it);
    const ch = R.G.filter((g, i) => !near(vals[i], g.v, 1e-12)).map(g => g.i);
    if (!ch.length) return { same: true };
    if (ch.some(i => R.G[i].fixed)) return { fail: 'const' };
    if (ch.some(i => /^(sin|cos)/.test(R.G[i].name || '') && Math.abs(vals[i]) > 1)) return { fail: 'value' };
    if (R.bad.length) return { fail: 'read', why: R.bad };
    if (ch.some(i => R.amb.has(i))) return { fail: 'amb' };
    if (ch.some(i => !R.used.has(i) || !R.reach.has(i))) return { fail: 'unused' };
    if (vals.some((v, i) => !isFinite(v) || R.G[i].v === 0 && v !== 0 || v === 0 && R.G[i].v !== 0)) return { fail: 'value' };
    // unchanged data must give the old solution back
    const V0 = R.G.map(g => g.v);
    for (const e of [...R.edits.ans, ...R.edits.exp]) { const v = e.now(V0), o = e.tree ? ev(e.tree) : e.tok.v; if (!near(v, o, 0.03)) return { fail: 'read', why: ['base'] }; const w = e.now(vals); if (!isFinite(w) || Math.abs(w) > 1e40) return { fail: 'value' }; if (e.name && /^n/.test(e.name) && !e.tree && Number.isInteger(v) && v <= 12 && !Number.isInteger(sig(w, 9)) && !/વક્રીભવન/.test(it.q)) return { fail: 'value' }; if (v * w < 0 || w === 0 && v !== 0) return { fail: 'value' }; }
    const out = { ans: it.ans, exp: it.exp || '' }; const seenN = R.G.map(g => ({ v: g.v, n: vals[g.i], tok: g.tok }));
    [...R.edits.ans, ...R.edits.exp].forEach(e => { if (e.tok && !e.tree) seenN.push({ v: e.tok.v, n: e.now(vals), tok: e.tok }); });
    ['fig', 'figA'].forEach(k => { if (it[k]) out[k] = figure(it[k], seenN); });
    const x = apply(out.exp, R.edits.exp, vals, new Set(ch)); out.exp = x.s; if (x.warn) return { fail: 'value' };
    if (agree(it.exp || '') && !agree(out.exp)) return { fail: 'read', why: ['agree'] };
    if (it.cat === 'sum' || it.cat === 'theory') {
      const y = apply(out.ans, R.edits.ans, vals, new Set(ch)); out.ans = y.s; if (y.warn) return { fail: 'value' };
      if (agree(it.ans) && !agree(out.ans)) return { fail: 'read', why: ['agree'] };
      if (out.ans === it.ans) return { fail: 'unused' };
      return out;
    }
    for (const a of R.aset) { const v = a.n.now(vals); if (!isFinite(v) || v <= 0 && a.t.v > 0) return { fail: 'value' }; }
    if (!R.aset.some(a => ch.some(i => a.n.dep.has(i)))) return { fail: 'unused' };
    const put = (s, L, f) => { let r = s; L.map((t, i) => ({ t, v: f(t, i) })).sort((a, b) => b.t.a - a.t.a).forEach(({ t, v }) => { if (!near(v, t.v, 1e-9)) r = r.slice(0, t.a) + style(t, v).t + r.slice(t.b); }); return r; };
    const A = R.aset;
    if (!R.mc) { out.ans = put(it.ans, A.map(a => a.t), (t, i) => A[i].n.now(vals)); return out; }
    const lab = o => (/^\s*\([A-D]\)\s*/.exec(o) || [''])[0].length;
    const ai = it.opts.indexOf(it.ans);
    const rat = (v, o) => { if (o && /\[\[rt/.test(o)) return style({ raw: '000' }, v).t; if (o && /π/.test(o)) return style({ raw: '000' }, v).t; for (let d = 1; d <= 20; d++) { const n = v * d; if (Math.abs(n) < 1000 && Math.abs(n - Math.round(n)) < 1e-7 * Math.max(1, Math.abs(n))) return d === 1 ? String(Math.round(n)).replace('-', '−') : (n < 0 ? '−' : '') + `[[f|${Math.abs(Math.round(n))}|${d}]]`; } return style({ raw: '000' }, v).t; };
    const dec = t => (String(t).split('.')[1] || '').length;
    let right = '';
    const mk = (o, k, tweak) => {
      if (k === ai) return A[0].tree ? o.slice(0, A[0].tree.a) + rat(A[0].n.now(vals), o) + o.slice(A[0].tree.b) : put(o, A.map(a => a.t), (t, i) => A[i].n.now(vals));
      const tk = sci(o, lex(o, lab(o), o.length)); const T = tree(o, tk); const L = []; flat(o, tk, L);
      if (T && pure(T) && A.length === 1 && (A[0].tree || L.length > 1)) { const b = ev(T); if (!b) return o; const v = A[0].n.now(vals) * b / A[0].t.v * (tweak || 1); return o.slice(0, T.a) + rat(near(v, Math.round(v * 60) / 60, 1e-6) ? v : sig(v, 3), o) + o.slice(T.b); }
      return put(o, L, (t, i) => {
        const a = A.length === 1 ? A[0] : A[i]; const val = a ? a.n.now(vals) : t.v;
        if (t.v === 0 || !a) return t.v;
        if (near(t.v, a.t.v, 1e-9) && !tweak) return val;
        // a wrong option that is a step of the working, or the data itself, moves with it
        const c = tweak ? [] : R.nodes.filter(n => near(n.base, t.v, 1e-6) && !n.conv && [...n.dep].some(d => ch.includes(d)));
        let v = c.length && !near(Math.abs(c[c.length - 1].now(vals)), val, 0.02) ? Math.abs(c[c.length - 1].now(vals)) : val * t.v / a.t.v * (tweak || 1);
        if (t.man === undefined && a.t.man === undefined) { // no more decimals than the right answer has
          const nd = Math.max(dec(style(a.t, val).t), Math.abs(v) < 1 && Number.isInteger(t.v) === false ? 2 : 0);
          const w = Number(v.toFixed(nd)); if (w && Math.abs(v) < 1e6) v = w;
        }
        return sig(v, 4);
      });
    };
    let opts = it.opts.map((o, k) => mk(o, k));
    const body = o => o.slice(lab(o)).replace(/\s/g, '');
    for (let r = 0, tw = [1.5, 2.5, 0.4, 3, 0.25, 5]; r < 6; r++) {
      const dup = opts.findIndex((o, k) => k !== ai && opts.some((p, j) => j !== k && body(p) === body(o)));
      if (dup < 0) break; opts[dup] = mk(it.opts[dup], dup, tw[r]);
    }
    if (new Set(opts.map(body)).size < opts.length) return { fail: 'opts' };
    out.opts = opts; out.ans = opts[ai];
    return out;
  }
  // numbers written in a drawing follow the data; '' when a label cannot be decided
  function figure(svg, L) {
    const S = '⁰¹²³⁴⁵⁶⁷⁸⁹', up = t => t.replace(/\[\[sup\|([^\]]*)\]\]/g, (m, e) => e.replace(/[−-]/g, '⁻').replace(/\d/g, d => S[d])).replace(/ × /g, '×');
    let bad = false;
    const out = svg.replace(/(<text[^>]*>)([\s\S]*?)(<\/text>)/g, (m, a, body, z) => a + body.split(/(<tspan[^>]*>[^<]*<\/tspan>)/).map(part => part.startsWith('<') ? part : part.replace(/(\d+(?:\.\d+)?)(?:( ?× ?)10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?(?![\d.]*[a-zπ](?![a-zA-Z]))/g, (t, n, x, e) => {
      const v = Number(n) * (e ? Math.pow(10, Number(e.replace(/⁻/g, '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, d => S.indexOf(d)))) : 1);
      const h = L.filter(l => near(l.v, v, 1e-6)); if (!h.length || h.every(l => near(l.n, l.v, 1e-9))) return t;
      if (h.some(l => !near(l.n, h[0].n, 1e-6))) { bad = true; return t; }
      return up(style(h[0].tok, h[0].n).t);
    })).join('') + z);
    return bad ? '' : out;
  }
  // drawings when only the data is known: an answer drawing that shows any other number is left out
  function figures(it, vals) {
    const L = givens(it.q).map(g => ({ v: g.v, n: vals[g.i], tok: g.tok })), o = {};
    if (it.fig) o.fig = figure(it.fig, L);
    if (it.figA) { const t = [...it.figA.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map(m => m[1].replace(/<tspan[^>]*>[^<]*<\/tspan>/g, '')).join(' | '); o.figA = (t.match(/\d+(?:\.\d+)?/g) || []).every(n => small(Number(n)) || L.some(l => near(l.v, Number(n)))) ? figure(it.figA, L) : ''; }
    return o;
  }
  const skel = q => { let s = q; givens(q).slice().sort((a, b) => b.a - a.a).forEach(g => { s = s.slice(0, g.a) + '#' + s.slice(g.b); }); return s.replace(/\s+/g, ' ').trim(); };
  // the teacher gives the right answer: the other three options move with it
  function options(it, ans) {
    const lab = o => (/^\s*\([A-D]\)\s*/.exec(o) || [''])[0].length, ai = it.opts.indexOf(it.ans);
    const nums = (o, a) => { const L = []; flat(o, sci(o, lex(o, a, o.length)), L); return L; };
    const A = nums(it.ans, lab(it.ans)), B = nums(ans, lab(ans));
    if (ai < 0 || !A.length || A.length !== B.length || A.some(t => !t.v)) return null;
    const mk = (o, k, w) => { if (k === ai) return ans; const L = nums(o, lab(o)); let r = o; L.map((t, i) => { const j = L.length === A.length ? i : 0; return { t, v: sig(t.v * B[j].v / A[j].v * (w || 1), 3) }; }).reverse().forEach(({ t, v }) => { if (t.v && !near(v, t.v, 1e-9)) r = r.slice(0, t.a) + style(t, v).t + r.slice(t.b); }); return r; };
    const out = it.opts.map((o, k) => mk(o, k)), body = o => o.slice(lab(o)).replace(/\s/g, '');
    [1.5, 0.4, 3, 0.25].forEach(w => { const d = out.findIndex((o, k) => k !== ai && out.some((p, j) => j !== k && body(p) === body(o))); if (d >= 0) out[d] = mk(it.opts[d], d, w); });
    return new Set(out.map(body)).size === out.length ? out : null;
  }
  // write new numbers into the question text
  function setGivens(q, vals) { const G = givens(q); let s = q; G.slice().sort((a, b) => b.a - a.a).forEach(g => { if (!near(vals[g.i], g.v, 1e-12)) s = s.slice(0, g.a) + style(g.tok, vals[g.i]).t + s.slice(g.b); }); return s; }
  // which numbers can be changed with automatic working
  function check(it) {
    const G = givens(it.q);
    return G.map((g, i) => { if (g.v === 0) return { ...g, ok: false, fail: 'zero' }; const V = G.map(x => x.v); V[i] = g.v * 1.1; let r = recalc(it, V); if (r.fail === 'value') { V[i] = g.v * 0.9; r = recalc(it, V); } return { ...g, ok: !r.fail, fail: r.fail, why: r.why }; });
  }
  root.Calc = { figures, options, skel, givens, recalc, check, setGivens, read };
})(typeof window !== 'undefined' ? window : globalThis);
