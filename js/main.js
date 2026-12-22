import { ITEMS, CREDITS, FIRST, byId, inChannel } from "./data.js";
import { createScreen, CH } from "./screen.js";

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const small = matchMedia("(max-width: 860px)");
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const CHANNELS = ["Podcasts", "Reels", "Promos", "Vlogs"];
/* Seven color bars, seven places to go. */
const PLACES = [["Podcasts", "#podcasts"], ["Reels", "#reels"], ["Promos", "#promos"], ["Vlogs", "#vlogs"], ["About", "#about"], ["Contact", "#contact"], ["All work", "#all"]];
const SERVICES = [
  ["Podcasts", "Multi-cam sync, tight pacing, clean audio, titles and lower thirds for full episodes that hold attention.", "WwVuzO2E8aE"],
  ["Reels", "Hook-first vertical edits with captions and sound design, built for Instagram, TikTok and YouTube Shorts.", "DZ2ViOrlSjx"],
  ["Promos", "Season promos, intros, outros and product videos with animated text and motion graphics.", "UVQhOVVvY2k"],
  ["Vlogs", "Story-driven YouTube vlogs: structure, music, energy and color from hours of raw footage.", "d26nPk0PZdc"],
  ["AI video", "AI-generated and AI-assisted reels for product explainers, avatars and fast-turnaround campaigns.", "1OdyDcc34ugGalEAKSCQ8_6JNRnkaLXmj"]
];
const STEPS = [
  ["Brief", "We agree on the goal, the audience, the length and the references. You send the footage, I check it and organize it."],
  ["Rough cut", "Story first: the hook, the order and the pace. You see it early, while changes are still easy."],
  ["Finish", "Clean sound, music and effects, color, titles, captions and motion graphics."],
  ["Delivery", "You send notes, I make the changes, and you get final files sized for every platform."]
];
const RATINGS = [["DdHHCdAgQ0u", 74622], ["DZ2ViOrlSjx", 43790]];
const STEP_ITEM = byId("BU7d28MEfQM");

/* ---------------------------------------------------------------- build */
const bars = $("#bars"), keys = $("#keys");
PLACES.forEach(([name, hash], i) => {
  const a = el("a", "bar"); a.href = hash; a.style.setProperty("--c", CH[i]);
  const s = el("span"); s.append(el("b", "", i + 1), el("em", "", name)); a.append(s); bars.append(a);
  const li = el("li"), k = el("button", "key"); k.type = "button"; k.style.setProperty("--c", CH[i]);
  k.append(el("b", "", i + 1), name); li.append(k); keys.append(li);
  k.onclick = () => { closeRemote(); go(hash); };
  const peek = () => { hover = i; retune(); }, leave = () => { if (hover === i) { hover = -1; retune(); } };
  for (const n of [a, k]) { n.addEventListener("pointerenter", e => e.pointerType === "mouse" && peek()); n.addEventListener("pointerleave", leave); n.addEventListener("focus", () => n.matches(":focus-visible") && peek()); n.addEventListener("blur", leave); }
});
CHANNELS.forEach((c, i) => { const s = el("div", "stop"); s.id = c.toLowerCase(); s.style.top = `calc((100% - 100svh) * ${(i + 0.12) / 4})`; $("#stops").append(s); });
SERVICES.forEach(([n, d], i) => { const li = el("li", "service" + (i ? "" : " on")); li.append(el("h3", "", n), el("p", "", d)); $("#services").append(li); });
STEPS.forEach(([n, d], i) => { const s = el("div", "step" + (i ? "" : " on")); s.append(el("h3", "", n), el("p", "", d)); $("#steps").append(s); });
RATINGS.forEach(([id, likes]) => {
  const it = byId(id), name = it.desc, b = el("button", "rating"); b.type = "button";
  const img = el("img"); img.src = it.thumb; img.alt = ""; img.loading = "lazy";
  const body = el("span", "rating-body"), bar = el("span", "rating-bar"), label = el("span");
  bar.style.setProperty("--w", likes / RATINGS[0][1] * 100); bar.append(el("b", "", Math.round(likes / 1000) + "K"));
  label.append(el("strong", "", name), `${it.project}, ${it.when}`);
  body.append(bar, label); b.append(img, body); b.setAttribute("aria-label", `${name}, ${likes.toLocaleString("en")} likes. Watch the reel`);
  b.onclick = () => play(it); $("#ratings").append(b);
});
CREDITS.forEach(([role, name]) => { const li = el("li"), a = el("a"); a.href = "#all"; a.dataset.client = name; a.append(el("span", "", role), el("b", "", name)); li.append(a); $("#creditList").append(li); });
$("#year").textContent = new Date().getFullYear();

