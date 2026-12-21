# AI Studio

Image and video generator front end. It starts in **demo mode**: it makes placeholder
images and 3-second videos in your browser so you can test everything. No AI is used yet.

## Files
    index.html      page layout
    css/style.css   design (light and dark)
    js/config.js    your API addresses
    js/api.js       API calls and demo mode
    js/app.js       buttons, tabs, upload, download

## Run it
**Computer:** unzip, then in the folder run `python -m http.server 8000`
and open http://localhost:8000

**Android:** unzip, then open the folder in a code editor app with live preview
(for example Acode). Opening index.html straight from the file manager may not load CSS/JS.

**Put it online (free tiers):** upload the folder to GitHub Pages, Netlify or Cloudflare Pages.

## Connect real AI
Set `imageEndpoint` / `videoEndpoint` in js/config.js to your own backend.

Request (POST, JSON):

    { "prompt": "text", "image": "data:image/...;base64,..." or null,
      "width": 768, "height": 768 }

Response: either the image/video file itself, or `{ "url": "https://..." }`.
The backend (and any file URL) must allow your site through CORS.

Your backend translates this request into the provider's format. Options:
- Open-source image models: FLUX.1 schnell, Stable Diffusion XL.
- Open-source video models: Wan, LTX-Video.
- Run them yourself with ComfyUI (needs a capable GPU, not a phone), or use a hosted
  service. Free limits and terms change often, so check them first.

If generation takes minutes, have the backend wait for the job to finish before replying.
Some hosts cut long requests; then you need job polling in js/api.js.

## Before going public
Keep API keys on the server only. Add rate limits, file size checks and content moderation.
