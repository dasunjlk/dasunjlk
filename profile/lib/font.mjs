import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..", "..");
const FONT_DIR = path.join(ROOT_DIR, "node_modules", "@fontsource", "jetbrains-mono", "files");

let regularFontPromise = null;
let boldFontPromise = null;

async function getFontBuffer(weight) {
  if (weight === 700) {
    boldFontPromise ??= fs.readFile(path.join(FONT_DIR, "jetbrains-mono-latin-700-normal.woff2"));
    return boldFontPromise;
  }
  regularFontPromise ??= fs.readFile(path.join(FONT_DIR, "jetbrains-mono-latin-400-normal.woff2"));
  return regularFontPromise;
}

function unescapeXmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/**
 * Extracts exact characters used inside <text>...</text> elements, grouped by weight.
 * Any text with font-weight="700" or class="card-title" goes to 700; everything else to 400.
 */
export function extractCharsByWeight(svgBody) {
  const regularChars = new Set([" "]);
  const boldChars = new Set([" "]);

  const isBoldAttr = (attrs) =>
    /font-weight\s*=\s*["']?(?:700|bold)\b/i.test(attrs) ||
    /class\s*=\s*["'][^"']*\bcard-title\b/i.test(attrs);

  const textTagRe = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
  let match;
  while ((match = textTagRe.exec(svgBody)) !== null) {
    const textAttrs = match[1];
    const inner = match[2];
    const textBold = isBoldAttr(textAttrs);

    // Handle nested <tspan> elements separately in case they override weight
    const tspanRe = /<tspan\b([^>]*)>([\s\S]*?)<\/tspan>/g;
    let lastIndex = 0;
    let tMatch;
    while ((tMatch = tspanRe.exec(inner)) !== null) {
      const before = unescapeXmlEntities(inner.slice(lastIndex, tMatch.index).replace(/<[^>]+>/g, ""));
      const targetBefore = textBold ? boldChars : regularChars;
      for (const ch of before) targetBefore.add(ch);

      const tspanBold = /font-weight\s*=/.test(tMatch[1]) ? isBoldAttr(tMatch[1]) : textBold;
      const tspanText = unescapeXmlEntities(tMatch[2].replace(/<[^>]+>/g, ""));
      const targetSpan = tspanBold ? boldChars : regularChars;
      for (const ch of tspanText) targetSpan.add(ch);

      lastIndex = tspanRe.lastIndex;
    }

    const tail = unescapeXmlEntities(inner.slice(lastIndex).replace(/<[^>]+>/g, ""));
    const targetTail = textBold ? boldChars : regularChars;
    for (const ch of tail) targetTail.add(ch);
  }

  return {
    regular: Array.from(regularChars).join(""),
    bold: Array.from(boldChars).join(""),
  };
}

export async function buildSubsetFontCss(svgBody) {
  const { regular, bold } = extractCharsByWeight(svgBody);
  const rules = [];

  if (regular.length > 1) {
    const buf = await getFontBuffer(400);
    const subset = await subsetFont(buf, regular, { targetFormat: "woff2" });
    rules.push(`    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${subset.toString("base64")}) format('woff2');
    }`);
  }

  if (bold.length > 1) {
    const buf = await getFontBuffer(700);
    const subset = await subsetFont(buf, bold, { targetFormat: "woff2" });
    rules.push(`    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${subset.toString("base64")}) format('woff2');
    }`);
  }

  return rules.join("\n");
}