/* ---------------------------------------------------------------- state */
const lists = Object.fromEntries(CHANNELS.map(c => [c, inChannel(c)]));
const at = Object.fromEntries(CHANNELS.map(c => [c, Math.max(0, lists[c].findIndex(i => i.id === FIRST[c]))]));
let channel = "Podcasts", service = 0, step = 0, hover = -1, loop = 0, active = null, tv = null;
const current = () => lists[channel][at[channel]];
const screen = createScreen(() => tv?.refresh());
const HOME_LOOP = [{ kind: "ident" }, ...["qlp-jm_nbg0", "BU7d28MEfQM", "UVQhOVVvY2k", "YFLFhb4nHCs"].map(id => ({ kind: "item", item: byId(id) }))];

const preview = i => i < 4 ? { kind: "item", item: lists[CHANNELS[i]][at[CHANNELS[i]]] } : [{ kind: "ident" }, { kind: "ad", i: 0 }, { kind: "mosaic", items: ITEMS.filter(x => !x.tall && x.small) }][i - 4];
const SCENES = {
  home: { yaw: 0, pitch: 0.05, stand: true, prog: () => hover >= 0 ? preview(hover) : HOME_LOOP[loop % HOME_LOOP.length] },
  work: { yaw: -0.2, pitch: 0.04, prog: () => ({ kind: "item", item: current() }) },
  services: { yaw: -0.24, pitch: 0.05, prog: () => ({ kind: "item", item: byId(SERVICES[service][2]) }) },
  process: { yaw: -0.28, pitch: 0.06, prog: () => ({ kind: "step", i: step, item: STEP_ITEM }) },
  contact: { yaw: -0.26, pitch: 0.05, paint: CH[1], prog: () => ({ kind: "ad", i: loop }) },
  menu: { yaw: 0.24, pitch: 0.05, prog: () => hover >= 0 ? preview(hover) : { kind: "ident" } }
};
const keyOf = p => [p.kind, p.item?.id, p.i, p.kind === "step"].join();

let shown = "", zoomStart = 0;
function retune(soft) {
  if (!active) return;
  const p = { ...SCENES[active.scene].prog() }, k = keyOf(p);
  if (k === shown) return;
  shown = k; screen.show(p); zoomStart = clock;
  if (!calm.matches) { tv?.burst(soft ? 0.55 : 1); }
  tick();
  if (tv === null && flatHost) active.el.append(screen.canvas);
}

