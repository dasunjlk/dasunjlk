import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const CARDS_DIR = path.join(__dirname, "cards");
const README_PATH = path.join(ROOT_DIR, "README.md");

const VOID_OR_SELF_CLOSING = new Set(["meta", "link", "br", "hr", "img", "source"]);

function validateXmlBalance(svgContent, fileName) {
  const withoutDecl = svgContent
    .replace(/<\?xml[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  // Mask <style> content so CSS selectors don't confuse tag regex
  const sanitized = withoutDecl.replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "<style></style>");

  const tagRe = /<\/?([a-zA-Z][\w:-]*)(\s[^<>]*?)?\s*(\/?)>/g;
  const stack = [];
  let match;

  while ((match = tagRe.exec(sanitized)) !== null) {
    const full = match[0];
    const tag = match[1];
    const selfClosing = match[3] === "/" || VOID_OR_SELF_CLOSING.has(tag);

    if (full.startsWith("</")) {
      const top = stack.pop();
      if (top !== tag) {
        throw new Error(`${fileName}: mismatched closing tag </${tag}> (expected </${top ?? "EOF"}>)`);
      }
    } else if (!selfClosing) {
      stack.push(tag);
    }
  }

  if (stack.length > 0) {
    throw new Error(`${fileName}: unclosed tags [${stack.join(", ")}]`);
  }
}

function validateSvgFile(content, fileName) {
  const errors = [];

  if (!content.trim().startsWith("<?xml")) {
    errors.push(`${fileName}: missing XML declaration`);
  }
  if (!/<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(content)) {
    errors.push(`${fileName}: missing SVG namespace`);
  }
  if (!/<svg\b[^>]*viewBox="\d+\s+\d+\s+\d+\s+\d+"/.test(content)) {
    errors.push(`${fileName}: missing viewBox attribute`);
  }

  try {
    validateXmlBalance(content, fileName);
  } catch (err) {
    errors.push(err.message);
  }

  // GitHub SVG image security & compatibility rules
  if (/<script\b/i.test(content) || /\bon[a-z]+\s*=/i.test(content) || /javascript:/i.test(content)) {
    errors.push(`${fileName}: contains JavaScript`);
  }
  if (/<foreignObject\b/i.test(content)) {
    errors.push(`${fileName}: contains foreignObject`);
  }
  if (/:hover\b/i.test(content)) {
    errors.push(`${fileName}: contains :hover selector`);
  }
  if (/&nbsp;/i.test(content)) {
    errors.push(`${fileName}: contains HTML entity &nbsp;`);
  }

  const externalUrlMatches = content
    .replaceAll('xmlns="http://www.w3.org/2000/svg"', "")
    .match(/https?:\/\/[^\s"'<>)]+/gi);
  if (externalUrlMatches && externalUrlMatches.length > 0) {
    errors.push(`${fileName}: contains external URL(s): ${externalUrlMatches.join(", ")}`);
  }

  if (!/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/.test(content)) {
    errors.push(`${fileName}: missing prefers-reduced-motion media query`);
  }

  if (/<text\b/.test(content)) {
    const fontMatch = content.match(/url\(data:font\/woff2;base64,([A-Za-z0-9+/=]+)\)/);
    if (!fontMatch) {
      errors.push(`${fileName}: missing embedded base64 JetBrains Mono font`);
    } else {
      const decoded = Buffer.from(fontMatch[1], "base64");
      if (decoded.subarray(0, 4).toString("ascii") !== "wOF2") {
        errors.push(`${fileName}: embedded font is not valid WOFF2`);
      }
    }
  }

  // Ensure no animated class element also carries an inline SVG transform attribute (which CSS transform overrides)
  const animatedClasses = new Set();
  for (const m of content.matchAll(/\.([a-zA-Z0-9_-]+)\s*\{\s*animation:/g)) {
    animatedClasses.add(m[1]);
  }
  for (const m of content.matchAll(/<([a-zA-Z]+)\b([^>]*\bclass="([^"]+)"[^>]*)>/g)) {
    const attrs = m[2];
    const classes = m[3].split(/\s+/);
    if (classes.some((c) => animatedClasses.has(c)) && /\btransform="/.test(attrs)) {
      errors.push(`${fileName}: animated element <${m[1]} class="${m[3]}"> has SVG transform attribute that CSS animation overrides`);
    }
  }

  // Check animation durations stay within 10s-14s
  const animDurations = [...content.matchAll(/animation:\s*[^\s;]+\s+([\d.]+)s\b/g)].map((m) =>
    Number(m[1])
  );
  for (const dur of animDurations) {
    if (dur < 10 || dur > 14) {
      errors.push(`${fileName}: animation duration ${dur}s outside 10s-14s range`);
    }
  }

  return errors;
}

async function main() {
  const files = (await fs.readdir(CARDS_DIR)).filter((f) => f.endsWith(".svg")).sort();
  if (files.length === 0) {
    throw new Error("No SVG cards found in profile/cards/. Run node profile/render.mjs first.");
  }

  const allErrors = [];
  const sizes = [];

  for (const file of files) {
    const fullPath = path.join(CARDS_DIR, file);
    const content = await fs.readFile(fullPath, "utf8");
    const errs = validateSvgFile(content, file);
    allErrors.push(...errs);
    sizes.push({ file, kb: (Buffer.byteLength(content, "utf8") / 1024).toFixed(1) });
  }

  // Validate README.md references
  const readme = await fs.readFile(README_PATH, "utf8");
  const imgMatches = [...readme.matchAll(/<img\b([^>]*)>/g)];
  if (imgMatches.length === 0) {
    allErrors.push("README.md: no <img> elements found");
  }
  for (const m of imgMatches) {
    const attrs = m[1];
    if (!/\balt="[^"]+"/.test(attrs)) {
      allErrors.push(`README.md: <img> missing non-empty alt attribute (${m[0]})`);
    }
  }

  const srcsetMatches = [...readme.matchAll(/srcset="\.\/profile\/cards\/([^"]+)"/g)];
  for (const m of srcsetMatches) {
    if (!files.includes(m[1])) {
      allErrors.push(`README.md: references missing SVG file profile/cards/${m[1]}`);
    }
  }

  if (allErrors.length > 0) {
    console.error("Validation failed:");
    for (const e of allErrors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(`All ${files.length} SVG cards and README.md passed validation:`);
  for (const s of sizes) {
    console.log(`  ok  ${s.file.padEnd(28)} ${s.kb.padStart(6)} KB`);
  }
}

main().catch((err) => {
  console.error(`Check failed: ${err.message}`);
  process.exit(1);
});
