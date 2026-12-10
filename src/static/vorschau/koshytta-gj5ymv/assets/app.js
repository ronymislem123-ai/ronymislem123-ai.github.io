/* Koshytta – Bewegung und Interaktion (v3 „Nordlys“). Ohne Abhängigkeiten.
   Inhalte bleiben ohne JavaScript sichtbar; bei reduzierter Bewegung erscheint sofort der Endzustand. */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const CFG = window.KOSHYTTA || {};
  const L = CFG.lang === 'en' ? 'en' : 'de';
  const T = CFG.t || {};
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(pointer: fine)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = x => 1 - Math.pow(1 - x, 3);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Scroll-Schleife: eine rAF für alle scroll-gekoppelten Effekte ---------- */
  const scrollFns = [];
  let ticking = false;
  const runScroll = () => { ticking = false; scrollFns.forEach(f => f()); };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(runScroll); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  reduce.addEventListener('change', onScroll);

  /* ---------- Jahreszeit ---------- */
  const setSeason = (s, save) => {
    doc.dataset.season = s;
    $$('[data-season-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.seasonBtn === s)));
    if (save) { try { localStorage.setItem('koshytta-season', s); } catch (e) {} }
  };
  setSeason(doc.dataset.season === 'winter' ? 'winter' : 'summer', false);
  document.addEventListener('click', e => { const b = e.target.closest('[data-season-btn]'); if (b) setSeason(b.dataset.seasonBtn, true); });

  /* ---------- Kopf: fest, ausblenden, Horizont-Fortschritt ---------- */
  const header = document.querySelector('.site-header');
  const prog = header && header.querySelector('.horizon-progress');
  const panel = document.getElementById('nav-panel');
  let lastY = window.scrollY;
  scrollFns.push(() => {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    if (header) {
      header.classList.toggle('is-solid', y > 40);
      const open = panel && panel.classList.contains('is-open');
      if (!open && y > 420 && y > lastY + 6) header.classList.add('is-hidden');
      else if (y < lastY - 6 || y < 420) header.classList.remove('is-hidden');
    }
    if (prog) prog.style.setProperty('--p', max > 0 ? clamp(y / max, 0, 1).toFixed(4) : 0);
    lastY = y;
  });

  /* ---------- Untermenüs (Desktop) ---------- */
  const ddBtns = $$('.dd-btn');
  const closeDD = except => ddBtns.forEach(b => { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
  ddBtns.forEach(b => {
    const li = b.closest('.dd'); let tm;
    b.addEventListener('click', () => { const o = b.getAttribute('aria-expanded') !== 'true'; closeDD(b); b.setAttribute('aria-expanded', String(o)); });
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      li.addEventListener('mouseenter', () => { clearTimeout(tm); closeDD(b); b.setAttribute('aria-expanded', 'true'); });
      li.addEventListener('mouseleave', () => { tm = setTimeout(() => b.setAttribute('aria-expanded', 'false'), 180); });
    }
    li.addEventListener('focusout', e => { if (!li.contains(e.relatedTarget)) b.setAttribute('aria-expanded', 'false'); });
    li.addEventListener('keydown', e => { if (e.key === 'Escape' && b.getAttribute('aria-expanded') === 'true') { b.setAttribute('aria-expanded', 'false'); b.focus(); } });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeDD(); });

  /* ---------- Vergleichsregler Sommer/Winter ---------- */
  $$('[data-compare]').forEach(c => {
    const r = c.querySelector('[data-compare-range]');
    const set = () => c.style.setProperty('--pos', r.value + '%');
    r.addEventListener('input', set); set();
  });

  /* ---------- Mehr-Blatt (Handy) ---------- */
  const menuBtn = document.querySelector('.menu-btn');
  const scrim = document.querySelector('[data-scrim]');
  if (menuBtn && panel) {
    const setOpen = (open, focusBack) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('is-open', open);
      if (scrim) scrim.classList.toggle('is-on', open);
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) { header && header.classList.remove('is-hidden'); const a = panel.querySelector('a'); a && a.focus(); }
      else if (focusBack) menuBtn.focus();
    };
    menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true', false));
    scrim && scrim.addEventListener('click', () => setOpen(false, true));
    document.addEventListener('keydown', e => {
      if (!panel.classList.contains('is-open')) return;
      if (e.key === 'Escape') setOpen(false, true);
      if (e.key === 'Tab') {
        const f = [...$$('a, button', panel), menuBtn];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    panel.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false, false); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', ev => { if (ev.matches) setOpen(false, false); });
  }

  /* ---------- Text: Wörter teilen ---------- */
  $$('[data-split]').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });
  $$('[data-fill]').forEach(el => {
    const words = [];
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement('span'); s.className = 'fw'; s.textContent = part; words.push(s); frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    scrollFns.push(() => {
      const r = el.getBoundingClientRect();
      const p = reduce.matches ? 1 : clamp((innerHeight * .85 - r.top) / (innerHeight * .55 + r.height * .5), 0, 1);
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    });
  });

  /* ---------- Einblendungen ---------- */
  const reveals = $$('[data-reveal], [data-split]');
  const showAll = () => reveals.forEach(el => el.classList.add('is-in'));
  if ('IntersectionObserver' in window && !reduce.matches) {
    const io = new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else showAll();
  reduce.addEventListener('change', () => { if (reduce.matches) showAll(); });

  /* ---------- Zähler (nur echte Zahlen aus den Inseratsdaten) ---------- */
  const counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduce.matches) {
    const co = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; co.unobserve(e.target);
      const el = e.target, to = parseInt(el.dataset.count, 10), t0 = performance.now(), dur = 1100;
      const step = now => { const k = clamp((now - t0) / dur, 0, 1); el.textContent = Math.round(ease(k) * to); if (k < 1) requestAnimationFrame(step); };
      el.textContent = '0'; requestAnimationFrame(step);
    }), { threshold: .6 });
    counters.forEach(c => co.observe(c));
  }

  /* ---------- Magnetische Knöpfe und Lichtpunkt ---------- */
  if (fine.matches) {
    document.addEventListener('pointermove', e => {
      const b = e.target.closest('.btn'); if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`);
      if (b.hasAttribute('data-magnetic') && !reduce.matches) b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .28}px)`;
    });
    document.addEventListener('pointerout', e => { const b = e.target.closest('[data-magnetic]'); if (b && !b.contains(e.relatedTarget)) b.style.transform = ''; });
  }

  /* ---------- Hero: Zoom beim Scrollen ---------- */
  const heroMedia = document.querySelector('[data-hero-media]');
  if (heroMedia) {
    const hero = heroMedia.parentElement;
    scrollFns.push(() => {
      if (reduce.matches) { heroMedia.querySelectorAll('.ph').forEach(p => { p.style.setProperty('--hs', 1); p.style.setProperty('--hy', '0px'); }); return; }
      const h = hero.offsetHeight, y = clamp(window.scrollY, 0, h), k = y / h;
      heroMedia.querySelectorAll('.ph').forEach(p => { p.style.setProperty('--hs', (1.12 - k * .1).toFixed(4)); p.style.setProperty('--hy', `${(y * .28).toFixed(1)}px`); });
    });
  }

  /* ---------- Parallaxe in Bildbändern ---------- */
  $$('[data-parallax]').forEach(band => {
    scrollFns.push(() => {
      const r = band.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const k = reduce.matches ? 0 : ((r.top + r.height / 2) - innerHeight / 2) / innerHeight;
      band.querySelectorAll('.ph').forEach(p => p.style.setProperty('--py', `${(k * -90).toFixed(1)}px`));
    });
  });

  /* ---------- Raum für Raum: horizontale Reise ---------- */
  $$('[data-pan]').forEach(pan => {
    const track = pan.querySelector('[data-pan-track]'), bar = pan.querySelector('.pan__bar');
    const wide = window.matchMedia('(min-width: 900px)');
    const setup = () => {
      const pin = wide.matches && !reduce.matches;
      pan.classList.toggle('is-pinned', pin);
      if (pin) { const dist = Math.max(0, track.scrollWidth - innerWidth); pan.style.setProperty('--pan-h', `${dist + innerHeight * 1.1}px`); pan.dataset.dist = dist; }
      else { pan.style.removeProperty('--pan-h'); track.style.removeProperty('--pan-x'); }
      onScroll();
    };
    scrollFns.push(() => {
      if (!pan.classList.contains('is-pinned')) { const m = track.scrollWidth - track.clientWidth; bar.style.setProperty('--pp', m > 0 ? (.05 + .95 * track.scrollLeft / m).toFixed(3) : 1); return; }
      const r = pan.getBoundingClientRect(), total = pan.offsetHeight - innerHeight;
      const k = clamp(-r.top / Math.max(1, total), 0, 1);
      track.style.setProperty('--pan-x', `${(-k * (+pan.dataset.dist || 0)).toFixed(1)}px`);
      bar.style.setProperty('--pp', (.05 + .95 * k).toFixed(3));
    });
    track.addEventListener('scroll', onScroll, { passive: true });
    const by = dir => { const c = track.querySelector('.room-card'); track.scrollBy({ left: dir * (c ? c.offsetWidth + 20 : 300), behavior: reduce.matches ? 'auto' : 'smooth' }); };
    pan.querySelector('[data-pan-prev]')?.addEventListener('click', () => by(-1));
    pan.querySelector('[data-pan-next]')?.addEventListener('click', () => by(1));
    wide.addEventListener('change', setup); reduce.addEventListener('change', setup); window.addEventListener('resize', setup);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(setup);
    window.addEventListener('load', setup);
    setup();
  });

  /* ---------- Signature: Vom Abend in die Nacht ---------- */
  $$('[data-night]').forEach(sec => {
    const frames = $$('[data-frame]', sec), lines = $$('[data-line]', sec), dots = $$('.night__dots li', sec);
    const n = frames.length;
    let active = -1;
    scrollFns.push(() => {
      if (reduce.matches) return;
      const r = sec.getBoundingClientRect(), total = sec.offsetHeight - innerHeight;
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = clamp(-r.top / Math.max(1, total), 0, 1);
      const pos = p * (n - 1) * 1.08; // kurzes Plateau am Ende
      frames.forEach((f, i) => {
        const k = i === 0 ? 1 : ease(clamp(pos - (i - 1), 0, 1));
        if (i > 0) f.style.setProperty('--c', `${(k * 150).toFixed(2)}%`);
        f.style.setProperty('--z', clamp(pos - i + 1, 0, 1).toFixed(3));
      });
      sec.style.setProperty('--aur', clamp(pos - (n - 2), 0, 1).toFixed(3));
      const idx = clamp(Math.floor(pos + .79), 0, n - 1);
      if (idx !== active) {
        active = idx;
        lines.forEach((l, i) => l.classList.toggle('is-on', i === idx));
        dots.forEach((d, i) => d.classList.toggle('is-on', i === idx));
      }
    });
  });

  /* ---------- Hotspots ---------- */
  const closePops = (except) => $$('.hs[aria-expanded="true"]').forEach(h => { if (h !== except) { h.setAttribute('aria-expanded', 'false'); document.getElementById(h.getAttribute('aria-controls'))?.classList.remove('is-open'); } });
  document.addEventListener('click', e => {
    const h = e.target.closest('.hs');
    if (h) {
      const open = h.getAttribute('aria-expanded') !== 'true';
      closePops(h);
      h.setAttribute('aria-expanded', String(open));
      document.getElementById(h.getAttribute('aria-controls'))?.classList.toggle('is-open', open);
      return;
    }
    if (!e.target.closest('.hs-pop')) closePops();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const o = document.querySelector('.hs[aria-expanded="true"]'); if (o) { closePops(); o.focus(); } } });

  /* ---------- Rundgang ---------- */
  const tour = document.querySelector('[data-tour]');
  if (tour) {
    const scenes = $$('[data-scene]', tour), infos = $$('[data-info]', tour), tabs = $$('[data-go]', tour);
    const ids = scenes.map(s => s.dataset.scene);
    const iOut = tour.querySelector('[data-tour-i]'), bar = tour.querySelector('.tour__progress'), live = tour.querySelector('[data-tour-live]');
    let cur = 0;
    const go = (i, focusTab, fromHash) => {
      i = (i + ids.length) % ids.length; cur = i; closePops();
      scenes.forEach((s, k) => s.classList.toggle('is-active', k === i));
      infos.forEach((s, k) => s.classList.toggle('is-active', k === i));
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      iOut.textContent = String(i + 1).padStart(2, '0');
      bar.style.setProperty('--tp', ((i + 1) / ids.length).toFixed(3));
      live.textContent = (T.tourOf || '{i}/{n} {name}').replace('{i}', i + 1).replace('{n}', ids.length).replace('{name}', tabs[i].textContent.trim());
      tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focusTab) tabs[i].focus();
      if (!fromHash) history.replaceState(null, '', '#' + ids[i]);
    };
    tabs.forEach((t, k) => t.addEventListener('click', () => go(k)));
    tour.querySelector('[data-tour-prev]').addEventListener('click', () => go(cur - 1));
    tour.querySelector('[data-tour-next]').addEventListener('click', () => go(cur + 1));
    tour.querySelector('.tour__list').addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); go(cur + d, true); }
      if (e.key === 'Home') { e.preventDefault(); go(0, true); }
      if (e.key === 'End') { e.preventDefault(); go(ids.length - 1, true); }
    });
    document.addEventListener('keydown', e => {
      if (e.target.closest('input, textarea, select, [role=tablist]') || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1);
    });
    const stage = tour.querySelector('[data-stage]');
    let sx = null, sy = 0;
    stage.addEventListener('pointerdown', e => { if (e.target.closest('.hs, .hs-pop')) return; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1)); });
    const fromHash = () => { const i = ids.indexOf(location.hash.slice(1)); if (i >= 0) go(i, false, true); };
    window.addEventListener('hashchange', fromHash);
    if (location.hash) fromHash(); else go(0, false, true);
  }

  /* ---------- Filter (Ausstattung, Aktivitäten) ---------- */
  $$('[data-filter-group]').forEach(g => {
    const key = g.dataset.filterGroup, list = document.querySelector(`[data-filter-list="${key}"]`), live = document.querySelector(`[data-filter-count="${key}"]`);
    if (!list) return;
    g.addEventListener('click', e => {
      const b = e.target.closest('[data-filter]'); if (!b) return;
      const f = b.dataset.filter; let n = 0;
      $$('[data-filter]', g).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      [...list.children].forEach(it => { const show = f === 'all' || it.dataset.cat === f || it.dataset.cat === 'all'; it.hidden = !show; if (show) { n++; it.classList.add('is-in'); } });
      if (live) live.textContent = (T.actCount || '{n}').replace('{n}', n);
    });
  });

  /* ---------- FAQ: Suche und weiches Aufklappen ---------- */
  $$('details.faq-item').forEach(d => {
    const sum = d.querySelector('summary'), ans = d.querySelector('.ans');
    sum.addEventListener('click', e => {
      if (reduce.matches || !ans.animate) return;
      e.preventDefault();
      if (d.open) {
        const a = ans.animate([{ height: ans.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
        a.onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        ans.animate([{ height: '0px', opacity: 0 }, { height: ans.offsetHeight + 'px', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    });
  });
  const fq = document.querySelector('[data-faq-search]');
  if (fq) {
    const items = $$('[data-q]'), groups = $$('[data-faq-group]'), empty = document.querySelector('[data-faq-empty]'), live = document.querySelector('[data-faq-count]');
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    let to = 0;
    fq.addEventListener('input', () => {
      clearTimeout(to);
      to = setTimeout(() => {
        const q = norm(fq.value.trim()); let n = 0;
        items.forEach(it => { const show = !q || norm(it.textContent).includes(q); it.hidden = !show; if (show) n++; if (q && show) it.open = true; if (!q) it.open = false; });
        groups.forEach(g => { g.hidden = !g.querySelector('[data-q]:not([hidden])'); });
        empty.hidden = n > 0;
        live.textContent = q ? (n ? T.faqCount.replace('{n}', n) : T.faqNone) : '';
      }, 120);
    });
  }

  onScroll();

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
      gal.classList.remove('is-filtering'); void gal.offsetWidth; gal.classList.add('is-filtering');
      items.forEach(it => { const show = cat === 'all' || it.dataset.cat === cat; it.hidden = !show; if (show) it.style.setProperty('--k', n++); });
      filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === cat)));
      if (live) live.textContent = (T.galleryCount || '{n}').replace('{n}', n);
    };
    filterBtns.forEach(b => b.addEventListener('click', () => apply(b.dataset.filter)));
    const dlg = document.querySelector('.lightbox');
    if (dlg && typeof dlg.showModal === 'function') {
      const stage = dlg.querySelector('.lightbox__stage'), cap = dlg.querySelector('[data-lb-caption]');
      let idx = 0, opener = null;
      const visible = () => items.filter(i => !i.hidden);
      const show = i => {
        const v = visible(); idx = (i + v.length) % v.length; const it = v[idx];
        stage.innerHTML = it.innerHTML;
        const img = stage.querySelector('img'); if (img) { img.loading = 'eager'; img.sizes = '100vw'; img.closest('picture')?.querySelector('source')?.setAttribute('sizes', '100vw'); }
        cap.textContent = `${idx + 1} / ${v.length} · ${it.getAttribute('aria-label')}`;
      };
      items.forEach(it => it.addEventListener('click', () => { opener = it; show(visible().indexOf(it)); dlg.showModal(); }));
      dlg.querySelector('[data-lb-prev]').addEventListener('click', () => show(idx - 1));
      dlg.querySelector('[data-lb-next]').addEventListener('click', () => show(idx + 1));
      dlg.querySelector('[data-lb-close]').addEventListener('click', () => dlg.close());
      dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => { if (opener) opener.focus(); });
      let sx = null;
      stage.addEventListener('pointerdown', e => { sx = e.clientX; });
      stage.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });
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