/* ---------------------------------------------------------------- work */
const stage = $("#workStage"), tuner = $("#tuner"), scale = $("#scale");
function setChannel(c) {
  channel = c; const n = CHANNELS.indexOf(c), list = lists[c];
  stage.style.setProperty("--ch", CH[n]); stage.className = "work-stage ch-" + c;
  $("#chName").textContent = c; $("#chCount").textContent = `${list.length} videos`;
  tuner.max = list.length - 1;
  scale.replaceChildren(...list.map((_, i) => { const t = el("i", i === 0 || i === list.length - 1 || (i + 1) % 5 === 0 && list.length - i > 3 ? "big" : ""); t.dataset.n = i + 1; return t; }));
  setVideo(at[c]);
}
function setVideo(i) {
  const list = lists[channel], n = (i + list.length) % list.length, it = list[n]; at[channel] = n;
  $("#nowProject").textContent = it.project; $("#nowDesc").textContent = it.desc;
  const t = $("#nowTitle"); t.textContent = it.title; t.hidden = !it.title;
  $("#nowMeta").textContent = `${it.type}, ${it.when}`;
  $("#watch").textContent = it.embed ? "Watch" : `Open on ${it.source.split(".")[0].replace(/^./, m => m.toUpperCase())}`;
  $("#workSlot").classList.toggle("tall", it.tall);
  tuner.value = n; tuner.setAttribute("aria-valuetext", `${n + 1} of ${list.length}: ${it.project}, ${it.desc}`);
  [1, -1].forEach(d => screen.preload(list[(n + d + list.length) % list.length]));
  if (active?.scene === "work") retune();
}
tuner.oninput = () => setVideo(+tuner.value);
$("#prev").onclick = () => setVideo(at[channel] - 1);
$("#next").onclick = () => setVideo(at[channel] + 1);
$("#watch").onclick = () => play(current());

/* tap the TV to watch, swipe it to change video */
let down = null;
const workSlot = $("#workSlot");
workSlot.addEventListener("pointerdown", e => { down = e.clientX; });
workSlot.addEventListener("pointerup", e => { const d = down === null ? 0 : e.clientX - down; down = null; if (Math.abs(d) > 40) { setVideo(at[channel] + (d < 0 ? 1 : -1)); workSlot.dataset.swiped = 1; } });
workSlot.style.touchAction = "pan-y";
workSlot.onclick = () => { if (workSlot.dataset.swiped) return delete workSlot.dataset.swiped; play(current()); };
$(".home-slot").onclick = () => { const p = screen.prog; p?.item ? play(p.item) : go("#podcasts"); };
$("#serviceSlot").onclick = () => play(byId(SERVICES[service][2]));
$(".contact-slot").onclick = () => { location.href = "mailto:mohamedaymanfarouk7@gmail.com"; };

