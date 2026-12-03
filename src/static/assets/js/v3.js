/* LINUA – Bewegung für „Nacht & Papier“ (Fassung 3). Ergänzt v2.js, ohne Fremdpakete.
   Licht am Zeiger, Glanz auf Karten, Schwellen-Punkt, Tiefe im Bühnenbild, Video-Schleifen nur bei voller Bewegung. */
(() => {
  "use strict";
  const root = document.documentElement;
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const mqReduce = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(pointer: fine)").matches;
  const calm = () => mqReduce.matches || root.classList.contains("no-motion");

  /* Licht folgt dem Zeiger auf den Nacht-Bühnen */
  if (fine) {
    $$("[data-light]").forEach((sec) => {
      let raf = 0, x = 0, y = 0;
      sec.addEventListener("pointermove", (e) => {
        if (calm()) return;
        const r = sec.getBoundingClientRect();
        x = e.clientX - r.left; y = e.clientY - r.top;
        if (!raf) raf = requestAnimationFrame(() => { sec.style.setProperty("--mx", x + "px"); sec.style.setProperty("--my", y + "px"); raf = 0; });
        sec.classList.add("is-lit");
      }, { passive: true });
      sec.addEventListener("pointerleave", () => sec.classList.remove("is-lit"));
    });

    /* Glanz auf Glas- und Papierkarten */
    $$(".gcard3, .night .plan, .night .qcard, .card, .tile").forEach((el) => { el.setAttribute("data-spot", ""); const sp = Object.assign(document.createElement("span"), { className: "spot" }); sp.setAttribute("aria-hidden", "true"); el.appendChild(sp); });
    document.addEventListener("pointermove", (e) => {
      const el = e.target.closest && e.target.closest("[data-spot]");
      if (!el || calm()) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--px", e.clientX - r.left + "px");
      el.style.setProperty("--py", e.clientY - r.top + "px");
    }, { passive: true });

    /* Zeiger-Punkt leuchtet auf dunklem Grund */
    document.addEventListener("pointerover", (e) => {
      const cur = document.querySelector(".cursor");
      if (cur) cur.classList.toggle("on-night", !!(e.target.closest && e.target.closest(".night, .phero, .hd, .ft, .band, .marquee")));
    }, { passive: true });
  }

  /* Schwellen-Punkt und Tiefe im Bühnenbild */
  const cine = document.querySelector(".cine");
  const th = document.querySelector(".threshold");
  const media = cine && cine.querySelector(".cine__media");
  if (cine) {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const h = cine.offsetHeight || 1;
      const p = Math.min(1, Math.max(0, scrollY / h));
      if (th) th.style.setProperty("--t", (0.08 + 0.84 * p).toFixed(4));
      if (media && !calm()) media.style.transform = p < 1 ? `translate3d(0, ${(scrollY * 0.18).toFixed(1)}px, 0)` : "";
      else if (media) media.style.transform = "";
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    tick();
  }

  /* Video-Schleifen: erst nach dem Laden, nur bei voller Bewegung und ohne Datensparmodus */
  const vids = $$("video[data-video]");
  const conn = navigator.connection || {};
  const allowVideo = () => innerWidth >= 700 && !calm() && !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || "");
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting && allowVideo()) { if (!v.src) load(v); else v.play().catch(() => {}); }
      else if (v.src) v.pause();
    });
  }, { rootMargin: "120px 0px" }) : null;
  function load(v) {
    const w = innerWidth >= 1000 ? 1280 : 854;
    v.src = `${v.dataset.video}-${w}.mp4`;
    v.addEventListener("playing", () => v.classList.add("is-playing"), { once: true });
    v.addEventListener("error", () => { v.removeAttribute("src"); v.remove(); }, { once: true });
    v.play().catch(() => {});
  }
  const startVideos = () => vids.forEach((v) => io && io.observe(v));
  if (vids.length) {
    if (document.readyState === "complete") setTimeout(startVideos, 900);
    else addEventListener("load", () => setTimeout(startVideos, 900), { once: true });
  }
  const syncMotion = () => vids.forEach((v) => { if (!v.src) return; if (calm()) v.pause(); else v.play().catch(() => {}); });
  mqReduce.addEventListener && mqReduce.addEventListener("change", syncMotion);
  const mt = document.querySelector("[data-motion-toggle]");
  if (mt) mt.addEventListener("click", () => setTimeout(syncMotion, 0));
})();
