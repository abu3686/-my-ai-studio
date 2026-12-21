const $ = id => document.getElementById(id);
const tabs = document.querySelectorAll("[data-mode]");
let mode = "image", upload = null;
const results = { image: null, video: null }; // each: {blob, url}

function setStageShape() {
  const [w, h] = SIZES[$("ratio").value];
  $("stage").style.aspectRatio = `${w}/${h}`;
}

function showResult() {
  const r = results[mode];
  $("stage").querySelector("img,video")?.remove();
  $("empty").hidden = !!r;
  $("empty").textContent = `Your ${mode} will appear here.`;
  $("download").disabled = !r;
  if (!r) return;
  const el = document.createElement(mode === "image" ? "img" : "video");
  el.src = r.url;
  if (mode === "image") el.alt = "Generated image";
  else Object.assign(el, { controls: true, loop: true, muted: true, autoplay: true, playsInline: true });
  $("stage").append(el);
}

tabs.forEach(tab => tab.onclick = () => {
  mode = tab.dataset.mode;
  tabs.forEach(t => t.setAttribute("aria-selected", t === tab));
  $("heading").textContent = `AI ${mode === "image" ? "Image" : "Video"} Generation`;
  $("generate").textContent = `Generate ${mode}`;
  $("status").textContent = "";
  showResult();
});

$("ratio").onchange = setStageShape;

function clearUpload() {
  upload = null;
  $("file").value = "";
  $("thumbWrap").hidden = true;
}
$("remove").onclick = clearUpload;

$("file").onchange = e => {
  const file = e.target.files[0];
  if (!file) return clearUpload();
  if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
    clearUpload();
    $("status").textContent = "Choose an image smaller than 8 MB.";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    upload = reader.result;
    $("thumb").src = upload;
    $("thumbWrap").hidden = false;
  };
  reader.readAsDataURL(file);
};

function setBusy(busy) {
  $("generate").disabled = busy;
  tabs.forEach(t => t.disabled = busy);
  $("stage").classList.toggle("busy", busy);
}

$("generate").onclick = async () => {
  const prompt = $("prompt").value.trim();
  if (!prompt) {
    $("status").textContent = "Type a prompt first.";
    $("prompt").focus();
    return;
  }
  setBusy(true);
  $("status").textContent = `Generating ${mode}. Keep this page open.`;
  try {
    const blob = await generate(mode, { prompt, image: upload, ratio: $("ratio").value });
    if (results[mode]) URL.revokeObjectURL(results[mode].url);
    results[mode] = { blob, url: URL.createObjectURL(blob) };
    showResult();
    $("status").textContent = "Done. Tap Download to save it.";
  } catch (err) {
    $("status").textContent = "Generation failed: " + err.message;
  } finally {
    setBusy(false);
  }
};

$("download").onclick = () => {
  const { blob, url } = results[mode];
  const ext = (blob.type.split("/")[1] || "bin").split(";")[0];
  const a = document.createElement("a");
  a.href = url;
  a.download = `ai-${mode}-${Date.now()}.${ext}`;
  a.click();
};