/* ---------------------------------------------------------------- editing timeline */
const strip = $("#strip"), nle = $("#nle"), tc = $("#tc");
let region = 1000;
const wave = (n, seed, shape) => {
  const r = seeded(seed); let d = "";
  for (let i = 0; i < n; i++) { const h = 6 + 88 * shape(i / n) * (0.25 + 0.75 * r()); d += `M${i} ${50 - h / 2}h.62v${h}h-.62z`; }
  return `<svg viewBox="0 0 ${n} 100" preserveAspectRatio="none"><path d="${d}"/></svg>`;
};
function buildTimeline() {
  region = Math.max(innerWidth * 0.86, 620); const H = nle.clientHeight - 34, rnd = seeded(77);
  strip.style.width = region * 4 + "px"; strip.replaceChildren();
  const ruler = el("div", "ruler"); strip.append(ruler);
  for (let x = 0, i = 0; x < region * 4; x += 24, i++) { const t = el("i", i % 5 ? "" : "big"); t.style.left = x + "px"; ruler.append(t); }
  const rows = { cap: [0.05, 0.13], v2: [0.21, 0.17], v1: [0.4, 0.22], a1: [0.65, 0.14], a2: [0.82, 0.13] };
  const clip = (row, from, len, cls, o = {}) => {
    const c = el("div", "clip " + cls), [t, h] = rows[row];
    Object.assign(c.style, { left: from * region + "px", width: Math.max(6, len * region - 3) + "px", top: 34 + t * H + "px", height: h * H + "px" });
    if (o.color) c.style.background = o.color;
    if (o.html) c.innerHTML = o.html; if (o.text) c.textContent = o.text;
    if (o.img) for (let w = 0; w < len * region; w += h * H * 1.77) { const m = el("img"); m.src = o.img; m.alt = ""; c.append(m); }
    strip.append(c);
  };
  const A = STEP_ITEM.small, B = byId("d26nPk0PZdc").small, speech = x => 0.35 + 0.65 * Math.abs(Math.sin(x * 19) * Math.cos(x * 7));
  /* brief: long, untouched camera files */
  clip("v2", 0.06, 0.86, "pic raw", { img: B }); clip("v1", 0, 0.97, "pic raw", { img: A });
  clip("a1", 0, 0.97, "", { html: wave(220, 5, speech) }); clip("a2", 0.06, 0.86, "", { html: wave(200, 9, speech) });
  [["Hook?", 0.2], ["Best moment", 0.52], ["Skip this", 0.76]].forEach(([t, x]) => { const m = el("span", "marker", t); m.style.left = x * region + "px"; ruler.append(m); });
  /* rough cut: the same files, chopped */
  for (let x = 1; x < 1.95;) { const l = 0.045 + rnd() * 0.12; clip("v1", x, Math.min(l, 1.98 - x), "pic raw", { img: A }); clip("a1", x, Math.min(l, 1.98 - x), "", { html: wave(Math.ceil(l * 230), x * 999 | 0, speech) }); x += l + (rnd() > 0.6 ? 0.018 : 0); }
  [[1.12, 0.16], [1.44, 0.1], [1.66, 0.2]].forEach(([x, l]) => clip("v2", x, l, "pic raw", { img: B }));
  /* finish: graded picture, captions, clean voice and music */
  for (let x = 2; x < 2.95;) { const l = Math.min(0.05 + rnd() * 0.1, 2.985 - x); clip("v1", x, l, "pic", { img: A }); x += l; }
  [[2.1, 0.15], [2.4, 0.12], [2.62, 0.24]].forEach(([x, l]) => clip("v2", x, l, "pic", { img: B }));
  const words = ["Wait", "for", "it", "يلا", "GOAL!", "No way", "مصر", "Listen", "Again", "What?", "Boom", "Next"];
  for (let x = 2.02, i = 0; x < 2.9; i++) { const l = 0.06 + words[i % 12].length * 0.006; clip("cap", x, l, "cap", { text: words[i % 12] }); x += l + 0.012; }
  clip("a1", 2, 0.985, "", { color: CH[2], html: wave(230, 21, speech) }); clip("a2", 2, 0.985, "", { color: CH[3], html: wave(230, 33, x => Math.min(1, x * 9, (1 - x) * 6) * 0.8) });
  /* delivery: three exports */
  [["16:9 for YouTube", CH[4]], ["9:16 for Reels and TikTok", CH[1]], ["1:1 for the feed", CH[2]]].forEach(([t, c], i) => {
    const o = el("div", "out"), label = cls => { const d = el("div", cls); for (let k = 0; k < 3; k++) d.append(el("span", "", t)); return d; }; o.style.setProperty("--c", c);
    Object.assign(o.style, { left: 3.02 * region + "px", width: 0.94 * region + "px", top: 34 + (0.08 + i * 0.3) * H + "px", height: 0.24 * H + "px" });
    o.append(label(), label("fill")); strip.append(o);
  });
}

/* ---------------------------------------------------------------- sound (off until asked for) */
let audio = null, soundOn = false;
function tick() {
  if (!soundOn || !audio) return;
  const t = audio.currentTime, len = 0.16, buf = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const n = audio.createBufferSource(), g = audio.createGain(); n.buffer = buf; g.gain.value = 0.09; n.connect(g).connect(audio.destination); n.start(t);
  const o = audio.createOscillator(), c = audio.createGain(); o.type = "square"; o.frequency.value = 170; c.gain.setValueAtTime(0.13, t); c.gain.exponentialRampToValueAtTime(0.001, t + 0.05); o.connect(c).connect(audio.destination); o.start(t); o.stop(t + 0.06);
}
$("#sound").onclick = e => { soundOn = !soundOn; audio ||= new AudioContext(); audio.resume(); e.currentTarget.textContent = soundOn ? "Sound on" : "Sound off"; e.currentTarget.setAttribute("aria-pressed", soundOn); tick(); };

