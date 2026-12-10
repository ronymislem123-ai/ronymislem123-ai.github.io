/* Koshytta – Interaktion. Ohne Abhängigkeiten. Inhalte bleiben ohne JavaScript sichtbar. */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const CFG = window.KOSHYTTA || {};
  const L = CFG.lang === 'en' ? 'en' : 'de';
  const T = CFG.t || {};
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Jahreszeit (Signature) ---------- */
  const seasonFromDate = () => { const m = new Date().getMonth(); return (m >= 10 || m <= 3) ? 'winter' : 'summer'; };
  let season = null;
  try { season = localStorage.getItem('koshytta-season'); } catch (e) {}
  const setSeason = (s, save) => {
    doc.dataset.season = s;
    document.querySelectorAll('[data-season-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.seasonBtn === s)));
    if (save) { try { localStorage.setItem('koshytta-season', s); } catch (e) {} }
  };
  setSeason(season === 'summer' || season === 'winter' ? season : seasonFromDate(), false);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-season-btn]');
    if (b) setSeason(b.dataset.seasonBtn, true);
  });

  /* ---------- Kopf: Ton, fest, ausblenden ---------- */
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.hero');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (header) {
      const solidAt = hero ? hero.offsetHeight - 80 : 10;
      header.classList.toggle('is-solid', y > solidAt);
      const menuOpen = document.querySelector('.nav-panel.is-open');
      header.classList.toggle('is-hidden', !menuOpen && y > 400 && y > lastY + 4);
      if (y < lastY - 4) header.classList.remove('is-hidden');
    }
    if (sticky) {
      const show = y > (hero ? hero.offsetHeight * .6 : 300);
      const nearEnd = (window.innerHeight + y) > (document.body.scrollHeight - 160);
      sticky.classList.toggle('is-visible', show && !nearEnd);
    }
    lastY = y;
  };
  const sticky = document.querySelector('.sticky-cta');
  if (sticky) document.body.classList.add('has-sticky');
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobilmenü ---------- */
  const menuBtn = document.querySelector('.menu-btn');
  const panel = document.querySelector('.nav-panel');
  if (menuBtn && panel) {
    const close = (focusBtn) => {
      menuBtn.setAttribute('aria-expanded', 'false'); panel.classList.remove('is-open');
      document.body.style.overflow = ''; if (focusBtn) menuBtn.focus();
    };
    menuBtn.addEventListener('click', () => {
      const open = menuBtn.getAttribute('aria-expanded') !== 'true';
      menuBtn.setAttribute('aria-expanded', String(open)); panel.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      header.classList.add('is-solid');
      if (open) { const first = panel.querySelector('a'); if (first) first.focus(); } else onScroll();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('is-open')) close(true); });
    panel.addEventListener('click', e => { if (e.target.closest('a')) close(false); });
    window.matchMedia('(min-width: 961px)').addEventListener('change', ev => { if (ev.matches) close(false); });
  }

  /* ---------- Einblendungen ---------- */
  const reveals = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce.matches) {
    const io = new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('is-in'));
  reduce.addEventListener('change', () => { if (reduce.matches) reveals.forEach(el => el.classList.add('is-in')); });

  /* ---------- Hero: Ebenen mit Tiefe (nur mit Zeiger und ohne reduzierte Bewegung) ---------- */
  const layers = hero ? hero.querySelectorAll('[data-depth]') : [];
  if (layers.length) {
    let raf = 0, sy = 0, px = 0;
    const apply = () => {
      raf = 0;
      if (reduce.matches) { layers.forEach(l => l.style.transform = ''); return; }
      layers.forEach(l => { const d = parseFloat(l.dataset.depth); l.style.transform = `translate3d(${px * d * 14}px, ${sy * d * .18}px, 0)`; });
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(apply); };
    window.addEventListener('scroll', () => { sy = Math.min(window.scrollY, hero.offsetHeight); req(); }, { passive: true });
    if (window.matchMedia('(pointer: fine)').matches) hero.addEventListener('pointermove', e => { px = (e.clientX / window.innerWidth) - .5; req(); });
    reduce.addEventListener('change', req);
  }

  /* ---------- Rundgang: aktives Bild je Abschnitt ---------- */
  const frames = document.querySelectorAll('[data-frame]');
  const steps = document.querySelectorAll('[data-step]');
  const prog = document.querySelector('.stage__progress');
  if (frames.length && 'IntersectionObserver' in window) {
    const activate = i => { frames.forEach(f => f.classList.toggle('is-active', f.dataset.frame === String(i))); if (prog) prog.style.setProperty('--p', i / Math.max(1, frames.length - 1)); };
    const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) activate(e.target.dataset.step); }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(s => so.observe(s));
  }

  /* ---------- Datums-Hilfen ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null; const [y, m, d] = s.split('-').map(Number); const x = new Date(y, m - 1, d); return x.getMonth() === m - 1 ? x : null; };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const nights = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const fmt = (d, opt) => d.toLocaleDateString(L === 'en' ? 'en-GB' : 'de-DE', opt || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const today = (() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); })();

  /* ---------- Buchungsleiste (Startseite, Abschluss) ---------- */
  document.querySelectorAll('form.bookbar').forEach(f => {
    const a = f.querySelector('[name=in]'), b = f.querySelector('[name=out]');
    if (!a || !b) return;
    a.min = iso(addDays(today, 1));
    const sync = () => { const d = parse(a.value); b.min = iso(d ? addDays(d, 1) : addDays(today, 2)); if (d && parse(b.value) && parse(b.value) <= d) b.value = ''; };
    a.addEventListener('change', sync); sync();
  });

  /* ---------- Galerie: Filter und Vollbild ---------- */
  const gal = document.querySelector('.gallery');
  if (gal) {
    const items = [...gal.querySelectorAll('button[data-cat]')];
    const filterBtns = document.querySelectorAll('.filters [data-filter]');
    const live = document.querySelector('[data-gallery-count]');
    const apply = cat => {
      let n = 0;
      items.forEach(it => { const show = cat === 'all' || it.dataset.cat === cat; it.hidden = !show; if (show) n++; });
      filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === cat)));
      if (live) live.textContent = (T.galleryCount || '{n}').replace('{n}', n);
    };
    filterBtns.forEach(b => b.addEventListener('click', () => apply(b.dataset.filter)));
    const dlg = document.querySelector('.lightbox');
    if (dlg && typeof dlg.showModal === 'function') {
      const stage = dlg.querySelector('.lightbox__stage'), cap = dlg.querySelector('[data-lb-caption]');
      let idx = 0, opener = null;
      const visible = () => items.filter(i => !i.hidden);
      const show = i => { const v = visible(); idx = (i + v.length) % v.length; const it = v[idx]; stage.innerHTML = it.innerHTML; cap.textContent = `${idx + 1} / ${v.length} · ${it.getAttribute('aria-label')}`; };
      items.forEach(it => it.addEventListener('click', () => { opener = it; show(visible().indexOf(it)); dlg.showModal(); }));
      dlg.querySelector('[data-lb-prev]').addEventListener('click', () => show(idx - 1));
      dlg.querySelector('[data-lb-next]').addEventListener('click', () => show(idx + 1));
      dlg.querySelector('[data-lb-close]').addEventListener('click', () => dlg.close());
      dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => { if (opener) opener.focus(); });
    }
  }

  /* ---------- Karte: Zwei-Klick-Lösung ---------- */
  document.querySelectorAll('[data-map]').forEach(m => {
    const btn = m.querySelector('[data-map-load]');
    const load = () => {
      const f = document.createElement('iframe');
      f.src = m.dataset.map; f.title = m.dataset.mapTitle || 'Karte'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer';
      m.querySelector('.map__consent').remove(); m.appendChild(f);
    };
    let ok = false; try { ok = localStorage.getItem('koshytta-map') === '1'; } catch (e) {}
    if (ok) load();
    if (btn) btn.addEventListener('click', () => { const rem = m.querySelector('[data-map-remember]'); if (rem && rem.checked) { try { localStorage.setItem('koshytta-map', '1'); } catch (e) {} } load(); });
  });

  /* ---------- Formular-Hilfen ---------- */
  const setErr = (input, msg) => {
    const box = document.getElementById(input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
  };
  const validate = form => {
    let first = null;
    form.querySelectorAll('[data-required]').forEach(el => {
      let msg = '';
      if (el.type === 'checkbox') { if (!el.checked) msg = T.errConsent; }
      else if (!el.value.trim()) msg = T.errRequired;
      else if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim())) msg = T.errEmail;
      setErr(el, msg); if (msg && !first) first = el;
    });
    if (first) first.focus();
    return !first;
  };
  const send = async (form, payload, out) => {
    const endpoint = CFG.endpoint;
    if (form.querySelector('.hp input') && form.querySelector('.hp input').value) return; // Spam-Falle
    if (!endpoint) {
      out.className = 'status status--warn result';
      out.innerHTML = `<strong>${T.previewTitle}</strong><br>${T.previewText}<pre></pre>`;
      out.querySelector('pre').textContent = payload.text;
      out.hidden = false; out.focus();
      return;
    }
    const btn = form.querySelector('[type=submit]'); btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = T.sending;
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload.data) });
      if (!res.ok) throw new Error(res.status);
      out.className = 'status status--ok result'; out.innerHTML = `<strong>${T.sentTitle}</strong><br>${T.sentText}`; form.reset();
    } catch (err) {
      out.className = 'status status--error result'; out.innerHTML = `<strong>${T.failTitle}</strong><br>${T.failText}`;
    } finally { btn.disabled = false; btn.textContent = btn.dataset.label; out.hidden = false; out.focus(); }
  };

  /* ---------- Kontaktformular ---------- */
  const cform = document.getElementById('contact-form');
  if (cform) {
    cform.noValidate = true;
    cform.addEventListener('submit', e => {
      e.preventDefault();
      if (!validate(cform)) return;
      const d = Object.fromEntries(new FormData(cform));
      delete d.website;
      d.form = 'kontakt'; d.lang = L;
      const text = `${T.lblName}: ${d.name}\n${T.lblEmail}: ${d.email}\n${d.phone ? T.lblPhone + ': ' + d.phone + '\n' : ''}\n${d.message}`;
      send(cform, { data: d, text }, document.getElementById('contact-result'));
    });
  }

  /* ---------- Buchungsanfrage mit Kalender ---------- */
  const bk = document.getElementById('booking');
  if (!bk) return;
  const months = bk.querySelector('.cal-months');
  const prevB = bk.querySelector('[data-cal-prev]'), nextB = bk.querySelector('[data-cal-next]');
  const avStatus = bk.querySelector('[data-av-status]');
  const sumIn = bk.querySelector('[data-sum-in]'), sumOut = bk.querySelector('[data-sum-out]');
  const priceBox = bk.querySelector('[data-price]');
  const guestsOut = bk.querySelector('[data-guests]');
  const gMinus = bk.querySelector('[data-g-minus]'), gPlus = bk.querySelector('[data-g-plus]');
  const form = document.getElementById('booking-form');
  const MAXG = CFG.maxGuests || 8;
  const rates = CFG.rates || null; // { nightly, cleaning, currency, minNights }
  const minNights = (rates && rates.minNights) || CFG.minNights || 1;
  const horizon = addDays(today, 7 * 52 * 2);
  let blocked = new Set();
  let avLoaded = false;
  let start = null, end = null, guests = 2;
  let view = new Date(today.getFullYear(), today.getMonth(), 1);

  const qs = new URLSearchParams(location.search);
  const qIn = parse(qs.get('in')), qOut = parse(qs.get('out')), qG = parseInt(qs.get('g'), 10);
  if (qIn && qIn > today) { start = qIn; view = new Date(qIn.getFullYear(), qIn.getMonth(), 1); }
  if (start && qOut && qOut > start) end = qOut;
  if (qG >= 1 && qG <= MAXG) guests = qG;

  const isBlocked = d => blocked.has(iso(d));
  const rangeFree = (a, b) => { for (let d = a; d < b; d = addDays(d, 1)) if (isBlocked(d)) return false; return true; };
  const wd = L === 'en' ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  const renderMonth = first => {
    const wrap = document.createElement('div'); wrap.className = 'month';
    const h = document.createElement('h3'); h.textContent = first.toLocaleDateString(L === 'en' ? 'en-GB' : 'de-DE', { month: 'long', year: 'numeric' }); wrap.appendChild(h);
    const tbl = document.createElement('table'); tbl.setAttribute('role', 'grid'); tbl.setAttribute('aria-label', h.textContent);
    tbl.innerHTML = `<thead><tr>${wd.map(w => `<th scope="col">${w}</th>`).join('')}</tr></thead>`;
    const tb = document.createElement('tbody');
    let tr = document.createElement('tr');
    const offset = (first.getDay() + 6) % 7;
    for (let i = 0; i < offset; i++) tr.appendChild(document.createElement('td'));
    const dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= dim; day++) {
      const d = new Date(first.getFullYear(), first.getMonth(), day);
      const td = document.createElement('td');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'day'; b.textContent = day; b.dataset.date = iso(d);
      const past = d <= today, blk = isBlocked(d);
      // Ein belegter Tag kann trotzdem Abreisetag sein (Abreise am Morgen)
      const canEnd = start && !end && d > start && rangeFree(start, d);
      if (past) { b.disabled = true; b.classList.add('is-past'); }
      else if (d > horizon) b.disabled = true;
      else if (blk && !canEnd) b.disabled = true;
      if (+d === +today) b.classList.add('is-today');
      if (start && +d === +start) b.classList.add('is-start');
      if (end && +d === +end) b.classList.add('is-end');
      if (start && end && d > start && d < end) b.classList.add('in-range');
      let label = fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      if (blk && !past) label += ', ' + T.booked;
      if (start && +d === +start) label += ', ' + T.arrival;
      if (end && +d === +end) label += ', ' + T.departure;
      b.setAttribute('aria-label', label);
      b.setAttribute('aria-pressed', String(!!(start && +d === +start) || !!(end && +d === +end)));
      td.appendChild(b); tr.appendChild(td);
      if ((offset + day) % 7 === 0) { tb.appendChild(tr); tr = document.createElement('tr'); }
    }
    if (tr.children.length) tb.appendChild(tr);
    tbl.appendChild(tb); wrap.appendChild(tbl);
    return wrap;
  };

  const money = v => new Intl.NumberFormat(L === 'en' ? 'en-GB' : 'de-DE', { style: 'currency', currency: (rates && rates.currency) || 'EUR', maximumFractionDigits: 0 }).format(v);

  const renderSummary = () => {
    sumIn.textContent = start ? fmt(start) : '–';
    sumOut.textContent = end ? fmt(end) : '–';
    guestsOut.textContent = guests;
    gMinus.disabled = guests <= 1; gPlus.disabled = guests >= MAXG;
    form.elements.checkin.value = start ? iso(start) : '';
    form.elements.checkout.value = end ? iso(end) : '';
    form.elements.guests.value = guests;
    const n = start && end ? nights(start, end) : 0;
    let html = '';
    if (!n) html = `<p class="muted">${T.pickDates}</p>`;
    else if (n < minNights) html = `<p class="status status--warn">${T.minNights.replace('{n}', minNights)}</p>`;
    else if (rates && rates.nightly) {
      const stay = n * rates.nightly, clean = rates.cleaning || 0;
      html = `<table class="price"><tr><td>${money(rates.nightly)} × ${n} ${n === 1 ? T.night : T.nights}</td><td>${money(stay)}</td></tr>` +
        (clean ? `<tr><td>${T.cleaning}</td><td>${money(clean)}</td></tr>` : '') +
        `<tr class="total"><td>${T.estimate}</td><td>${money(stay + clean)}</td></tr></table><p class="muted" style="font-size:.875rem">${T.priceNote}</p>`;
    } else html = `<p><strong>${n} ${n === 1 ? T.night : T.nights}</strong> · ${guests} ${guests === 1 ? T.guest : T.guestsWord}</p><p class="muted">${T.priceOnRequest}</p>`;
    priceBox.innerHTML = html;
  };

  const render = () => {
    months.innerHTML = '';
    months.appendChild(renderMonth(view));
    months.appendChild(renderMonth(new Date(view.getFullYear(), view.getMonth() + 1, 1)));
    prevB.disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
    nextB.disabled = new Date(view.getFullYear(), view.getMonth() + 1, 1) >= horizon;
    renderSummary();
  };

  months.addEventListener('click', e => {
    const b = e.target.closest('.day'); if (!b || b.disabled) return;
    const d = parse(b.dataset.date);
    if (!start || end || d <= start) { start = isBlocked(d) ? null : d; end = null; }
    else if (rangeFree(start, d)) end = d;
    else { start = isBlocked(d) ? null : d; end = null; }
    render();
    const again = months.querySelector(`[data-date="${b.dataset.date}"]`); if (again && !again.disabled) again.focus();
  });
  months.addEventListener('keydown', e => {
    const b = e.target.closest('.day'); if (!b) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!step) return;
    e.preventDefault();
    let d = addDays(parse(b.dataset.date), step);
    let target = months.querySelector(`[data-date="${iso(d)}"]`);
    if (!target) { view = new Date(view.getFullYear(), view.getMonth() + (step > 0 ? 1 : -1), 1); render(); target = months.querySelector(`[data-date="${iso(d)}"]`); }
    if (target) target.focus();
  });
  prevB.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
  nextB.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
  gMinus.addEventListener('click', () => { guests = Math.max(1, guests - 1); renderSummary(); });
  gPlus.addEventListener('click', () => { guests = Math.min(MAXG, guests + 1); renderSummary(); });

  // Belegung aus dem Kalender-Export (availability.json, erzeugt von tools/ical_to_json.py)
  const loadAvailability = async () => {
    if (!CFG.availabilityUrl) { avStatus.className = 'status status--warn'; avStatus.textContent = T.avNotConnected; return; }
    try {
      const r = await fetch(CFG.availabilityUrl, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      blocked = new Set();
      (j.blocked || []).forEach(rg => { const a = parse(rg.start), b = parse(rg.end); if (a && b) for (let d = a; d < b; d = addDays(d, 1)) blocked.add(iso(d)); });
      avLoaded = true;
      if (start && isBlocked(start)) { start = null; end = null; }
      if (start && end && !rangeFree(start, end)) end = null;
      avStatus.className = 'status';
      avStatus.textContent = T.avUpdated.replace('{t}', j.updated ? new Date(j.updated).toLocaleString(L === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'medium', timeStyle: 'short' }) : '–');
    } catch (err) { avStatus.className = 'status status--warn'; avStatus.textContent = T.avFailed; }
    render();
  };
  render();
  loadAvailability();

  form.noValidate = true;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const datesErr = document.getElementById('dates-err');
    const n = start && end ? nights(start, end) : 0;
    if (!n || n < minNights) { datesErr.textContent = !n ? T.errDates : T.minNights.replace('{n}', minNights); months.querySelector('.day:not([disabled])')?.focus(); return; }
    datesErr.textContent = '';
    if (!validate(form)) return;
    const d = Object.fromEntries(new FormData(form));
    delete d.website;
    d.form = 'buchungsanfrage'; d.lang = L; d.nights = n; d.availabilityChecked = avLoaded;
    const text = `${T.lblArrival}: ${fmt(start)}\n${T.lblDeparture}: ${fmt(end)} (${n} ${n === 1 ? T.night : T.nights})\n${T.lblGuests}: ${guests}\n${T.lblName}: ${d.name}\n${T.lblEmail}: ${d.email}\n${d.phone ? T.lblPhone + ': ' + d.phone + '\n' : ''}${d.message ? '\n' + d.message : ''}`;
    send(form, { data: d, text }, document.getElementById('booking-result'));
  });
})();
