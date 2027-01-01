(function () {
  "use strict";
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Language: ?lang= wins, then the browser, then English ---------- */
  const english = {};
  $$("[data-i18n]").forEach(e => english[e.dataset.i18n] = e.innerHTML);
  $$("[data-i18n-aria]").forEach(e => english[e.dataset.i18nAria] = e.getAttribute("aria-label"));
  const supported = v => { const b = (v || "").toLowerCase().split("-")[0]; return b === "pt" ? "pt-BR" : languages[b] ? b : null; };
  let lang = supported(new URLSearchParams(location.search).get("lang")) || supported(store.get("seleta-lang")) || (navigator.languages || []).map(supported).find(Boolean) || "en";
  // Kept so the choice follows the visitor to the other pages.
  if (supported(new URLSearchParams(location.search).get("lang"))) store.set("seleta-lang", lang);
  const t = (k, n) => String(translations[lang][k] ?? english[k] ?? translations.en[k] ?? "").replace("{n}", n);
  $$(".language-picker").forEach(p => {
    for (const code in languages) p.add(new Option(languages[code], code));
    p.addEventListener("change", () => { lang = p.value; store.set("seleta-lang", lang); if (location.search) history.replaceState(null, "", location.pathname + location.hash); speak(); });
  });
  function speak() {
    root.lang = lang;
    $$("[data-i18n]").forEach(e => e.innerHTML = t(e.dataset.i18n));
    $$("[data-i18n-aria]").forEach(e => e.setAttribute("aria-label", t(e.dataset.i18nAria)));
    $$(".language-picker").forEach(p => p.value = lang);
    const title = document.body.dataset.title;
    document.title = !title ? "Seleta · " + $("h1").innerHTML.replace(/<br>/g, " ") : t(title).includes("Seleta") ? t(title) : t(title) + " · Seleta";
    home.drawChoice(); nameTheme(); requestAnimationFrame(movePills);
  }

  /* ---------- Theme ---------- */
  const isDark = () => root.dataset.theme === "dark";
  function nameTheme() { $$(".theme").forEach(b => b.setAttribute("aria-label", t(isDark() ? "themeLight" : "themeDark"))); }
  $$(".theme").forEach(b => b.addEventListener("click", () => {
    const flip = () => { root.dataset.theme = isDark() ? "light" : "dark"; store.set("seleta-theme", root.dataset.theme); nameTheme(); home.showScreen(); };
    document.startViewTransition && !calm.matches ? document.startViewTransition(flip) : flip();
  }));

  /* ---------- Home page only ---------- */
  const isHome = document.body.dataset.page === "home";
  function setupHome() {
    /* ---------- The moment: the same rules as in the app ---------- */
    const count = 5, kept = new Set();
    let shown = 2;
    const thumbs = $(".thumbs"), layers = $$("#hero-bleed .bleed__main img");
    for (let n = 1; n <= count; n++) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "thumb";
      b.innerHTML = `<img src="img/shore-${n}-s.jpg" alt="" width="300" height="421"><i aria-hidden="true"><svg><use href="#i-check"/></svg></i>`;
      b.addEventListener("click", () => show(n));
      thumbs.append(b);
    }
    let top = 0;
    async function show(n) {
      shown = n; drawChoice();
      const next = layers[1 - top], src = `/img/shore-${n}.jpg`;
      next.src = src;
      try { await next.decode(); } catch (e) {}
      if (shown !== n) return;
      layers[top].classList.remove("is-on"); next.classList.add("is-on"); top = 1 - top;
    }
    function drawChoice() {
      [...thumbs.children].forEach((b, i) => {
        const n = i + 1, isIn = kept.has(n), isOut = kept.size > 0 && !isIn;
        b.classList.toggle("is-in", isIn); b.classList.toggle("is-out", isOut);
        b.setAttribute("aria-current", String(n === shown));
        b.querySelector("use").setAttribute("href", isOut ? "#i-minus" : "#i-check");
        b.setAttribute("aria-label", t("photo", n) + (isIn ? ", " + t("keeping") : isOut ? ", " + t("notKeeping") : ""));
      });
      $("#strip-status").textContent = !kept.size ? t("ask") : kept.size === 1 ? t("kept1") : kept.size === count ? t("keptAll") : t("keptN", kept.size);
      $("#keep").textContent = t(kept.has(shown) ? "letGo" : "keepThis");
      $("#undo").hidden = !kept.size;
    }
    $("#keep").addEventListener("click", () => { kept.has(shown) ? kept.delete(shown) : kept.add(shown); drawChoice(); });
    $("#undo").addEventListener("click", () => { kept.clear(); drawChoice(); $("#keep").focus(); });

    /* ---------- App screens, captured in light and dark ---------- */
    const tabs = $$('[role="tab"]'), devices = $(".devices");
    let shot = "home";
    function showScreen(name = shot) {
      shot = name;
      $("#shot-phone").src = `/img/phone-${name}-${isDark() ? "dark" : "light"}.jpg`;
      $("#shot-ipad").src = `/img/ipad-${name}-${isDark() ? "dark" : "light"}.jpg`;
    }
    function selectTab(tab) {
      tabs.forEach(o => { o.setAttribute("aria-selected", String(o === tab)); o.tabIndex = o === tab ? 0 : -1; });
      devices.setAttribute("aria-labelledby", tab.id); devices.classList.add("is-changing");
      setTimeout(() => { showScreen(tab.dataset.shot); devices.classList.remove("is-changing"); }, 180);
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => selectTab(tab));
      tab.addEventListener("keydown", e => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; selectTab(n); n.focus(); }
      });
    });

    /* ---------- The loupe: one spot, both photos ---------- */
    const loupes = $(".loupes"), figures = $$(".loupes figure"), zoom = 2.6;
    const spot = { x: .66, y: .43 };
    function drawLoupe() {
      figures.forEach(f => {
        const img = f.querySelector("img"), lens = f.querySelector(".lens"), w = f.clientWidth, h = f.clientHeight, d = lens.offsetWidth;
        if (!h || !img.naturalWidth) return;
        // The photo as drawn, cropped or not.
        const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
        const x = spot.x * w, y = spot.y * h, ix = x + (iw - w) / 2, iy = y + (ih - h) / 2;
        lens.style.setProperty("--lx", x + "px"); lens.style.setProperty("--ly", y + "px");
        lens.style.backgroundImage = `url(${img.getAttribute("src")})`;
        lens.style.backgroundSize = `${iw * zoom}px ${ih * zoom}px`;
        lens.style.backgroundPosition = `${d / 2 - ix * zoom}px ${d / 2 - iy * zoom}px`;
      });
    }
    const clamp = v => Math.min(.96, Math.max(.04, v));
    loupes.addEventListener("pointermove", e => {
      const f = e.target.closest("figure"); if (!f) return;
      const r = f.getBoundingClientRect(); spot.x = clamp((e.clientX - r.left) / r.width); spot.y = clamp((e.clientY - r.top) / r.height); drawLoupe();
    });
    loupes.addEventListener("keydown", e => {
      const d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, -.03], ArrowDown: [0, .03] }[e.key];
      if (d) { e.preventDefault(); spot.x = clamp(spot.x + d[0]); spot.y = clamp(spot.y + d[1]); drawLoupe(); }
    });
    $$(".loupes img").forEach(i => i.addEventListener("load", drawLoupe));

    return { drawChoice, showScreen, drawLoupe };
  }
  const home = isHome ? setupHome() : { drawChoice() {}, showScreen() {}, drawLoupe() {} };

  /* ---------- Menu: the glass capsule follows the section in view ---------- */
  const menus = [$(".bar .menu"), $(".tabbar")];
  function movePills() {
    menus.forEach(m => { const a = m.querySelector("[aria-current]"), first = m.querySelector("a"); const p = m.querySelector(".menu__pill"); p.style.opacity = a ? 1 : 0; if (a && a.offsetParent) { p.style.setProperty("--w", a.offsetWidth + "px"); p.style.setProperty("--x", a.offsetLeft - first.offsetLeft + "px"); } });
  }
  const sections = $$("#main section[id]");
  function spy() {
    if (!isHome) { movePills(); return; }
    const line = innerHeight * .42;
    const here = sections.filter(s => s.getBoundingClientRect().top <= line).pop() || sections[0];
    menus.forEach(m => {
      const links = [...m.querySelectorAll("a")];
      const at = sections.indexOf(here), best = links.filter(a => sections.some(s => "#" + s.id === a.hash) && sections.findIndex(s => "#" + s.id === a.hash) <= at).pop();
      links.forEach(a => a === best ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    });
    const dark = y => { const s = sections.find(s => { const b = s.getBoundingClientRect(); return b.top <= y && b.bottom > y; }); return !!s && (s.id === "compare" || s.id === "safety"); };
    $(".bar").classList.toggle("over-dark", dark(48));
    $(".topbar").classList.toggle("over-dark", dark(36)); $(".tabbar").classList.toggle("over-dark", dark(innerHeight - 44));
    movePills();
  }

  /* ---------- Light: one angle moves every metal and glass edge ---------- */
  let px = .5, queued = false;
  function light() { queued = false; root.style.setProperty("--sheen", (165 + px * 70 + (scrollY / innerHeight) * 24 % 90).toFixed(1)); spy(); }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(light); } };
  addEventListener("scroll", queue, { passive: true });
  if (!calm.matches) addEventListener("pointermove", e => { if (e.pointerType === "mouse") { px = e.clientX / innerWidth; queue(); } }, { passive: true });

  /* ---------- Refraction: glass bends what is under its rim. Chromium only; others keep the blur ---------- */
  const bends = !!(navigator.userAgentData || /Chrome\//.test(navigator.userAgent)) && !matchMedia("(prefers-reduced-transparency: reduce)").matches;
  function bendMap(w, h, r, rim) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), px = g.createImageData(w, h), d = px.data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const qx = Math.abs(x + .5 - w / 2) - (w / 2 - r), qy = Math.abs(y + .5 - h / 2) - (h / 2 - r);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy), depth = r - len - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0;
      if (len > 0) { nx = ox / len; ny = oy / len; } else if (qx > qy) nx = 1; else ny = 1;
      const k = depth < rim ? Math.pow(1 - Math.max(depth, 0) / rim, 2.2) : 0;
      d[i] = 128 - (x < w / 2 ? -1 : 1) * nx * k * 127; d[i + 1] = 128 - (y < h / 2 ? -1 : 1) * ny * k * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(px, 0, 0); return c.toDataURL();
  }
  function refract() {
    if (!bends) return;
    [[".bar", 22], [".strip", 26], [".tabbar", 22]].forEach(([s, rim], i) => {
      const e = $(s); if (!e) return; const w = e.offsetWidth, h = e.offsetHeight; if (!w || !h) return;
      const key = w + "x" + h; if (e.dataset.bend === key) return; e.dataset.bend = key;
      const r = Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 30, w / 2, h / 2), id = "bend-" + i;
      let f = document.getElementById(id);
      if (!f) { f = document.createElementNS("http://www.w3.org/2000/svg", "filter"); f.id = id; $("#glass-defs").append(f); }
      for (const [k, v] of Object.entries({ x: 0, y: 0, width: w, height: h, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" })) f.setAttribute(k, v);
      f.innerHTML = `<feImage href="${bendMap(w, h, r, rim)}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${rim * 3}" xChannelSelector="R" yChannelSelector="G"/>`;
      e.style.backdropFilter = `blur(5px) url(#${id}) saturate(1.7)`;
    });
  }

  let wait;
  addEventListener("resize", () => { movePills(); home.drawLoupe(); clearTimeout(wait); wait = setTimeout(refract, 200); });
  speak(); home.showScreen(); light(); home.drawLoupe(); refract();
})();
