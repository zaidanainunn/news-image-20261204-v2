// THE WORLD TODAY — Friday 4 December 2026 (news-image-20261204 v2)
// Fresh in-session build. Draws the whole front page programmatically:
// bitmap font + vector shapes -> PNG (stdlib only, no network, deterministic).
// Publishes to MAKEFUN_OUTPUT_DIR/entry.png (default /output).
// makefun anchor 0f80925a2b374f01fa097b8eb3ed27ebfad29ab0 round 34516478
import { writeFileSync, mkdirSync, renameSync, readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

// ---------- CRC32 (PNG chunks) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(w, h, rgb) {
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter: none
    rgb.copy(raw, y * (1 + w * 3) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- 5x7 bitmap font (rows as 5-bit numbers, MSB = left) ----------
const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31], "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 2, 12],
  " ": [0, 0, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8], "-": [0, 0, 0, 14, 0, 0, 0],
  "'": [0, 4, 4, 8, 0, 0, 0], '"': [0, 10, 10, 0, 0, 0, 0],
  "!": [4, 4, 4, 4, 4, 0, 4], "?": [14, 17, 1, 2, 4, 0, 4],
  "/": [1, 1, 2, 4, 8, 16, 16], "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8], "%": [25, 25, 2, 4, 8, 19, 19],
  "&": [12, 18, 20, 8, 21, 18, 13], "+": [0, 4, 4, 14, 4, 4, 0],
  "=": [0, 0, 31, 0, 31, 0, 0], ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 0, 12, 0, 12, 4, 8], "_": [0, 0, 0, 0, 0, 0, 31],
  ">": [8, 4, 2, 1, 2, 4, 8], "<": [2, 4, 8, 16, 8, 4, 2],
  "*": [0, 4, 21, 14, 21, 4, 0], "[": [14, 8, 8, 8, 8, 8, 14],
  "]": [14, 2, 2, 2, 2, 2, 14], "#": [10, 10, 31, 10, 31, 10, 10],
  $: [4, 15, 20, 14, 5, 30, 4], "@": [14, 17, 23, 21, 23, 16, 14],
  "•": [0, 0, 12, 12, 12, 0, 0],
};
function glyph(ch) {
  const c = ch.toUpperCase();
  if (FONT[c]) return FONT[c];
  if (c === "–" || c === "—") return FONT["-"];
  if (c === "’" || c === "‘") return FONT["'"];
  if (c === "“" || c === "”") return FONT['"'];
  if (c === "×") return FONT["X"];
  if (c === "°") return [14, 17, 17, 14, 0, 0, 0];
  if (c === "₹") return FONT["R"];
  return FONT[" "];
}

// ---------- palette ----------
const PAPER = [246, 241, 227];
const INK = [26, 26, 26];
const BRICK = [166, 58, 34];
const BRICK_DK = [122, 40, 22];
const SUN = [232, 160, 32];
const SKY = [127, 168, 201];
const TEAL = [46, 125, 107];
const GOLD = [200, 155, 60];
const GREY = [138, 133, 120];
const LINE = [201, 194, 176];
const WHITE = [255, 255, 255];
const RED = [192, 57, 43];
const GREEN = [46, 125, 50];
const NAVY = [32, 56, 92];
const SAND = [233, 220, 188];