/* ---------------------------------------------------------------- moving around: every jump is a channel change */
const snow = $("#static"), sctx = snow.getContext("2d");
function flash() {
  if (calm.matches) return;
  snow.width = 200; snow.height = Math.round(200 * innerHeight / innerWidth); snow.hidden = false;
  const id = sctx.createImageData(snow.width, snow.height), px = new Uint32Array(id.data.buffer), end = performance.now() + 210;
  (function f() {
    for (let i = 0; i < px.length; i++) { const v = Math.random() * 190 | 0; px[i] = 0xff000000 | v << 16 | v << 8 | v; }
    sctx.putImageData(id, 0, 0);
    performance.now() < end ? requestAnimationFrame(f) : (snow.hidden = true);
  })();
}
function go(hash, push = true, client) {
  if (push && location.hash !== hash) history.pushState(null, "", hash);
  if (hash === "#all") return openAll(client);
  if ($("#allWork").open) $("#allWork").close();
  flash(); tick();
  const target = $(hash); target?.scrollIntoView({ behavior: "instant", block: "start" });
}
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(a.getAttribute("href"), true, a.dataset.client); } });
addEventListener("popstate", () => { if (location.hash === "#all") openAll(); else if ($("#allWork").open) $("#allWork").close(); });

/* remote */
const menu = $("#menu"), opener = $("#remoteOpen"), corner = $(".corner"), main = $("main");
function openRemote() { menu.hidden = false; main.inert = corner.inert = true; corner.style.visibility = "hidden"; document.body.classList.add("locked"); opener.setAttribute("aria-expanded", "true"); hover = -1; keys.querySelector("button").focus({ preventScroll: true }); tick(); }
function closeRemote() { if (menu.hidden) return; menu.hidden = true; main.inert = corner.inert = false; corner.style.visibility = ""; document.body.classList.remove("locked"); opener.setAttribute("aria-expanded", "false"); hover = -1; opener.focus({ preventScroll: true }); }
opener.onclick = openRemote; $("#remoteClose").onclick = closeRemote;
menu.addEventListener("click", e => { if (!e.target.closest(".remote")) closeRemote(); });

