import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const CARDS_DIR = path.join(__dirname, "cards");
const README_PATH = path.join(ROOT_DIR, "README.md");
const DATA_PATH = path.join(__dirname, "data", "github.json");

const PORT = Number(process.env.PORT ?? 4173);

async function buildPreviewHtml() {
  const readme = await fs.readFile(README_PATH, "utf8");
  let usingSample = true;
  try {
    await fs.access(DATA_PATH);
    usingSample = false;
  } catch {
    usingSample = true;
  }

  // Transform <picture> blocks into explicit light and dark HTML snippets for preview
  const toModeHtml = (mode) =>
    readme.replace(/<picture>[\s\S]*?<\/picture>/g, (block) => {
      const srcRe = new RegExp(`<source[^>]*prefers-color-scheme:\\s*${mode}[^>]*srcset="([^"]+)"`);
      const imgRe = /<img\b([^>]*)>/;
      const srcMatch = block.match(srcRe);
      const imgMatch = block.match(imgRe);
      if (!srcMatch || !imgMatch) return block;
      const cleanSrc = srcMatch[1].replace(/^\.\//, "/");
      const updatedImg = `<img${imgMatch[1].replace(/src="[^"]+"/, `src="${cleanSrc}"`)}>`;
      return updatedImg;
    });

  const lightBody = toModeHtml("light");
  const darkBody = toModeHtml("dark");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>dasunjlk — GitHub Profile README Preview</title>
  <style>
    :root {
      color-scheme: light dark;
      --ui-bg: #f6f8fa;
      --ui-card: #ffffff;
      --ui-border: #d0d7de;
      --ui-text: #1f2328;
      --ui-muted: #656d76;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 48px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #ece8e4;
      color: var(--ui-text);
    }
    .toolbar {
      max-width: 1840px;
      margin: 0 auto 20px;
      padding: 14px 20px;
      border-radius: 12px;
      background: #ffffff;
      border: 1px solid #d8d1ca;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
    }
    .toolbar h1 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }
    .meta {
      display: flex;
      gap: 10px;
      align-items: center;
      flex-wrap: wrap;
      font-size: 13px;
      color: var(--ui-muted);
    }
    .pill {
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid #d8d1ca;
      background: #fbf3ec;
      color: #1e0b0c;
      font-weight: 600;
      font-size: 12px;
    }
    .btns {
      display: flex;
      gap: 8px;
    }
    button {
      border: 1px solid #d0d7de;
      background: #f6f8fa;
      color: #1f2328;
      padding: 6px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
    }
    button.active {
      background: #1e0b0c;
      color: #fbf3ec;
      border-color: #1e0b0c;
    }
    .grid {
      max-width: 1840px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 896px), 1fr));
      gap: 24px;
      align-items: start;
    }
    .grid.single {
      grid-template-columns: minmax(min(100%, 896px), 896px);
      justify-content: center;
    }
    .gh-frame {
      width: 100%;
      max-width: 896px;
      margin: 0 auto;
      border-radius: 8px;
      overflow: hidden;
    }
    .gh-frame.light {
      background: #ffffff;
      border: 1px solid #d0d7de;
      color: #1f2328;
    }
    .gh-frame.dark {
      background: #0d1117;
      border: 1px solid #30363d;
      color: #e6edf3;
    }
    .gh-header {
      padding: 10px 16px;
      font-size: 12px;
      font-weight: 600;
      border-bottom: 1px solid;
      display: flex;
      justify-content: space-between;
    }
    .gh-frame.light .gh-header {
      background: #f6f8fa;
      border-color: #d0d7de;
      color: #1f2328;
    }
    .gh-frame.dark .gh-header {
      background: #161b22;
      border-color: #30363d;
      color: #e6edf3;
    }
    .gh-readme {
      padding: 24px 32px;
    }
    .gh-readme p {
      margin: 0 0 12px;
      line-height: 1.4;
    }
    .gh-readme p:last-child {
      margin-bottom: 0;
    }
    .gh-readme img {
      display: inline-block;
      vertical-align: top;
      max-width: 100%;
      height: auto;
    }
    .gh-readme a {
      text-decoration: none;
    }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <h1>dasunjlk / README.md — GitHub Width Preview (896px)</h1>
    </div>
    <div class="meta">
      <span class="pill">${usingSample ? "Using Sample Data" : "Using Live GitHub Data"}</span>
      <div class="btns">
        <button id="btn-both" class="active" onclick="setMode('both')">Side-by-Side</button>
        <button id="btn-light" onclick="setMode('light')">Light Only</button>
        <button id="btn-dark" onclick="setMode('dark')">Dark Only</button>
      </div>
    </div>
  </div>
  <div id="preview-grid" class="grid">
    <section id="frame-light" class="gh-frame light">
      <div class="gh-header">
        <span>dasunjlk / README.md</span>
        <span>GitHub Light Theme</span>
      </div>
      <div class="gh-readme">${lightBody}</div>
    </section>
    <section id="frame-dark" class="gh-frame dark">
      <div class="gh-header">
        <span>dasunjlk / README.md</span>
        <span>GitHub Dark Theme</span>
      </div>
      <div class="gh-readme">${darkBody}</div>
    </section>
  </div>
  <script>
    function setMode(mode) {
      const grid = document.getElementById('preview-grid');
      const light = document.getElementById('frame-light');
      const dark = document.getElementById('frame-dark');
      for (const id of ['btn-both', 'btn-light', 'btn-dark']) {
        document.getElementById(id).classList.remove('active');
      }
      document.getElementById('btn-' + mode).classList.add('active');
      if (mode === 'both') {
        grid.classList.remove('single');
        light.classList.remove('hidden');
        dark.classList.remove('hidden');
      } else if (mode === 'light') {
        grid.classList.add('single');
        light.classList.remove('hidden');
        dark.classList.add('hidden');
      } else {
        grid.classList.add('single');
        light.classList.add('hidden');
        dark.classList.remove('hidden');
      }
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const reqPath = (req.url ?? "/").split("?")[0];

  try {
    if (reqPath === "/" || reqPath === "/index.html") {
      const html = await buildPreviewHtml();
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    if (reqPath.startsWith("/profile/cards/") && reqPath.endsWith(".svg")) {
      const fileName = path.basename(reqPath);
      const filePath = path.join(CARDS_DIR, fileName);
      const svg = await fs.readFile(filePath, "utf8");
      res.writeHead(200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(svg);
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Error: ${err.message}`);
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Profile README preview running at http://127.0.0.1:${PORT}/`);
});