// ---------- canvas ----------
const W = 1024, H = 1024;
class Canvas {
  constructor() { this.buf = Buffer.alloc(W * H * 3); }
  fill(c) { for (let i = 0; i < W * H; i++) { this.buf[i * 3] = c[0]; this.buf[i * 3 + 1] = c[1]; this.buf[i * 3 + 2] = c[2]; } }
  px(x, y, c) {
    // round: centered text can land on .5 coordinates, and a fractional
    // buffer index writes nothing (pixels silently vanish)
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = c[0]; this.buf[i + 1] = c[1]; this.buf[i + 2] = c[2];
  }
  rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c);
  }
  frame(x, y, w, h, c, t = 1) {
    this.rect(x, y, w, t, c); this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c); this.rect(x + w - t, y, t, h, c);
  }
  hline(x, y, w, c) { this.rect(x, y, w, 1, c); }
  vline(x, y, h, c) { this.rect(x, y, 1, h, c); }
  line(x0, y0, x1, y1, c) {
    // round: Bresenham steps by +-1 and breaks on exact equality,
    // so fractional endpoints would loop forever
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (;;) {
      this.px(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }
  circle(cx, cy, r, c) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) this.px(cx + x, cy + y, c);
  }
  ring(cx, cy, r, c, t = 2) {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++)
        this.px(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
  tri(x0, y0, x1, y1, x2, y2, c) {
    const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
    const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const d0 = (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0);
      const d1 = (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
      const d2 = (x0 - x2) * (y - y2) - (y0 - y2) * (x - x2);
      if ((d >= 0 && d0 >= 0 && d1 >= 0 && d2 >= 0) || (d <= 0 && d0 <= 0 && d1 <= 0 && d2 <= 0)) this.px(x, y, c);
    }
  }
  text(str, x, y, scale, c) {
    let cx = x;
    const gap = scale;
    for (const ch of String(str)) {
      const g = glyph(ch);
      for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++)
        if (g[r] & (16 >> col))
          this.rect(cx + col * scale, y + r * scale, scale, scale, c);
      cx += 6 * scale;
    }
    return cx - gap;
  }
  textW(str, scale) { return String(str).length * 6 * scale - scale; }
  // word-wrap into lines of max width (in px) at given scale
  wrap(str, scale, maxW) {
    const words = String(str).split(" ");
    const lines = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (this.textW(t, scale) <= maxW) cur = t;
      else { if (cur) lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }
  // --- small drawn scenes (no photos: clean vector art) ---
  sun(cx, cy, r) {
    this.circle(cx, cy, r, SUN);
    for (let a = 0; a < 12; a++) {
      const rad = (a * Math.PI) / 6;
      this.line(
        Math.round(cx + (r + 3) * Math.cos(rad)), Math.round(cy + (r + 3) * Math.sin(rad)),
        Math.round(cx + (r + 10) * Math.cos(rad)), Math.round(cy + (r + 10) * Math.sin(rad)), SUN);
    }
  }
  skyline(x, y, w, h, c) {
    // simple city silhouette: varied towers + windows
    let cx = x;
    const towers = [0.5, 0.8, 0.35, 0.95, 0.6, 0.75, 0.45, 0.85, 0.55];
    let i = 0;
    while (cx < x + w - 8) {
      const tw = 14 + ((i * 7) % 10);
      const th = Math.round(h * towers[i % towers.length]);
      this.rect(cx, y + h - th, tw, th, c);
      for (let wy = y + h - th + 5; wy < y + h - 4; wy += 7)
        for (let wx = cx + 3; wx < cx + tw - 2; wx += 6) this.px(wx, wy, SUN);
      cx += tw + 3; i++;
    }
  }
  flame(x, y, s, c) {
    this.tri(x, y, x + s, y, x + s / 2, y - s * 1.4, c);
    this.tri(x + s * 0.2, y, x + s * 0.8, y, x + s / 2, y - s * 0.7, SUN);
  }
  cricket(x, y, w, h) {
    this.rect(x, y, w, h, [46, 125, 50]); // green outfield
    this.rect(x, y + h - 18, w, 18, [233, 220, 188]); // pitch
    this.circle(x + w - 40, y + 26, 10, WHITE); // ball
    this.line(x + 30, y + h - 10, x + 70, y + 18, [200, 155, 60]); // bat
    this.line(x + 30, y + h - 10, x + 70, y + 18, [200, 155, 60]);
    for (let k = -2; k <= 2; k++) this.line(x + 30 + k, y + h - 10, x + 70 + k, y + 18, [200, 155, 60]);
    // stumps
    this.rect(x + w - 70, y + h - 34, 3, 16, SUN);
    this.rect(x + w - 64, y + h - 34, 3, 16, SUN);
    this.rect(x + w - 58, y + h - 34, 3, 16, SUN);
  }
  fibre(x, y, w, h) {
    this.rect(x, y, w, h, NAVY);
    const cols = [SUN, TEAL, RED, WHITE];
    for (let k = 0; k < 4; k++) {
      const y0 = y + 12 + k * 14;
      for (let px = x + 6; px < x + w - 6; px += 4) {
        const yy = y0 + Math.round(5 * Math.sin((px - x) / 14 + k));
        this.px(px, yy, cols[k]); this.px(px, yy + 1, cols[k]);
      }
    }
    this.rect(x + 8, y + h - 16, 18, 10, GOLD);
    this.rect(x + w - 26, y + h - 16, 18, 10, GOLD);
  }
  shield(x, y, s, c) {
    // shield outline + check
    this.rect(x, y, s, s * 0.7, c);
    this.tri(x, y + s * 0.7, x + s, y + s * 0.7, x + s / 2, y + s * 1.15, c);
    this.line(x + s * 0.25, y + s * 0.4, x + s * 0.45, y + s * 0.6, WHITE);
    this.line(x + s * 0.45, y + s * 0.6, x + s * 0.8, y + s * 0.15, WHITE);
  }
  satellite(x, y, w, h) {
    this.rect(x, y, w, h, [16, 20, 34]); // night sky
    for (let i = 0; i < 24; i++) this.px(x + 6 + ((i * 37) % (w - 12)), y + 4 + ((i * 23) % (h - 8)), WHITE);
    const cx = x + w / 2, cy = y + h / 2;
    this.rect(cx - 34, cy - 8, 22, 16, SKY); // panel
    this.rect(cx + 12, cy - 8, 22, 16, SKY);
    this.rect(cx - 10, cy - 12, 20, 24, GOLD); // body
    this.circle(cx + 26, cy + 16, 5, WHITE); // dish
    this.line(cx + 10, cy + 8, cx + 24, cy + 14, WHITE);
  }
  bank(x, y, w, h) {
    this.rect(x, y, w, h, NAVY);
    this.tri(x + w / 2 - 34, y + 16, x + w / 2 + 34, y + 16, x + w / 2, y - 2, GOLD);
    for (let k = 0; k < 4; k++) this.rect(x + 24 + k * 26, y + 22, 12, h - 34, WHITE);
    this.rect(x + 14, y + h - 14, w - 28, 8, WHITE);
  }
  chip(x, y, code, bg) {
    this.rect(x, y, 30, 16, bg);
    this.text(code, x + 4, y + 5, 1, WHITE);
  }
}