addEventListener("keydown", e => {
  if (e.key === "Escape") closeRemote();
  if (document.querySelector("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[1-7]$/.test(e.key)) { closeRemote(); go(PLACES[e.key - 1][1]); }
  if (active?.scene === "work" && e.target !== tuner && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); setVideo(at[channel] + (e.key === "ArrowRight" ? 1 : -1)); }
});

/* ---------------------------------------------------------------- player */
const player = $("#player"), frame = $("#pFrame"); let playing = null;
function play(it) {
  playing = it; player.classList.toggle("tall", it.tall);
  $("#pTitle").textContent = it.project; $("#pDesc").textContent = it.desc; $("#pOrig").textContent = it.title;
  $("#pType").textContent = it.type; $("#pDate").textContent = it.when;
  const l = $("#pLink"); l.href = it.url; l.textContent = `Open on ${it.source}`;
  frame.classList.toggle("ext", !it.embed);
  if (it.embed) {
    const f = el("iframe"); f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin"; f.title = `${it.project}, ${it.desc}`; f.src = it.embed; frame.replaceChildren(f);
  } else frame.replaceChildren(el("b", "", it.project));
  if (!player.open) player.showModal(); tick();
}
const hop = d => { const list = lists[playing.channel]; play(list[(playing.index + d + list.length) % list.length]); };
$("#pPrev").onclick = () => hop(-1); $("#pNext").onclick = () => hop(1);
$("#pClose").onclick = () => player.close();
player.addEventListener("close", () => { frame.replaceChildren(); if (playing && playing.channel === channel && !$("#allWork").open) setVideo(playing.index); });

/* ---------------------------------------------------------------- all work: a wall you can pull in any direction, or a plain list */
const all = $("#allWork"), wall = $("#wall"), listBox = $("#list"), filters = $("#filters");
let filter = "All", client = null, listView = false, cols = [], wx = 0, wy = 0, vx = 0, vy = 0, drag = null, wallRaf = 0, moved = 0;
const chosen = () => ITEMS.filter(i => client ? i.project.includes(client) : filter === "All" || i.channel === filter);
function renderFilters() {
  const chip = (label, on, fn) => { const b = el("button", "", label); b.type = "button"; b.setAttribute("aria-pressed", on); b.onclick = fn; return b; };
  filters.replaceChildren(...["All", ...CHANNELS].map(c => chip(`${c} ${c === "All" ? ITEMS.length : lists[c].length}`, !client && filter === c, () => { client = null; filter = c; renderAll(); })));
  if (client) filters.append(chip(client, true, () => { client = null; filter = "All"; renderAll(); }));
}
function renderAll() {
  renderFilters(); const items = chosen();
  const t = $("#viewToggle"), to = listView ? "wall" : "list"; t.textContent = small.matches ? to[0].toUpperCase() + to.slice(1) : `Show as ${to}`; t.setAttribute("aria-label", `Show as ${to}`);
  wall.hidden = listView; listBox.hidden = !listView;
  if (listView) {
    listBox.replaceChildren(...items.map(it => {
      const r = el("button", "row"); r.type = "button"; const i = el("i"); if (it.small) i.style.backgroundImage = `url("${it.small}")`; else i.style.background = CH[CHANNELS.indexOf(it.channel)];
      const d = el("span", "", it.title ? `${it.desc}: ` : it.desc); if (it.title) { const b = el("bdi", "", it.title); d.append(b); }
      r.append(i, el("b", "", it.project), d, el("small", "", it.type), el("small", "", it.when)); r.onclick = () => play(it); return r;
    }));
    listBox.scrollTop = 0;
  } else buildWall(items);
}
function buildWall(list) {
  const r = seeded(4242), items = list.map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const W = wall.clientWidth, H = wall.clientHeight, cw = small.matches ? 164 : 236, gap = 12;
  const need = Math.ceil(W / (cw + gap)) + 3;
  const heights = it => it.tall ? cw * 16 / 9 : cw * 0.5625;
  const area = items.reduce((s, i) => s + heights(i) + gap, 0);
  const n = Math.max(need, Math.min(16, Math.floor(area / (H + 200)) || 1));
  cols = Array.from({ length: n }, () => ({ h: 0, items: [] }));
  for (let k = 0; k < items.length * 40; k++) { const c = cols.reduce((a, b) => b.h < a.h ? b : a); if (k >= items.length && c.h > H * 1.25) break; const it = items[k % items.length]; c.items.push(it); c.h += heights(it) + gap; }
  wall.replaceChildren(...cols.map((c, ci) => {
    c.el = el("div", "col"); c.el.style.width = cw + "px"; c.off = ci % 2 ? 90 : 0;
    for (let copy = 0; copy < 2; copy++) c.items.forEach(it => {
      const t = el("button", "tile" + (it.small ? "" : " card")); t.type = "button"; t.tabIndex = -1; t.style.height = heights(it) + "px";
      if (it.small) { const m = el("img"); m.src = it.small; m.alt = ""; m.draggable = false; t.append(m, el("span", "", `${it.project}, ${it.desc}`)); }
      else { t.style.setProperty("--c", CH[CHANNELS.indexOf(it.channel)]); t.append(el("b", "", it.project)); }
      t.onclick = () => { if (moved < 8) play(it); };
      c.el.append(t);
    });
    return c.el;
  }));
  cols.cw = cw + gap; placeWall(); cancelAnimationFrame(wallRaf); wallRaf = requestAnimationFrame(moveWall);
}
function placeWall() {
  const total = cols.length * cols.cw, R = Math.max(900, wall.clientWidth * 0.95);
  cols.forEach((c, i) => {
    let x = ((i * cols.cw + wx) % total + total) % total; if (x > total / 2) x -= total;
    const a = x / R; c.el.style.visibility = Math.abs(a) > 1.25 ? "hidden" : "";
    const y = -(((-wy + c.off) % c.h + c.h) % c.h);
    c.el.style.transform = `translate3d(${Math.sin(a) * R - cols.cw / 2}px,${y}px,${(1 - Math.cos(a)) * R * 0.8}px) rotateY(${-a}rad)`;
  });
}
function moveWall() {
  if (!all.open || listView) return;
  if (!drag) { wx += vx; wy += vy; vx *= 0.94; vy *= 0.94; if (!calm.matches && !player.open) { wx -= 0.28; wy -= 0.16; } placeWall(); }
  wallRaf = requestAnimationFrame(moveWall);
}
wall.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY]; moved = 0; vx = vy = 0; });
addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); wx += dx; wy += dy; vx = dx; vy = dy; placeWall(); });
addEventListener("pointerup", () => { drag = null; }); addEventListener("pointercancel", () => { drag = null; });
wall.addEventListener("wheel", e => { e.preventDefault(); wx -= e.deltaX; wy -= e.deltaY; placeWall(); }, { passive: false });
$("#viewToggle").onclick = () => { listView = !listView; renderAll(); };
function openAll(c) { client = c || null; if (c) { filter = "All"; } if (!all.open) { flash(); tick(); all.showModal(); } renderAll(); }
$("#allClose").onclick = () => all.close();
all.addEventListener("close", () => { if (location.hash === "#all") history.replaceState(null, "", location.pathname + location.search); });

