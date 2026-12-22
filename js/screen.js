/* What is on the TV screen, drawn on a 2D canvas (also used as a flat TV when WebGL is missing). */
import { ITEMS } from "./data.js";

const INK = "#100c12", PAPER = "#f1e8d6";
export const CH = ["#f1e8d6", "#f7b92b", "#3dc2be", "#86be4b", "#ee74a6", "#ff4d2e", "#5a86ff"];
const NUM = { Podcasts: 1, Reels: 2, Promos: 3, Vlogs: 4 };
const W = 1024, H = 612;

export function createScreen(onPaint) {
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  const images = new Map();
  let prog = null, flat = false;

  const load = src => {
    let e = images.get(src);
    if (!e) {
      e = { img: new Image(), ok: false };
      e.img.onload = () => { e.ok = true; if (prog?.uses?.includes(src)) paint(); };
      e.img.src = src; images.set(src, e);
    }
    return e;
  };
  const cover = (img, x, y, w, h) => {
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = w / k, ih = h / k;
    ctx.drawImage(img, (img.naturalWidth - iw) / 2, (img.naturalHeight - ih) / 2, iw, ih, x, y, w, h);
  };
  const text = (s, x, y, size, color, o = {}) => {
    ctx.fillStyle = color; ctx.textAlign = o.align || "center"; ctx.textBaseline = "middle"; ctx.direction = o.rtl ? "rtl" : "ltr";
    let px = size; const font = () => { ctx.font = `${o.sans ? "700" : "400"} ${px}px ${o.sans ? "Alexandria" : "Rakkas"}, sans-serif`; };
    font(); while (o.max && ctx.measureText(s).width > o.max && px > 20) { px -= 4; font(); }
    ctx.fillText(s, x, y); return px;
  };
  const bars = (x, y, w, h) => CH.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + w / 7 * i, y, w / 7 + 1, h); });
  const card = (item, w, h) => {
    ctx.fillStyle = CH[NUM[item.channel] - 1]; ctx.fillRect(0, 0, w, h);
    const words = item.project.split(" "), lines = []; let line = "";
    for (const word of words) { if ((line + " " + word).trim().length > (w > h ? 14 : 9) && line) { lines.push(line); line = word; } else line = (line + " " + word).trim(); }
    lines.push(line);
    const size = w > h ? 150 : 130;
    lines.forEach((l, i) => text(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 0.86, size, INK, { max: w * 0.86 }));
  };
  const osd = (n, w) => { ctx.shadowColor = "rgba(16,12,18,.8)"; ctx.shadowBlur = 14; text(String(n), w - 44, 78, 124, CH[n - 1], { align: "right" }); ctx.shadowBlur = 0; };

  const draw = {
    item(p, w, h) {
      const e = p.item.thumb && load(p.item.thumb);
      if (e?.ok) cover(e.img, 0, 0, w, h); else card(p.item, w, h);
      if (!p.clean) osd(NUM[p.item.channel], w);
    },
    ident(p, w, h) {
      ctx.fillStyle = INK; ctx.fillRect(0, 0, w, h);
      bars(0, h - 96, w, 96);
      text("محمد أيمن", w / 2, h * 0.36, 250, CH[1], { rtl: true, max: w * 0.84 });
      text("يقدّم", w / 2, h * 0.68, 92, PAPER, { rtl: true });
    },
    mosaic(p, w, h) {
      ctx.fillStyle = INK; ctx.fillRect(0, 0, w, h);
      const wide = p.items.filter(i => !i.tall), cw = w / 4, ch = h / 4;
      for (let i = 0; i < 16; i++) { const e = load(wide[i % wide.length].small); if (e.ok) cover(e.img, (i % 4) * cw + 3, Math.floor(i / 4) * ch + 3, cw - 6, ch - 6); }
    },
    ad(p, w, h) {
      const [bg, a, b, rtl] = [[CH[6], "Call now", "+20 128 895 9459"], [CH[0], "اتصل الآن", "+20 128 895 9459", 1], [CH[2], "Your video here", "This slot is open"]][p.i % 3];
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.translate(w / 2, h * 0.42); ctx.fillStyle = CH[1]; ctx.beginPath();
      for (let i = 0; i < 40; i++) { const r = i % 2 ? 0.94 : 1.12, an = i / 40 * Math.PI * 2; ctx.lineTo(Math.cos(an) * w * 0.47 * r, Math.sin(an) * h * 0.4 * r); }
      ctx.fill(); ctx.restore();
      text(a, w / 2, h * 0.43, 210, INK, { rtl, max: w * 0.74 });
      ctx.fillStyle = INK; ctx.fillRect(0, h - 112, w, 112);
      text(b, w / 2, h - 54, 58, PAPER, { sans: 1 });
    },
    step(p, w, h) {
      const e = load(p.item.thumb);
      if (e.ok) cover(e.img, 0, 0, w, h); else { ctx.fillStyle = INK; ctx.fillRect(0, 0, w, h); }
      if (p.i < 2) { /* ungraded camera footage */
        ctx.globalCompositeOperation = "saturation"; ctx.fillStyle = "rgba(128,128,128,.86)"; ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "rgba(142,140,138,.46)"; ctx.fillRect(0, 0, w, h);
      }
      const tag = ["Raw footage", "Draft 1", "Draft 2", "Final"][p.i];
      ctx.font = "700 40px Alexandria, sans-serif"; const tw = ctx.measureText(tag).width + 44;
      ctx.fillStyle = [PAPER, CH[2], CH[1], CH[3]][p.i]; ctx.fillRect(36, 36, tw, 72);
      text(tag, 58, 74, 40, INK, { sans: 1, align: "left" });
    }
  };

  function paint() {
    const tall = !!prog.tall;
    canvas.width = flat && tall ? H : W; canvas.height = flat && tall ? W : H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (tall && !flat) { ctx.translate(0, H); ctx.rotate(-Math.PI / 2); } /* the set lies on its side, so the picture is turned back up */
    draw[prog.kind](prog, tall ? H : W, tall ? W : H);
    onPaint();
  }

  return {
    canvas,
    set flat(v) { flat = v; },
    get prog() { return prog; },
    show(next) {
      const it = next.item;
      next.tall = next.kind === "item" && it.tall;
      next.uses = next.kind === "mosaic" ? ITEMS.filter(i => !i.tall && i.small).map(i => i.small) : it?.thumb ? [it.thumb] : [];
      prog = next; paint();
    },
    preload: item => item?.thumb && load(item.thumb)
  };
}