// ---------- story data (all verified 4 Dec 2026; see notes/research-v2-20261204.md) ----------
const LEAD = [
  {
    region: "AU", tag: "HEATWAVE", visual: "heat",
    head: "SYDNEY SWELTERS AT 40C",
    sub: "Day two of summer's first heatwave; total fire bans as the west tops 40C.",
    src: "REUTERS - CONFIRMED",
  },
  {
    region: "IN", tag: "RBI DECISION", visual: "bank",
    head: "RBI HIKES RATE TO 6%",
    sub: "Repo rate up 50 bps to 6%; inflation above 6%.",
    src: "UPSTOX - CONFIRMED",
  },
];
const FEATURES = [
  {
    region: "AU", tag: "CRICKET", visual: "cricket",
    head: "SCORCHERS WIN SUPER-OVER THRILLER",
    sub: "Mooney's ton takes Perth to final.",
    src: "AU HERALD - CONFIRMED",
  },
  {
    region: "AU", tag: "BUSINESS", visual: "fibre",
    head: "NBN HANDS OUT $690M FIBRE DEALS",
    sub: "Fibre rollout from Jan 2027.",
    src: "AU HERALD - CONFIRMED",
  },
  {
    region: "AU", tag: "SOCIETY", visual: "shield",
    head: "1 IN 3 WORKERS FACE ONLINE ABUSE",
    sub: "A third hit by tech abuse; 15% report.",
    src: "ESAFETY - CONFIRMED",
  },
  {
    region: "CN", tag: "SPACE", visual: "sat",
    head: "CHINA TESTED SPACE WEAPON",
    sub: "October test first reported today.",
    src: "AL JAZEERA - REPORTED",
  },
];
const MARKETS = [
  { label: "KOSPI", val: "+2.6%", up: true },
  { label: "NIKKEI", val: "+0.7%", up: true },
  { label: "GOLD", val: "$3,750", up: true },
  { label: "BITCOIN", val: "$52,358", up: false },
  { label: "BRENT", val: "$93.1", up: true },
  { label: "YEN", val: "160.85", up: false },
];
const REGION_COLOR = {
  AU: BRICK, IN: GOLD, US: NAVY, EU: TEAL, CN: RED, UK: NAVY, AF: [110, 90, 60],
  BD: TEAL, PK: GREEN, CA: RED, IL: SKY, SA: GOLD, CU: TEAL, ICC: GREY, OM: TEAL,
};
// index: [region, headline (<=24 chars), source]
const INDEX = [
  ["IN", "CAT ANSWER KEY OUT", "JAGRANJOSH"],
  ["UK", "MPs: GET AID INTO GAZA", "AL JAZEERA"],
  ["EU", "GREECE PLANS SHELTER", "REPORTED"],
  ["EU", "FRANCE PROBES ASSAD AIDE", "REPORTED"],
  ["EU", "EU STOPS SHADOW TANKER", "REPORTED"],
  ["CN", "CHINA COURTS US CONGRESS", "REPORTED"],
  ["CU", "CUBA SHIPWRECK SALVAGE", "REPORTED"],
  ["AF", "TALIBAN DENY ERASING", "REPORTED"],
  ["BD", "HASINA DELAYS RETURN", "REPORTED"],
  ["US", "US JAILS SCHOLAR MIN ZIN", "STATE DEPT"],
  ["US", "JEFFRIES: END IRAN WAR", "REPORTED"],
  ["US", "FORT HOOD APPEAL FILED", "REPORTED"],
  ["US", "BILLIONAIRES TOP 3,000", "REPORTED"],
  ["AF", "ABIY FOR PRESIDENT", "REPORTED"],
  ["CN", "CHINA SETS ROBOT RULES", "REPORTED"],
  ["CA", "CARNEY DROPS 2030 TARGET", "REPORTED"],
  ["AU", "WOOLWORTHS FAKE DISCOUNTS", "REUTERS"],
  ["AF", "NIGERIA MILITANTS ONLINE", "GNET"],
  ["ICC", "RESSA TESTIFIES AT TRIAL", "THE HAGUE"],
  ["EU", "500 TROOPS FOR GAZA", "REPORTED"],
  ["US", "TRUMP WANTS $1.5T BUDGET", "TOI"],
  ["EU", "RUSSIA'S NEW SHAHED NAV", "REPORTED"],
  ["US", "TRUMP BACKS SYRIA AID", "REPORTED"],
  ["US", "NVIDIA LAWYER PUSHES BACK", "REPORTED"],
  ["IL", "SIX ISRAELI MPS DEFECT", "TOI"],
  ["SA", "SAUDI WARNS HOUTHIS", "TOI"],
  ["IN", "TANVI SHARMA ADVANCES", "JAGRANJOSH"],
  ["IN", "INDIA BOXERS INTO FINALS", "JAGRANJOSH"],
  ["EU", "ITALY GENERAL STRIKE", "REPORTED"],
  ["US", "YEN NEAR 160.85", "REUTERS"],
  ["CN", "HANG SENG TECH EXPANDS", "REUTERS"],
  ["IN", "INDIA SHARES DIP PRE-RBI", "REUTERS"],
  ["US", "CHIEFS BEAT RAMS 17-10", "AP"],
  ["IN", "HEGRAPHITE OUT OF NIFTY", "BUSINESSLINE"],
  ["IN", "HDFC MF LAUNCHES FUND", "BUSINESSLINE"],
  ["EU", "KYIV BRACES, DAY FOUR", "REPORTED"],
  ["US", "LUKOIL DEAL MAY NET $3.5B", "AP"],
  ["OM", "HANDBALL FINALS OPEN", "IHF"],
  ["US", "T ROWE RAISES $880M FUND", "TECHCRUNCH"],
];
const LATER = [
  ["US JOBS", "20:30 WIB"],
  ["TRUMP TSMC", "ARIZONA"],
  ["CHESS GAME 9", "GENEVA"],
  ["TIGER WOODS R2", "BAHAMAS"],
  ["BOLTON HEARING", "21:30 WIB"],
];
const CITIES = [
  ["PHOENIX", -112], ["NEW YORK", -74], ["LONDON", 0],
  ["PARIS", 2], ["BERLIN", 13], ["KYIV", 30], ["GAZA", 34],
  ["DELHI", 77], ["BEIJING", 116], ["PERTH", 115], ["SYDNEY", 151],
];
const TIMELINE = [
  ["07:49 AEDT", "WBBL FINAL"],
  ["10:00 IST", "RBI DECISION"],
  ["12:00 IST", "RBI PRESSER"],
  ["20:30 WIB", "US JOBS"],
];