/* ---------------------------------------------------------------- the frame loop */
const slots = $$(".tv-slot").map(n => ({ el: n, scene: n.dataset.scene }));
const work = $("#work"), process = $("#process"), services = $$(".service"), stepEls = $$(".step"), ratingBars = $$(".rating-bar");
let clock = 0, last = 0, loopAt = 0, cur = null, off = { x: 0, y: 0, k: 0 }, tip = 0, tipV = 0, sig = "", mx = 0, my = 0, pmx = 0, pmy = 0, flatHost = false, wasOff = false, slow = 0;
addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });

function readScroll() {
  const vh = innerHeight, w = work.getBoundingClientRect();
  if (w.top < vh && w.bottom > 0) {
    const c = CHANNELS[Math.min(3, Math.floor(clamp(-w.top / (w.height - vh)) * 4))];
    if (c !== channel) setChannel(c);
  }
  let best = 0, bd = 1e9; services.forEach((s, i) => { const r = s.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh * (small.matches ? 0.66 : 0.5)); if (d < bd) { bd = d; best = i; } });
  if (best !== service) { services[service].classList.remove("on"); services[best].classList.add("on"); service = best; }
  const p = process.getBoundingClientRect();
  if (p.top < vh && p.bottom > 0) {
    const q = clamp(-p.top / (p.height - vh)), x = q * 4, s = Math.min(3, Math.floor(x));
    strip.style.transform = `translate3d(${-q * region * 4 * 0.985}px,0,0)`;
    if (s !== step) { stepEls[step].classList.remove("on"); stepEls[s].classList.add("on"); step = s; }
    const f = Math.floor(q * 754 * 25), z = n => String(n).padStart(2, "0");
    tc.textContent = `00:${z(Math.floor(f / 1500))}:${z(Math.floor(f / 25) % 60)}:${z(f % 25)}`;
    strip.querySelectorAll(".fill").forEach((n, i) => { n.style.clipPath = `inset(0 ${100 - 100 * clamp((x - 3.02 - i * 0.12) / 0.62)}% 0 0)`; });
  }
  ratingBars.forEach(b => { const r = b.getBoundingClientRect(); if (r.top < vh * 1.2 && r.bottom > -vh) b.style.setProperty("--grow", calm.matches ? 1 : clamp((vh - r.top) / (vh * 0.5), 0.02).toFixed(3)); });
}

