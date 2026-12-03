/* Gold Coast Motors: inner pages (inventory list, vehicle page). No dependencies except Lenis, loaded before this file. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* smooth scroll: not built under reduced motion; horizontal rows are marked data-lenis-prevent-horizontal */
  let lenis = null;
  if (!still && window.Lenis) lenis = window.gcmLenis = new Lenis({ autoRaf: true, anchors: { offset: -84 } });
  let lockY = 0;
  const lock = on => {
    const b = document.body.style;
    if (on) { if (lenis) lenis.stop(); lockY = scrollY; Object.assign(b, { position: 'fixed', top: `-${lockY}px`, left: '0', right: '0', width: '100%' }); }
    else { Object.assign(b, { position: '', top: '', left: '', right: '', width: '' }); scrollTo(0, lockY); if (lenis) { lenis.scrollTo(lockY, { immediate: true, force: true }); lenis.start(); } }
  };

  /* sticky bar, as on the homepage */
  const hdr = $('.hdr');
  const stick = () => hdr.classList.toggle('is-stuck', scrollY > 140);
  addEventListener('scroll', stick, { passive: true }); stick();

  /* phone menu: slides in from the right; Esc and the close button slide it out; Inventory opens its own list */
  const sheet = $('.msheet'), mnu = $('.mnu');
  if (sheet && mnu && sheet.showModal) {
    const shut = () => {
      if (!sheet.open || sheet.classList.contains('out')) return;
      if (still) { sheet.close(); return; }
      sheet.classList.add('out');
      const end = () => { clearTimeout(t); sheet.classList.remove('out'); sheet.close(); }, t = setTimeout(end, 800);
      sheet.addEventListener('animationend', end, { once: true });
    };
    mnu.addEventListener('click', () => { lock(true); sheet.showModal(); sheet.focus({ preventScroll: true }); mnu.setAttribute('aria-expanded', 'true'); });
    sheet.addEventListener('cancel', e => { e.preventDefault(); shut(); });
    sheet.addEventListener('close', () => { mnu.setAttribute('aria-expanded', 'false'); lock(false); });
    $$('[data-close]', sheet).forEach(b => b.addEventListener('click', shut));
    $$('a', sheet).forEach(a => a.addEventListener('click', () => sheet.close()));
    $$('.ms-x', sheet).forEach(b => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', on); b.parentElement.classList.toggle('open', on);
    }));
  }
  /* touch screens with the desktop bar: the first tap on Inventory opens the dropdown, the second follows the link */
  $$('.has-dd > a').forEach(a => a.addEventListener('click', e => {
    const li = a.parentElement;
    if (matchMedia('(hover: none)').matches && !li.classList.contains('open')) { e.preventDefault(); li.classList.add('open'); }
  }));
  document.addEventListener('click', e => { if (!e.target.closest('.has-dd')) $$('.has-dd.open').forEach(li => li.classList.remove('open')); });

  /* saved cars: kept in this browser, counted in the top bar */
  const KEY = 'gcm-saved';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const write = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  let saved = read();
  const paint = () => {
    $$('[data-save]').forEach(b => b.setAttribute('aria-pressed', saved.includes(b.dataset.save)));
    const n = $('.util b'); if (n) n.textContent = saved.length;
  };
  $$('[data-save]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.save; saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id]; write(saved); paint();
  }));
  paint();
  /* share: the system sheet where there is one, otherwise the link is copied and said so */
  $$('[data-share]').forEach(b => b.addEventListener('click', async () => {
    const url = new URL(b.dataset.share, location.href).href, title = b.dataset.title || document.title;
    const say = t => { const o = $('.v-say') || $('#srp-say'); if (o) { o.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { o.textContent = ''; }, 3200); } };
    try { if (navigator.share) { await navigator.share({ title, url }); return; } await navigator.clipboard.writeText(url); say('Link copied'); }
    catch (e) { if (e && e.name !== 'AbortError') say('Could not copy the link'); }
  }));

  /* ---------- inventory list ---------- */
  const grid = $('#grid');
  if (grid) {
    const form = $('#tb'), cards = $$('.card', grid), stat = $('#stat'), chips = $('#chips'), none = $('#none'), pgn = $('.pgn'), clr = $('#clear');
    const total = Number(grid.dataset.total), ranges = $$('.rg', form);
    const k = n => n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`;
    const FMT = {
      price: (a, b, lo, hi) => `$${k(a)} – $${k(b)}${b >= hi ? '+' : ''}`,
      miles: (a, b, lo, hi) => `${k(a)} – ${k(b)}${b >= hi ? '+' : ''} mi`
    };
    const ONE = { price: (n, top) => `$${k(n)}${top ? '+' : ''}`, miles: (n, top) => `${k(n)}${top ? '+' : ''} mi` };
    const LABEL = { year: 'Year', make: 'Make', model: 'Model', price: 'Price', miles: 'Mileage' }, SEL = ['year', 'make', 'model'], RSEL = ['price', 'miles'], ALL = ['year', 'make', 'model', 'price', 'miles'];
    /* the model list follows the chosen make */
    const mopts = $$('option[data-make]', form.elements.model);
    const models = () => { const mk = form.elements.make.value, ms = form.elements.model; mopts.forEach(o => { o.hidden = o.disabled = !!mk && o.dataset.make !== mk; }); if (ms.selectedOptions[0] && ms.selectedOptions[0].disabled) ms.value = ''; };
    form.elements.make.addEventListener('input', models);
    const rv = r => { const [x, y] = $$('input', r); return { k: r.dataset.k, lo: Number(r.dataset.min), hi: Number(r.dataset.max), a: Number(x.value), b: Number(y.value), x, y }; };
    const params = new URLSearchParams(location.search);
    [...form.elements].forEach(el => { if (el.name && params.has(el.name)) el.value = params.get(el.name); });
    /* the two thumbs never cross: the one being moved stops at the other */
    ranges.forEach(r => $$('input', r).forEach((el, j) => el.addEventListener('input', () => {
      const v = rv(r); if (v.a > v.b) { if (j === 0) v.x.value = v.b; else v.y.value = v.a; }
      /* touch has no hover: the flags stay up for a moment after the last move */
      r.classList.add('act'); clearTimeout(r.t); r.t = setTimeout(() => r.classList.remove('act'), 1400);
    })));
    const apply = () => {
      const f = Object.fromEntries(new FormData(form)), q = (f.q || '').trim().toLowerCase();
      const rs = ranges.map(rv), on = rs.filter(v => v.a > v.lo || v.b < v.hi);
      rs.forEach(v => {
        const t = v.x.parentNode, span = v.hi - v.lo, act = on.includes(v);
        t.style.setProperty('--a', (v.a - v.lo) / span); t.style.setProperty('--b', (v.b - v.lo) / span);
        const txt = FMT[v.k](v.a, v.b, v.lo, v.hi), [fa, fb] = $$('.rg-v', t);
        fa.textContent = ONE[v.k](v.a, false); fb.textContent = ONE[v.k](v.b, v.b >= v.hi); t.parentNode.classList.toggle('on', act);
        v.x.setAttribute('aria-valuetext', txt); v.y.setAttribute('aria-valuetext', txt);
        /* when both thumbs sit at the top end, the lower one must stay reachable */
        v.x.style.zIndex = v.a >= v.hi - (v.hi - v.lo) * .05 ? 3 : 1;
      });
      const hit = c => {
        const d = c.dataset;
        if (q && !d.text.includes(q)) return false;
        for (const k of SEL) if (f[k] && d[k] !== f[k]) return false;
        for (const k of RSEL) if (f[k]) { const [lo, hi] = f[k].split('-').map(Number), n = Number(d[k]); if (n < lo || n > hi) return false; }
        for (const v of on) { const n = Number(d[v.k]); if (n < v.a || (v.b < v.hi && n > v.b)) return false; }
        return true;
      };
      const [key, dir] = (f.sort || 'price-d').split('-');
      const shown = cards.filter(hit).sort((a, b) => (Number(a.dataset[key]) - Number(b.dataset[key])) * (dir === 'd' ? -1 : 1));
      cards.forEach(c => { c.hidden = !shown.includes(c); });
      shown.forEach(c => grid.appendChild(c));
      ALL.forEach(k => form.elements[k].classList.toggle('on', !!f[k]));
      const filtered = !!(q || ALL.some(k => f[k]) || on.length);
      stat.textContent = !filtered ? `Showing 1–${shown.length} of ${total}` : shown.length ? `${shown.length} ${shown.length === 1 ? 'match' : 'matches'}` : 'No matches';
      chips.innerHTML = '';
      const chip = (label, off) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.innerHTML = `<span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>`; b.firstChild.textContent = label; b.setAttribute('aria-label', `Remove filter: ${label}`); b.addEventListener('click', off); chips.appendChild(b); };
      if (q) chip(`“${f.q.trim()}”`, () => { form.elements.q.value = ''; apply(); });
      ALL.forEach(k => { if (f[k]) chip(`${LABEL[k]}: ${form.elements[k].selectedOptions[0].textContent}`, () => { const el = form.elements[k]; el.value = ''; models(); apply(); el.focus(); }); });
      on.forEach(v => chip(`${LABEL[v.k]}: ${FMT[v.k](v.a, v.b, v.lo, v.hi)}`, () => { v.x.value = v.lo; v.y.value = v.hi; apply(); v.x.focus(); }));
      const nb = $('.tb-x b', form), nf = ALL.filter(k => f[k]).length + on.length; nb.hidden = !nf; nb.textContent = nf;
      clr.hidden = !filtered; none.hidden = shown.length > 0; grid.hidden = shown.length === 0; pgn.hidden = filtered;
      const u = new URLSearchParams(); if (view === 'list') u.set('view', 'list'); if (f.q) u.set('q', f.q); ALL.forEach(k => { if (f[k]) u.set(k, f[k]); }); if (f.sort && f.sort !== 'price-d') u.set('sort', f.sort);
      on.forEach(v => { if (v.a > v.lo) u.set(v.k + '0', v.a); if (v.b < v.hi) u.set(v.k + '1', v.b); });
      history.replaceState(null, '', u.toString() ? `?${u}` : location.pathname);
    };
    form.addEventListener('input', apply); form.addEventListener('submit', e => e.preventDefault());
    /* list or grid: remembered in this browser, carried in the address as ?view=grid */
    const vbs = $$('.vw button'), VKEY = 'gcm-view2';
    /* phones have no list view: the switch is hidden there and the grid is always used */
    const phone = matchMedia('(max-width: 640px)');
    let view = phone.matches ? 'grid' : params.get('view') || (() => { try { return localStorage.getItem(VKEY); } catch (e) { return null; } })() || 'grid';
    const setView = v => { view = v === 'list' ? 'list' : 'grid'; grid.classList.toggle('g', view === 'grid'); vbs.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view)); try { localStorage.setItem(VKEY, view); } catch (e) {} };
    vbs.forEach(b => b.addEventListener('click', () => { setView(b.dataset.view); apply(); }));
    setView(view);
    phone.addEventListener('change', e => { if (e.matches && view !== 'grid') { grid.classList.add('g'); view = 'grid'; vbs.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === 'grid')); apply(); } });
    /* phone: the criteria open from one button. The sort select lives on the results line (form="tb") */
    const tx = $('.tb-x', form), tc = $('.tb-c', form);
    form.elements.sort.addEventListener('input', apply);
    /* the panel opens by its measured height, then lets its content overflow (slider flags, focus rings); it closes from that height */
    const setPanel = (o, now) => {
      clearTimeout(tc.t); tx.setAttribute('aria-expanded', o);
      if (o) { tc.classList.add('open'); tc.style.maxHeight = tc.scrollHeight + 'px'; tc.t = setTimeout(() => { tc.classList.add('done'); tc.style.maxHeight = 'none'; }, now || still ? 0 : 720); }
      else { tc.style.maxHeight = tc.scrollHeight + 'px'; tc.classList.remove('done'); void tc.offsetHeight; tc.classList.remove('open'); tc.style.maxHeight = ''; }
    };
    tx.addEventListener('click', () => setPanel(!tc.classList.contains('open')));
    if ([...new URLSearchParams(location.search).keys()].some(k => !['q', 'sort', 'view'].includes(k))) { setPanel(true, true); }
    models();
    const reset = () => { form.reset(); models(); apply(); form.elements.q.focus(); };
    clr.addEventListener('click', reset); $('#none-clear').addEventListener('click', reset);
    apply();
  }

  /* ---------- vehicle page: gallery ---------- */
  const track = $('.g-track');
  if (track) {
    const n = track.children.length, cnt = $('.g-stage .g-cnt'), thumbs = $$('.g-thumbs button'), strip = $('.g-thumbs');
    const prev = $('.g-stage .st-p'), next = $('.g-stage .st-n');
    let i = 0;
    const at = () => Math.round(track.scrollLeft / track.clientWidth);
    const mark = k => {
      i = Math.max(0, Math.min(n - 1, k));
      cnt.textContent = `${i + 1} / ${n}`;
      thumbs.forEach((t, j) => t.setAttribute('aria-current', j === i));
      const t = thumbs[i]; if (t && strip.clientWidth) strip.scrollTo({ left: t.offsetLeft - (strip.clientWidth - t.clientWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    };
    const go = (k, jump) => { k = (k + n) % n; track.scrollTo({ left: k * track.clientWidth, behavior: still || jump || Math.abs(k - i) > 1 ? 'auto' : 'smooth' }); mark(k); };
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const k = at(); if (k !== i) mark(k); }); }, { passive: true });
    prev.addEventListener('click', () => go(i - 1)); next.addEventListener('click', () => go(i + 1));
    thumbs.forEach((t, j) => t.addEventListener('click', () => go(j, true)));
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } });
    addEventListener('resize', () => track.scrollTo({ left: i * track.clientWidth, behavior: 'auto' }));
    mark(0);
    /* full screen */
    const lb = $('.lb'), big = $('.lb img'), lcnt = $('.lb .g-cnt'); let back = null;
    if (lb && lb.showModal) {
      const src = k => track.children[k].querySelector('img').dataset.full;
      const show = k => { go(k, true); big.src = src(i); big.alt = `Photo ${i + 1} of ${n}`; lcnt.textContent = `${i + 1} / ${n}`; };
      const open = () => { show(i); lb.showModal(); lock(true); };
      $('.g-full').addEventListener('click', open);
      $$('[data-photo]').forEach(b => b.addEventListener('click', () => { i = Number(b.dataset.photo) - 1; back = b; open(); }));
      track.addEventListener('dblclick', open);
      $('.lb .cn-p').addEventListener('click', () => show(i - 1)); $('.lb .cn-n').addEventListener('click', () => show(i + 1));
      $('.lb-x').addEventListener('click', () => lb.close());
      lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1); });
      lb.addEventListener('close', () => { lock(false); (back || $('.g-full')).focus(); back = null; });
    }
  }

  /* ---------- forms: enquiry, contact, services, sell ---------- */
  $$('form.gf').forEach(form => {
    const el = form.elements, done = $('.of-done', form.parentNode);
    const fmtTel = v => { const d = v.replace(/\D/g, '').slice(0, 10); return d.length > 6 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d; };
    const fmtMi = v => { const d = v.replace(/\D/g, '').slice(0, 7); return d ? Number(d).toLocaleString('en-US') : ''; };
    el.phone.addEventListener('input', e => { e.target.value = fmtTel(e.target.value); });
    if (el.mileage) el.mileage.addEventListener('input', e => { e.target.value = fmtMi(e.target.value); });
    /* the homepage form hands over year / make / model / mileage in the address */
    if (form.hasAttribute('data-prefill')) { const q = new URLSearchParams(location.search); ['year', 'make', 'model', 'mileage'].forEach(k => { if (q.get(k) && el[k]) el[k].value = k === 'mileage' ? fmtMi(q.get(k)) : q.get(k); }); }
    const bad = (i, msg) => { const f = i.closest('.f'); f.classList.toggle('bad', !!msg); i.setAttribute('aria-invalid', msg ? 'true' : 'false'); $('.err', f).textContent = msg || ''; return !msg; };
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('[data-req]', form).forEach(i => { ok = bad(i, i.value.trim() ? '' : i.dataset.req) && ok; });
      ok = bad(el.name, el.name.value.trim() ? '' : 'Please tell us your name.') && ok;
      const hasE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim()), hasP = el.phone.value.replace(/\D/g, '').length === 10;
      ok = bad(el.email, el.email.value.trim() && !hasE ? 'This email address looks incomplete.' : !hasE && !hasP ? 'Add an email or a phone number so we can reply.' : '') && ok;
      ok = bad(el.phone, el.phone.value.trim() && !hasP ? 'Please enter all ten digits.' : '') && ok;
      if (!ok) { $('[aria-invalid=true]', form).focus(); return; }
      $('[data-name]', done).textContent = el.name.value.trim().split(/\s+/)[0];
      /* the panel keeps the form's height, so nothing below it jumps */
      form.parentNode.style.minHeight = form.parentNode.offsetHeight + 'px';
      form.hidden = true; done.hidden = false; done.focus();
    });
    $$('input,select', form).forEach(i => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') bad(i, ''); }));
  });

  /* ---------- long forms: finance application, sell your car ---------- */
  const fa = $('#fa-form');
  if (fa) {
    const vs0 = fa.elements.v_stock;
    const sets = $$('.fs', fa), railA = $$('.rail ol a'), done = $('.rail [data-done]'), total = $('.rail [data-total]'), bar = $('.rail-bar i'), railE = $('.rail-e'), sum = $('[data-sum]');
    const digits = v => v.replace(/\D/g, '');
    const FMT = {
      phone: v => { const d = digits(v).slice(0, 10); return d.length > 6 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d; },
      ssn: v => { const d = digits(v).slice(0, 9); return d.length > 5 ? `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d; },
      zip: v => digits(v).slice(0, 5),
      money: v => { const d = digits(v).slice(0, 9); return d ? Number(d).toLocaleString('en-US') : ''; },
      miles: v => { const d = digits(v).slice(0, 7); return d ? Number(d).toLocaleString('en-US') : ''; },
      vin: v => v.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '').slice(0, 17)
    };
    const BAD = {
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'This email address looks incomplete.',
      phone: v => digits(v).length === 10 ? '' : 'Please enter all ten digits.',
      ssn: v => digits(v).length === 9 ? '' : 'Please enter all nine digits.',
      zip: v => digits(v).length === 5 ? '' : 'Please enter a five-digit ZIP.',
      vin: v => v.length === 17 ? '' : 'A VIN has 17 characters.'
    };
    const live = el => !el.disabled && el.offsetParent !== null;
    const val = el => el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value.trim();
    const named = el => { const w = el.closest('.f'), s = w && w.querySelector(':scope > span'); return s ? s.childNodes[0].textContent.trim() : 'This field'; };
    const problem = el => { const v = val(el); if (!v) return el.hasAttribute('data-r') ? (el.type === 'checkbox' ? 'Please tick the box to continue.' : `${named(el)} is required.`) : ''; const k = el.dataset.k; return BAD[k] ? BAD[k](v) : ''; };
    const wrap = el => el.closest('.f, .ck');
    const show = (el, msg) => { const w = wrap(el); if (!w) return; w.classList.toggle('bad', !!msg); el.setAttribute('aria-invalid', msg ? 'true' : 'false'); const e = $('.err', w); if (e) e.textContent = msg || ''; };
    /* blocks that open on an answer: data-when="name<2" | "name=on" | "name=off" */
    const whens = $$('[data-when]', fa);
    const cond = () => whens.forEach(b => {
      const m = b.dataset.when.match(/^([\w]+)(<|=)(.+)$/), el = fa.elements[m[1]];
      let on = false;
      if (m[2] === '<') on = el.value !== '' && Number(el.value) < Number(m[3]);
      else on = m[3] === 'on' ? el.checked : !el.checked;
      const parentOff = b.parentElement.closest('[data-when][hidden]');
      b.hidden = !on;
      $$('input,select,textarea', b).forEach(i => { i.disabled = !on || !!parentOff; });
    });
    const tally = () => {
      let d = 0, t = 0;
      sets.forEach((s, i) => {
        const req = $$('[data-r]', s).filter(live), ok = req.filter(el => !problem(el)).length, a = railA[i];
        d += ok; t += req.length;
        const bad = $$('[aria-invalid=true]', s).filter(live).length;
        a.classList.toggle('done', req.length > 0 && ok === req.length); a.classList.toggle('bad', bad > 0);
        $('b', a).textContent = bad ? `${bad} to fix` : !req.length ? 'Optional' : ok === req.length ? 'Complete' : `${ok} / ${req.length}`;
      });
      done.textContent = d; total.textContent = t; bar.style.width = t ? `${Math.round(d / t * 100)}%` : '0';
      const veh = $('[data-veh]'); if (veh && vs) { const o = vs.selectedOptions[0], t = o && o.value ? o.textContent.split(' · ')[0] : ''; veh.textContent = t ? `For the ${t}` : veh.dataset.empty; veh.classList.toggle('empty', !t); }
      if (sum) { const f = fa.elements, parts = [f.year.value, f.make.value.trim(), f.model.value.trim()].filter(Boolean).join(' '), mi = f.mileage.value.trim(); const txt = [parts, mi ? `${mi} mi` : ''].filter(Boolean).join(' · '); sum.textContent = txt || sum.dataset.empty; sum.classList.toggle('empty', !txt); }
    };
    /* the vehicle list follows the chosen make; ?stock= picks the car the visitor came from */
    const vm = fa.elements.v_make, vs = fa.elements.v_stock;
    if (vm && vs) {
      const opts = $$('option[data-make]', vs);
      const narrow = () => { opts.forEach(o => { o.hidden = o.disabled = !!vm.value && o.dataset.make !== vm.value; }); if (vs.selectedOptions[0] && vs.selectedOptions[0].disabled) vs.value = ''; };
      vm.addEventListener('input', narrow);
      vs.addEventListener('input', () => { const o = vs.selectedOptions[0]; if (o && o.dataset.make) { vm.value = o.dataset.make; narrow(); } });
      const st = new URLSearchParams(location.search).get('stock'); if (st && opts.some(o => o.value === st)) { vs.value = st; vm.value = vs.selectedOptions[0].dataset.make; narrow(); }
    }
    if (fa.hasAttribute('data-prefill')) { const q = new URLSearchParams(location.search); ['year', 'make', 'model', 'mileage'].forEach(k => { if (q.get(k) && fa.elements[k]) fa.elements[k].value = k === 'mileage' ? FMT.miles(q.get(k)) : q.get(k); }); }
    const files = $('[data-files]'), drop = $('.drop');
    if (drop) { const inp = $('input', drop), empty = files.textContent; inp.addEventListener('change', () => { const n = inp.files.length; files.textContent = n ? `${n} ${n === 1 ? 'photograph' : 'photographs'} selected` : empty; }); ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, () => drop.classList.add('over'))); ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('over'))); }
    fa.addEventListener('input', e => {
      const el = e.target, k = el.dataset && el.dataset.k;
      if (FMT[k]) el.value = FMT[k](el.value);
      if (el.type === 'date') el.classList.toggle('has', !!el.value);
      if (el.getAttribute('aria-invalid') === 'true') show(el, problem(el));
      cond(); tally();
    });
    fa.addEventListener('focusout', e => { const el = e.target; if (el.matches && el.matches('input,select') && val(el)) { show(el, problem(el)); tally(); } });
    fa.addEventListener('submit', e => {
      e.preventDefault();
      const all = $$('input,select,textarea', fa).filter(live), wrong = all.filter(el => { const p = problem(el); show(el, p); return p; });
      tally();
      if (wrong.length) { railE.hidden = false; railE.textContent = `${wrong.length} ${wrong.length === 1 ? 'field needs' : 'fields need'} attention.`; wrong[0].focus(); return; }
      const box = $('#' + fa.dataset.done), f = fa.elements, nm = (f.a_first || f.first).value.trim();
      $('[data-name]', box).textContent = nm; fa.hidden = true; $('.rail').hidden = true; box.hidden = false;
      const y = box.getBoundingClientRect().top + scrollY - 120; if (lenis) lenis.scrollTo(y, { immediate: still }); else scrollTo(0, y);
      box.focus({ preventScroll: true });
    });
    /* the panel marks the section in view: the last one whose top has passed the upper third of the window */
    let spyT = 0;
    const spy = () => { let k = 0; sets.forEach((st, i) => { if (st.getBoundingClientRect().top < innerHeight * .38) k = i; }); railA.forEach((a, i) => a.setAttribute('aria-current', i === k)); };
    addEventListener('scroll', () => { cancelAnimationFrame(spyT); spyT = requestAnimationFrame(spy); }, { passive: true });
    spy();
    cond(); tally();
  }

  /* contact: open or closed right now, by the showroom's own clock (America/Chicago) */
  const openEl = $('[data-open]');
  if (openEl) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
      const get = t => parts.find(p => p.type === t).value;
      const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday')), mins = (Number(get('hour')) % 24) * 60 + Number(get('minute'));
      const H = [[600, 1080], [600, 1080], [600, 1080], [600, 1080], [600, 1080], [600, 1020], null], NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const clock = m => { const h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`; };
      const today = H[day], isOpen = !!today && mins >= today[0] && mins < today[1];
      let txt;
      if (isOpen) txt = `Open now until ${clock(today[1])}`;
      else if (today && mins < today[0]) txt = `Closed now, opens today at ${clock(today[0])}`;
      else { let k = (day + 1) % 7; while (!H[k]) k = (k + 1) % 7; txt = `Closed now, opens ${k === (day + 1) % 7 ? 'tomorrow' : NAMES[k]} at ${clock(H[k][0])}`; }
      $('span', openEl).textContent = txt; openEl.classList.toggle('on', isOpen); openEl.hidden = false;
      const row = $(`.ct-hrs [data-day="${day}"]`); if (row) row.classList.add('today');
    } catch (e) {}
  }

  /* footer map, as on the homepage */
  const mapEl = $('#map');
  if (mapEl) {
    const addCss = h => new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; l.onload = l.onerror = r; document.head.append(l); });
    const addJs = s => new Promise((r, j) => { const x = document.createElement('script'); x.src = s; x.onload = r; x.onerror = j; document.head.append(x); });
    const darken = map => { for (const ly of map.getStyle().layers) { const id = ly.id, t = ly.type; try {
      if (t === 'background') map.setPaintProperty(id, 'background-color', '#0d1117');
      else if (t === 'fill') { const c = /water/.test(id) ? '#080b10' : /building/.test(id) ? '#151b24' : /park|wood|grass|landcover|landuse/.test(id) ? '#10151c' : '#0e1218'; map.setPaintProperty(id, 'fill-color', c); map.setPaintProperty(id, 'fill-outline-color', c); }
      else if (t === 'line') map.setPaintProperty(id, 'line-color', /water|river/.test(id) ? '#080b10' : /motorway|trunk|primary/.test(id) ? '#3a4250' : /boundary/.test(id) ? '#232a35' : '#242b36');
      else if (t === 'symbol') { map.setPaintProperty(id, 'text-color', '#8d95a3'); map.setPaintProperty(id, 'text-halo-color', '#0d1117'); }
    } catch (e) {} } };
    const start = async () => { try {
      await addCss('https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.css');
      await addJs('https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.js');
      const at = [-88.2659197, 41.9213180];
      const map = new maplibregl.Map({ container: mapEl, style: 'https://tiles.openfreemap.org/styles/positron', center: at, zoom: 14.4, attributionControl: false, cooperativeGestures: true });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.once('style.load', () => darken(map));
      map.on('load', () => { darken(map); const p = document.createElement('div'); p.className = 'pin'; new maplibregl.Marker({ element: p }).setLngLat(at).addTo(map); mapEl.classList.add('is-live'); map.resize(); });
      new ResizeObserver(() => map.resize()).observe(mapEl);
    } catch (e) {} };
    new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); start(); } }, { rootMargin: '600px 0px' }).observe(mapEl);
  }
})();