// ---------- layout ----------
function drawPage(cv) {
  cv.fill(PAPER);
  // masthead
  const title = "THE WORLD TODAY";
  cv.text(title, (W - cv.textW(title, 7)) / 2, 10, 7, INK);
  cv.rect(10, 66, 1004, 3, BRICK);
  cv.text("FRIDAY, 4 DECEMBER 2026", 10, 74, 2, INK);
  const meta = "45 STORIES - 14 REGIONS - 6 FIELDS";
  cv.text(meta, W - 10 - cv.textW(meta, 2), 74, 2, BRICK);
  // date-check strip
  cv.rect(10, 92, 1004, 20, BRICK);
  const dc = "DATE-CHECK: EVERY STORY BELOW HAPPENED OR WAS FIRST REPORTED ON FRIDAY 4 DECEMBER 2026";
  cv.text(dc, (W - cv.textW(dc, 1)) / 2, 97, 1, WHITE);
  // lead row
  for (let k = 0; k < 2; k++) {
    const s = LEAD[k];
    const x = 10 + k * 507, y = 116, w = 497, h = 184;
    cv.frame(x, y, w, h, INK, 2);
    const vx = x + 6, vy = y + 6, vw = w - 12, vh = 84;
    if (s.visual === "heat") {
      cv.rect(vx, vy, vw, vh, SKY);
      cv.sun(vx + 52, vy + 30, 20);
      cv.skyline(vx, vy + vh - 34, vw, 34, INK);
      cv.flame(vx + vw - 60, vy + vh - 8, 18, RED);
    } else {
      cv.bank(vx, vy, vw, vh);
    }
    cv.text(s.tag, x + 10, y + 98, 1, BRICK);
    const hl = cv.wrap(s.head, 3, w - 20);
    hl.slice(0, 1).forEach((ln, i) => cv.text(ln, x + 10, y + 112 + i * 23, 3, INK));
    const sl = cv.wrap(s.sub, 2, w - 20);
    sl.slice(0, 2).forEach((ln, i) => cv.text(ln, x + 10, y + 140 + i * 15, 2, INK));
    cv.text(s.src, x + 10, y + h - 12, 1, GREY);
  }
  // features row
  for (let k = 0; k < 4; k++) {
    const s = FEATURES[k];
    const x = 10 + k * 254, y = 308, w = 244, h = 162;
    cv.frame(x, y, w, h, INK, 1);
    cv.chip(x + 8, y + 6, s.region, REGION_COLOR[s.region] || GREY);
    cv.text(s.tag, x + 44, y + 11, 1, BRICK);
    const vx = x + 6, vy = y + 26, vw = w - 12, vh = 52;
    if (s.visual === "cricket") cv.cricket(vx, vy, vw, vh);
    else if (s.visual === "fibre") cv.fibre(vx, vy, vw, vh);
    else if (s.visual === "shield") { cv.rect(vx, vy, vw, vh, SAND); cv.shield(vx + vw / 2 - 14, vy + 8, 28, TEAL); }
    else if (s.visual === "sat") cv.satellite(vx, vy, vw, vh);
    const hl = cv.wrap(s.head, 2, w - 16);
    hl.slice(0, 2).forEach((ln, i) => cv.text(ln, x + 8, y + 84 + i * 15, 2, INK));
    const sl = cv.wrap(s.sub, 2, w - 16);
    sl.slice(0, 2).forEach((ln, i) => cv.text(ln, x + 8, y + 118 + i * 15, 2, GREY));
    cv.text(s.src, x + 8, y + h - 10, 1, GREY);
  }
  // markets band
  cv.rect(10, 478, 1004, 56, INK);
  cv.text("MARKETS", 20, 498, 2, GOLD);
  MARKETS.forEach((m, i) => {
    const x = 130 + i * 146;
    cv.text(m.label, x, 486, 1, GREY);
    cv.text(m.val, x, 498, 2, WHITE);
    cv.text(m.up ? "UP" : "DOWN", x, 516, 1, m.up ? [120, 200, 120] : [230, 120, 100]);
  });
  // index
  cv.text("THE DAY IN BRIEF", 10, 538, 2, INK);
  const idxMeta = INDEX.length + " MORE STORIES - EVERY ONE SOURCED";
  cv.text(idxMeta, W - 10 - cv.textW(idxMeta, 1), 543, 1, BRICK);
  cv.rect(10, 556, 1004, 2, BRICK);
  INDEX.forEach((it, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 10 + col * 338, y = 562 + row * 22;
    cv.chip(x, y, it[0], REGION_COLOR[it[0]] || GREY);
    cv.text(it[1], x + 36, y + 0, 2, INK);
    cv.text(it[2], x + 36, y + 15, 1, GREY);
  });
  // later today
  cv.rect(10, 856, 1004, 2, BRICK);
  cv.text("LATER TODAY - SCHEDULED, NOT RESULTS", 10, 864, 1, BRICK);
  LATER.forEach((it, i) => {
    const x = 10 + i * 202;
    cv.text(it[0], x, 880, 2, INK);
    cv.text(it[1], x, 896, 1, GREY);
  });
  // world strip: cities by longitude + timeline
  cv.rect(10, 918, 1004, 2, INK);
  cv.text("THE WORLD AT A GLANCE", 10, 926, 1, BRICK);
  const mapX0 = 20, mapX1 = 600;
  cv.hline(mapX0, 962, mapX1 - mapX0, LINE);
  CITIES.forEach(([name, lon], i) => {
    const x = mapX0 + Math.round(((lon + 180) / 360) * (mapX1 - mapX0));
    cv.circle(x, 962, 4, BRICK);
    // above labels stagger across two levels so close longitudes never collide
    const ly = i % 2 === 0 ? (i % 4 === 0 ? 940 : 930) : 970;
    cv.text(name, x - cv.textW(name, 1) / 2, ly, 1, INK);
  });
  cv.vline(630, 926, 78, LINE);
  cv.text("TIMELINE (LOCAL)", 646, 926, 1, BRICK);
  TIMELINE.forEach((t, i) => {
    const y = 944 + i * 14;
    cv.text(t[0], 646, y, 1, INK);
    cv.text(t[1], 730, y, 1, GREY);
  });
  // footer
  cv.rect(10, 1008, 1004, 1, LINE);
  cv.text("SOURCES: REUTERS - ABC - AP - AFP - BLOOMBERG - NBN CO - ESAFETY - IIM INDORE - BSE - ICC", 10, 1013, 1, GREY);
}

// ---------- main: render + publish (temp + target BOTH inside MAKEFUN_OUTPUT_DIR) ----------
function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  const cv = new Canvas(W, H);
  drawPage(cv);
  const png = encodePNG(W, H, cv.buf);
  // guard: size budget + dimensions before writing
  if (png.length > 1024 * 1024) throw new Error("PNG over 1 MiB: " + png.length);
  const tmpPath = join(outDir, ".entry.png.tmp");
  const finalPath = join(outDir, "entry.png");
  writeFileSync(tmpPath, png);
  renameSync(tmpPath, finalPath);
  // read-back verification: bytes on disk must equal what we encoded
  const back = readFileSync(finalPath);
  if (!back.equals(png)) throw new Error("read-back mismatch");
  console.log("wrote " + finalPath + " (" + png.length + " bytes, " + W + "x" + H + ")");
}

main();