function render(now) {
  requestAnimationFrame(render);
  const real = Math.min(1, (now - last) / 1000), dt = Math.min(0.04, real); last = now; clock += real;
  if (document.querySelector("dialog[open]")) return;
  readScroll();

  let best = null, bd = 1e9; const vh = innerHeight;
  for (const s of slots) {
    if ((s.scene === "menu") === menu.hidden) continue;
    const r = s.el.getBoundingClientRect(); if (!r.width) continue;
    const d = Math.abs(r.top + r.height / 2 - vh / 2); if (d < bd) { bd = d; best = s; }
  }
  if (!best) { tv?.clear(); return; }
  if (best !== active) { active = best; loopAt = clock; tv?.paint(SCENES[best.scene].paint || "#ea3a1a"); }
  if ((active.scene === "home" || active.scene === "contact") && clock - loopAt > (loop % HOME_LOOP.length === 0 ? 3.4 : 2.6) && hover < 0) { loop++; loopAt = clock; }
  retune(active.scene === "contact");

  const conf = SCENES[active.scene], r = active.el.getBoundingClientRect(), tall = !!screen.prog?.tall;
  const w = tall ? 1.86 : 3.1, h = tall ? 3.1 : 1.86, feet = conf.stand && !tall ? 0.2 : 0;
  const s = Math.min(r.width / w, r.height / (h + feet)), goal = { x: r.left + r.width / 2, y: conf.stand ? r.bottom - (h / 2 + feet) * s : r.top + r.height / 2, s };
  const key = active.scene + tall;
  if (cur && key !== sig) off = calm.matches ? { x: 0, y: 0, k: 0 } : { x: cur.x - goal.x, y: cur.y - goal.y, k: Math.log(cur.s / goal.s) };
  sig = key;
  const e = Math.exp(-real * 6.5); off.x *= e; off.y *= e; off.k *= e;
  tipV += ((tall ? 1 : 0) - tip) * 210 * dt - tipV * 17 * dt; tip += tipV * dt; if (calm.matches || !cur) { tip = tall ? 1 : 0; tipV = 0; }
  const ease = 1 - Math.exp(-dt * 5); pmx += (mx - pmx) * ease; pmy += (my - pmy) * ease;
  cur = { x: goal.x + off.x, y: goal.y + off.y, s: goal.s * Math.exp(off.k), tip };

  if (!tv) return;
  const reach = cur.s * 2.4, gone = cur.y + reach < 0 || cur.y - reach > vh;
  if (gone) { if (!wasOff) tv.clear(); wasOff = true; return; }
  wasOff = false;
  /* slow machine: draw the TV at a lower resolution instead of dropping frames */
  if (document.hasFocus() && slow >= 0) { slow = real > 0.03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70) { slow = -1; tv.lite(); } }
  const live = calm.matches ? 0 : 1;
  tv.render({
    ...cur, y: cur.y + (conf.stand ? 0 : Math.sin(clock * 1.1) * 5 * live),
    yaw: conf.yaw * (small.matches ? 0.6 : 1) + (pmx * 0.16 + Math.sin(clock * 0.7) * 0.03) * live, pitch: conf.pitch + pmy * 0.09 * live,
    zoom: 1 + Math.min(0.06, (clock - zoomStart) * 0.007) * live
  }, dt, clock, real);
}

/* ---------------------------------------------------------------- start */
setChannel("Podcasts"); buildTimeline();
let rw = innerWidth;
addEventListener("resize", () => { tv?.resize(); if (innerWidth !== rw) { rw = innerWidth; buildTimeline(); if (all.open && !listView) renderAll(); } });
if (calm.matches) document.documentElement.classList.add("booted"); else setTimeout(() => document.documentElement.classList.add("booted"), 1250);

const fonts = Promise.all([document.fonts.load("400 100px Rakkas", "Mohamed"), document.fonts.load("400 100px Rakkas", "محمد"), document.fonts.load("700 40px Alexandria", "Call 0")]).catch(() => {});
try {
  const { createTV } = await import("./tv.js");
  await fonts;
  tv = createTV($("#tv"), screen.canvas); tv.resize();
} catch (err) {
  console.warn("3D TV unavailable, using the flat one:", err.message);
  document.documentElement.classList.add("no3d"); screen.flat = true; screen.canvas.className = "flat-tv"; flatHost = true;
}
if (location.hash) go(location.hash, false);
requestAnimationFrame(t => { last = t; render(t); });
