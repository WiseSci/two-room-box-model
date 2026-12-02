// Records the widescreen walkthrough video of the lab: media/two-room-box-model-demo.mp4 (1920x1080, silent).
// Run from this folder: npm install, then node record-demo.js
// Needs Google Chrome in /Applications and ffmpeg on the PATH.
// Uses a page.screenshot loop: Chrome's screencast returned a cropped surface in headless mode.
const { chromium } = require("playwright-core");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const URL = "file://" + path.join(ROOT, "two-room-box-model.html") + "#plan";
const OUT = path.join(__dirname, "out", "frames");
const MP4 = path.join(ROOT, "media", "two-room-box-model-demo.mp4");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const OVERLAY_CSS = `
#demo-cap { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); width: max-content; max-width: min(980px, calc(100vw - 32px));
  z-index: 99990; padding: 12px 22px; border-radius: 12px; background: rgba(255,255,255,.97); border: 2px solid #1f4fae; color: #17202c;
  font: 700 22px/1.3 "Atkinson Hyperlegible", sans-serif; box-shadow: 0 6px 20px rgba(0,0,0,.18); opacity: 0; transition: opacity .25s; text-align: center; }
#demo-cursor { position: fixed; left: 0; top: 0; z-index: 99999; width: 26px; height: 26px; pointer-events: none;
  transform: translate(1100px, 560px); transition: transform .65s cubic-bezier(.3,.7,.3,1); }
#demo-ring { position: fixed; left: 0; top: 0; z-index: 99998; width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: 50%;
  border: 3px solid #1f4fae; opacity: 0; pointer-events: none; }
#demo-ring.go { animation: ring .5s ease-out; }
@keyframes ring { from { opacity: .9; transform: var(--at) scale(.4); } to { opacity: 0; transform: var(--at) scale(1.6); } }
`;

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  const page = await context.newPage();
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: OVERLAY_CSS });
  await page.evaluate(() => {
    const cap = document.createElement("div"); cap.id = "demo-cap"; document.body.appendChild(cap);
    const ring = document.createElement("div"); ring.id = "demo-ring"; document.body.appendChild(ring);
    const cur = document.createElement("div"); cur.id = "demo-cursor";
    cur.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.6 L12 14 L19 14 Z" fill="#ffffff" stroke="#17202c" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(cur);
    const at = el => { const r = el.getBoundingClientRect(); return [r.left + Math.min(r.width / 2, 60), r.top + r.height / 2]; };
    window.__d = {
      cap(t) { cap.style.opacity = 0; setTimeout(() => { cap.textContent = t; cap.style.opacity = t ? 1 : 0; }, 260); },
      point(sel) { const [x, y] = at(document.querySelector(sel)); cur.style.transform = `translate(${x - 4}px, ${y - 2}px)`; },
      tap(sel) {
        const el = document.querySelector(sel); const [x, y] = at(el);
        ring.style.setProperty("--at", `translate(${x}px, ${y}px)`);
        ring.classList.remove("go"); void ring.offsetWidth; ring.classList.add("go");
        el.click();
      },
      scrollTo(sel, block) { document.querySelector(sel).scrollIntoView({ behavior: "smooth", block: block || "center" }); },
      slide(sel, v) { const el = document.querySelector(sel); el.value = String(v); el.dispatchEvent(new Event("input", { bubbles: true })); }
    };
  });

  // Capture loop with wall-clock timestamps.
  const frames = [];
  let capturing = true;
  const loop = (async () => {
    while (capturing) {
      const t = Date.now() / 1000;
      try {
        const buf = await page.screenshot({ type: "jpeg", quality: 90, animations: "allow", caret: "initial", scale: "device" });
        const name = `f${String(frames.length).padStart(5, "0")}.jpg`;
        fs.writeFileSync(path.join(OUT, name), buf);
        frames.push({ name, t });
      } catch (e) { if (capturing) console.error("capture", e.message); }
    }
  })();

  const d = (fn, ...a) => page.evaluate(([fn, a]) => window.__d[fn](...a), [fn, a]);
  const click = async (sel, wait = 900) => { await d("point", sel); await sleep(750); await d("tap", sel); await sleep(wait); };
  const scroll = async (sel, block, wait = 900) => { await d("scrollTo", sel, block); await sleep(wait); };

  // Lesson 1, Day 1: standards, then plan a scale model
  await sleep(600);
  await d("cap", "Lesson 1, Day 1: plan a scale model of the scene in the video");
  await sleep(1400);
  await click("#screen-plan .std summary", 600);
  await d("cap", "Each day lists its standards");
  await sleep(3200);
  await scroll("#screen-plan .planner", "start", 1000);
  await d("cap", "Pick what stands in for each part, or leave it out");
  await click('[data-thing="figure"]', 1000);      // the music student
  await click('[data-vp="music"] .vp-out', 1000);  // leave the music out
  await click('[data-thing="shoebox"]', 900);      // the student's room
  await click('[data-vp="furniture"] .vp-out', 900);
  await click('[data-thing="film"]', 900);         // the mirror-window
  await click('[data-thing="flashlight"]', 900);   // the lights
  await scroll(".myplan", "center", 2400);

  // Lesson 1, Day 2: match the box model to the video, then look inside
  await scroll(".top", "start", 600);
  await click("#nav-look", 700);
  await d("cap", "Day 2: match the box model to the video");
  await sleep(800);
  await click("#screen-look .map-details summary", 500);
  await scroll("#screen-look .map-details", "start", 3800);
  await d("cap", "Then open the flap and look into each room");
  await scroll("#frame", "center", 900);
  await click("#open-flap", 2400);
  await click("#tab-B", 600);
  await click("#open-flap", 2400);

  // Lesson 2: film out of the box, then swap the light
  await scroll(".top", "start", 600);
  await click("#nav-l2", 700);
  await d("cap", "Lesson 2: look at the film out of the box. Flip it over.");
  await scroll(".film-frame", "center", 1200);
  await click("#flip-film", 1800);
  await d("cap", "Then swap the light between the rooms");
  await scroll('#screen-l2 .bench', "start", 900);
  await click('input[name="l2-A"][value="0"]', 600);
  await click('input[name="l2-B"][value="1"]', 800);
  await click("#open-flap", 2400);

  // Lesson 8: brightness and glass
  await scroll(".top", "start", 600);
  await click("#nav-l8", 700);
  await d("cap", "Lesson 8: dim each room, then try glass");
  await scroll('#screen-l8 .bench', "start", 900);
  await d("point", "#l8-B"); await sleep(700);
  for (const v of [1, 2]) { await d("slide", "#l8-B", v); await sleep(600); }
  await click('input[name="l8-mat"][value="glass"]', 900);
  await click("#open-flap", 2800);

  capturing = false;
  await loop;
  await browser.close();

  // ffmpeg concat list using the real frame timings, then a 30 fps H.264 MP4
  let list = "";
  for (let i = 0; i < frames.length; i++) {
    const dur = i + 1 < frames.length ? Math.max(0.001, frames[i + 1].t - frames[i].t) : 0.5;
    list += `file '${frames[i].name}'\nduration ${dur.toFixed(4)}\n`;
  }
  list += `file '${frames[frames.length - 1].name}'\n`;
  fs.writeFileSync(path.join(OUT, "list.txt"), list);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "list.txt",
    "-vf", "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "20",
    "-profile:v", "high", "-movflags", "+faststart", MP4], { cwd: OUT, stdio: "inherit" });
  console.log(`frames: ${frames.length}, seconds: ${(frames[frames.length - 1].t - frames[0].t).toFixed(1)}, wrote ${MP4}`);
})().catch(e => { console.error(e); process.exit(1); });
