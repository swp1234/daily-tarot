// Daily tarot. The drawn cards are kept in this browser only: they are not in the address or in any event.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const ART = window.TAROT_ART, NUMBERS = window.TAROT_NUMBERS, MOODS = window.TAROT_MOODS;
  const STORAGE_KEY = "daily_tarot_v3";
  const t = key => i18n.t(key);
  const touch = () => matchMedia("(pointer: coarse)").matches;

  const sent = new Set();
  function track(name, detail = {}) {
    if (sent.has(name) || typeof gtag !== "function") return;
    sent.add(name);
    gtag("event", name, { event_category: "daily_tarot", app_name: "daily-tarot", ...detail });
  }

  // State: today's three cards, how many are face up, and every card seen so far.
  const today = () => new Date().toLocaleDateString("sv");
  const validCard = card => card && Number.isInteger(card.c) && card.c >= 0 && card.c < ART.length;
  let met = new Set();
  let cards = [];
  let open = [false, false, false];
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      met = new Set((saved.met || []).filter(c => validCard({ c })));
      if (saved.day === today() && saved.cards?.length === 3 && saved.cards.every(validCard)) {
        cards = saved.cards;
        open = [true, true, true];
      }
    } catch (_) { /* storage is off or damaged: start with a new deck */ }
  }
  function store() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: today(), cards, met: [...met] })); } catch (_) { /* storage is off */ }
  }
  function randomInt(max) {
    const limit = 0x100000000 - (0x100000000 % max);
    const box = new Uint32Array(1);
    do crypto.getRandomValues(box); while (box[0] >= limit);
    return box[0] % max;
  }
  function deal() {
    const deck = ART.map((_, i) => i);
    cards = Array.from({ length: 3 }, () => ({ c: deck.splice(randomInt(deck.length), 1)[0], r: randomInt(3) === 0 }));
    open = [false, false, false];
  }

  const picture = (index, reversed) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#12291F" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"${reversed ? ' class="rev"' : ""} aria-hidden="true">${ART[index]}</svg>`;
  const BACK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" aria-hidden="true"><rect x="7" y="7" width="86" height="136" fill="none" stroke="#D9A941" stroke-width="2.5"/><g fill="#D9A941"><path d="M50 40l7 24 22-12-12 23 24 0-24 7 12 22-22-12-7 24-7-24-22 12 12-22-24-7 24 0-12-23 22 12z"/></g><circle cx="50" cy="78" r="9" fill="#8F3B26"/><g fill="#D9A941"><circle cx="19" cy="19" r="4"/><circle cx="81" cy="19" r="4"/><circle cx="19" cy="131" r="4"/><circle cx="81" cy="131" r="4"/></g></svg>';
  function face(card, small) {
    const box = document.createElement("span");
    box.className = `dt-face${small ? " small" : ""}`;
    box.innerHTML = `<i>${NUMBERS[card.c]}</i>${picture(card.c, card.r)}<b></b>`;
    box.querySelector("b").textContent = t("cards")[card.c].n;
    return box;
  }
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    return node;
  };
  const side = card => t(card.r ? "reversed" : "upright");

  function renderSpread() {
    cards.forEach((card, i) => {
      const button = $(`card-back-${i}`);
      button.classList.toggle("open", open[i]);
      button.disabled = open[i];
      if (open[i]) button.replaceChildren(face(card));
      else button.innerHTML = BACK;
      button.setAttribute("aria-label", open[i] ? `${t("spots")[i]}: ${t("cards")[card.c].n}, ${side(card)}` : `${t("app.lead")} ${i + 1} / 3`);
    });
    const done = open.every(Boolean);
    $("lead").textContent = t(done ? "app.result" : "app.lead");
  }
  function reading(i) {
    const card = cards[i];
    const text = t("cards")[card.c];
    const box = document.createElement("article");
    box.className = "dt-reading";
    const body = document.createElement("div");
    body.append(element("p", "dt-spot", `${t("spots")[i]} · ${side(card)}`), element("h2", "", text.k), element("p", "", card.r ? text.d : text.u), element("p", "dt-place", t("places")[i][MOODS[card.c]][card.r ? 1 : 0]));
    box.append(face(card, true), body);
    return box;
  }
  function renderReadings() {
    $("readings").replaceChildren(...[0, 1, 2].filter(i => open[i]).map(reading));
  }
  // The day's theme comes from the kind of card that appears at least twice.
  function theme() {
    const moods = cards.map(card => MOODS[card.c]);
    const main = moods.find((mood, i) => moods.indexOf(mood) !== i);
    return t("themes")[main === undefined ? 4 : main];
  }
  function renderResult() {
    const done = open.every(Boolean);
    $("reading-result").hidden = !done;
    $("books").hidden = !done;
    if (!done) return;
    $("themeTitle").textContent = theme().t;
    $("themeText").textContent = theme().x;
    // The question belongs to the middle card, the one for the present.
    $("ask").textContent = t("ask");
    $("askText").textContent = t("cards")[cards[1].c].q;
    $("met").textContent = t("app.met").replace("{n}", met.size);
  }
  function render() {
    renderSpread();
    renderReadings();
    renderResult();
    renderGallery();
  }
  function flip(i) {
    if (open[i]) return;
    track("tarot_start");
    track("test_start");
    open[i] = true;
    met.add(cards[i].c);
    renderSpread();
    $("readings").append(reading(i));
    if (!open.every(Boolean)) return;
    store();
    renderReadings();
    renderResult();
    renderGallery();
    track("daily_tarot_result_view");
    track("result_view");
    track("test_complete");
  }

  // All 22 cards
  function renderGallery() {
    $("gallery").replaceChildren(...ART.map((_, c) => {
      const button = document.createElement("button");
      button.type = "button";
      button.classList.toggle("met", met.has(c));
      button.append(face({ c }, true));
      button.addEventListener("click", () => showCard(c));
      return button;
    }));
  }
  function showCard(c) {
    const text = t("cards")[c];
    $("cardFace").replaceChildren(face({ c }));
    $("cardName").textContent = text.n;
    $("cardKey").textContent = text.k;
    $("cardUp").textContent = text.u;
    $("cardDown").textContent = text.d;
    $("cardDialog").showModal();
    track("tarot_card_open");
  }

  // Share and picture
  const names = () => cards.map(card => t("cards")[card.c].n).join(/^(zh|ja)$/.test(i18n.currentLang) ? "、" : ", ");
  async function share() {
    const url = new URL("https://dopabrain.com/daily-tarot/");
    url.searchParams.set("lang", i18n.currentLang);
    const data = { title: t("app.title"), text: t("share.text").replace("{c}", names()), url: url.href };
    const copy = async () => { await navigator.clipboard.writeText(`${data.text} ${data.url}`); return t("share.copied"); };
    const native = async () => { await navigator.share(data); return ""; };
    for (const way of touch() ? [native, copy] : [copy, native]) {
      try {
        $("feedback").textContent = await way();
        track("share");
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    $("feedback").textContent = t("share.error");
  }
  function wrap(x, text, width) {
    const parts = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text) ? [...text] : text.split(/(?<= )/);
    const lines = [""];
    parts.forEach(part => {
      const line = lines[lines.length - 1] + part;
      if (x.measureText(line.trimEnd()).width > width && lines[lines.length - 1] && !/^[、。，！？!?.]$/.test(part)) lines.push(part);
      else lines[lines.length - 1] = line;
    });
    return lines.map(line => line.trim());
  }
  async function savePicture() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const x = canvas.getContext("2d");
    const serif = getComputedStyle($("title")).fontFamily;
    const fit = (text, size, y, left = 540, width = 940) => {
      do { x.font = `800 ${size}px ${serif}`; size -= 2; } while (x.measureText(text).width > width && size > 20);
      x.fillText(text, left, y, width);
    };
    x.fillStyle = "#2C1420";
    x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = "#D9A941";
    x.lineWidth = 4;
    x.strokeRect(34, 34, 1012, 1282);
    x.strokeRect(46, 46, 988, 1258);
    x.textAlign = "center";
    x.fillStyle = "#D9A941";
    fit(t("app.result"), 46, 130);
    x.fillStyle = "#F7EFDC";
    fit(theme().t, 72, 220);
    for (let i = 0; i < 3; i += 1) {
      const card = cards[i], text = t("cards")[card.c], middle = 220 + i * 320, left = middle - 145;
      x.fillStyle = "#F2E8D0";
      x.fillRect(left, 280, 290, 430);
      x.strokeStyle = "#D9A941";
      x.lineWidth = 5;
      x.strokeRect(left + 12, 292, 266, 406);
      const image = new Image();
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(picture(card.c).replace("<svg ", '<svg width="210" height="210" '))}`;
      await image.decode();
      x.save();
      x.translate(middle, 490);
      if (card.r) x.rotate(Math.PI);
      x.drawImage(image, -105, -105, 210, 210);
      x.restore();
      x.fillStyle = "#12291F";
      fit(NUMBERS[card.c], 34, 344, middle, 240);
      fit(text.n, 36, 670, middle, 244);
      x.fillStyle = "#D9A941";
      x.font = "700 28px system-ui, sans-serif";
      x.fillText(t("spots")[i], middle, 766, 290);
      x.fillStyle = "#F7EFDC";
      x.font = "700 32px system-ui, sans-serif";
      wrap(x, text.k, 280).slice(0, 3).forEach((line, row) => x.fillText(line, middle, 816 + row * 42, 290));
    }
    x.font = "400 40px system-ui, sans-serif";
    wrap(x, theme().x, 880).slice(0, 5).forEach((line, row) => x.fillText(line, 540, 1010 + row * 58, 900));
    x.fillStyle = "#D9A941";
    x.font = "700 30px system-ui, sans-serif";
    x.fillText("dopabrain.com/daily-tarot", 540, 1270);
    const url = canvas.toDataURL("image/png");
    track("save_image");
    if (!touch()) {
      const link = document.createElement("a");
      link.href = url;
      link.download = "daily-tarot.png";
      link.click();
      return;
    }
    $("picture").src = url;
    $("picture").alt = names();
    $("pictureDialog").showModal();
  }

  // Links
  const SHOPS = { de: "www.amazon.de", fr: "www.amazon.fr", es: "www.amazon.es", ja: "www.amazon.co.jp" };
  const BOOKS = { seventyEightDegrees: "1578636655", tarotForYourSelf: "1578636795" };
  function syncLanguage() {
    document.querySelectorAll('a[href^="/"]').forEach(link => {
      const url = new URL(link.getAttribute("href"), location.origin);
      url.searchParams.set("lang", i18n.currentLang);
      link.setAttribute("href", url.pathname + url.search);
    });
    document.querySelectorAll(".curated-item").forEach(link => {
      link.href = `https://${SHOPS[i18n.currentLang] || "www.amazon.com"}/dp/${BOOKS[link.dataset.curatedKey]}?tag=dopabrain-20`;
    });
    $("feedback").textContent = "";
    render();
  }

  // Theme and language
  const root = document.documentElement;
  const themeIcon = () => { $("themeToggle").textContent = root.dataset.theme === "light" ? "🌙" : "☀️"; };
  themeIcon();
  $("themeToggle").addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (_) { /* storage is off */ }
    themeIcon();
  });
  const menu = $("langMenu");
  const openMenu = show => { menu.hidden = !show; $("langBtn").setAttribute("aria-expanded", String(show)); };
  $("langBtn").addEventListener("click", () => openMenu(menu.hidden));
  document.addEventListener("click", event => { if (!event.target.closest(".dt-lang")) openMenu(false); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !menu.hidden) { openMenu(false); $("langBtn").focus(); } });
  menu.querySelectorAll("button").forEach(button => button.addEventListener("click", async () => {
    await i18n.setLanguage(button.dataset.lang);
    openMenu(false);
    $("langBtn").focus();
    syncLanguage();
  }));

  [0, 1, 2].forEach(i => $(`card-back-${i}`).addEventListener("click", () => flip(i)));
  $("shareBtn").addEventListener("click", share);
  $("saveBtn").addEventListener("click", () => savePicture().catch(error => console.warn("picture", error)));
  $("againBtn").addEventListener("click", () => {
    deal();
    render();
    window.scrollTo(0, 0);
    $("title").focus({ preventScroll: true });
    track("test_retry");
  });
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => button.closest("dialog").close()));
  document.querySelectorAll("[data-related]").forEach(link => link.addEventListener("click", () => track("content_cta_click", { cta_surface: "daily_tarot_related", destination: link.pathname })));
  document.querySelectorAll(".curated-item").forEach(link => link.addEventListener("click", () => track("curated_resource_click", { resource_key: link.dataset.curatedKey })));

  load();
  if (!cards.length) deal();
  i18n.init().then(syncLanguage).catch(error => console.warn("i18n", error)).finally(() => $("app-loader").remove());
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
