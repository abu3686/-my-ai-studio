// All AI communication lives here. generate() always resolves to a Blob.
const SIZES = { "1:1": [768, 768], "9:16": [576, 1024], "16:9": [1024, 576] };

async function generate(mode, { prompt, image, ratio }) {
  const url = mode === "image" ? CONFIG.imageEndpoint : CONFIG.videoEndpoint;
  const [width, height] = SIZES[ratio];
  if (!url) return mode === "image" ? demoImage(prompt, image, width, height)
                                    : demoVideo(prompt, image, width, height);

  const signal = AbortSignal.timeout(CONFIG.timeoutMs);
  let res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, image, width, height }),
    signal
  });
  if (!res.ok) throw new Error("Server returned error " + res.status);

  // Server may send the file itself, or JSON like {"url": "..."}
  if ((res.headers.get("content-type") || "").includes("application/json")) {
    const data = await res.json();
    if (!data.url) throw new Error("Server reply has no url field");
    res = await fetch(data.url, { signal });
    if (!res.ok) throw new Error("Could not fetch the result file");
  }
  return res.blob();
}

/* ---- Demo mode: draws placeholders in the browser, no AI involved ---- */
function loadImage(src) {
  return new Promise((resolve, reject) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That image could not be read"));
    img.src = src;
  });
}

function drawFrame(ctx, w, h, img, prompt, t) {
  if (img) {
    const s = Math.max(w / img.width, h / img.height) * (1 + t * 0.15);
    ctx.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `hsl(${220 + t * 80},80%,45%)`);
    g.addColorStop(1, `hsl(${320 + t * 80},75%,60%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.fillRect(0, h - 90, w, 90);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("Demo preview (not AI)", w / 2, h - 52);
  ctx.font = "20px sans-serif";
  ctx.fillText(prompt.slice(0, 50), w / 2, h - 20, w - 24);
}

function makeCanvas(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

async function demoImage(prompt, src, w, h) {
  const img = await loadImage(src);
  const c = makeCanvas(w, h);
  drawFrame(c.getContext("2d"), w, h, img, prompt, 0);
  return new Promise(resolve => c.toBlob(resolve, "image/png"));
}

async function demoVideo(prompt, src, w, h) {
  const c = makeCanvas(w, h);
  if (!window.MediaRecorder || !c.captureStream) throw new Error("This browser cannot record the demo video. Try Chrome.");
  const img = await loadImage(src);
  const ctx = c.getContext("2d");
  drawFrame(ctx, w, h, img, prompt, 0);
  const recorder = new MediaRecorder(c.captureStream(30));
  const chunks = [];
  recorder.ondataavailable = e => chunks.push(e.data);
  const done = new Promise(resolve => recorder.onstop = () =>
    resolve(new Blob(chunks, { type: recorder.mimeType })));
  recorder.start();
  const start = performance.now();
  (function tick(now) {
    const t = Math.min(Math.max((now - start) / 3000, 0), 1);
    drawFrame(ctx, w, h, img, prompt, t);
    t < 1 ? requestAnimationFrame(tick) : recorder.stop();
  })(start);
  return done;
}
