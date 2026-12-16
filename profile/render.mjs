import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { renderAboutCard } from "./lib/cards/about.mjs";
import { renderBadgesCard } from "./lib/cards/badges.mjs";
import { renderFooterCard } from "./lib/cards/footer.mjs";
import { renderHeaderCard } from "./lib/cards/header.mjs";
import { renderLanguagesCard } from "./lib/cards/languages.mjs";
import { renderLinkCard } from "./lib/cards/links.mjs";
import { renderProjectCard, renderProjectsHeadingCard } from "./lib/cards/projects.mjs";
import { renderStackCard } from "./lib/cards/stack.mjs";
import { renderStatsCard } from "./lib/cards/stats.mjs";
import { renderStreakCard } from "./lib/cards/streak.mjs";
import { buildSubsetFontCss } from "./lib/font.mjs";
import { getSampleGitHubData } from "./lib/sample-data.mjs";
import { esc } from "./lib/svg.mjs";
import { THEMES } from "./lib/theme.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const CARDS_DIR = path.join(__dirname, "cards");
const README_PATH = path.join(ROOT_DIR, "README.md");

async function loadGitHubData(config) {
  try {
    const raw = await fs.readFile(DATA_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: false };
  } catch {
    return getSampleGitHubData(config.username);
  }
}

async function finalizeSvg(cardResult) {
  const preliminary = cardResult.buildCard("");
  const fontCss = await buildSubsetFontCss(preliminary);
  return cardResult.buildCard(fontCss);
}

function pictureTag(name, alt, widthAttr) {
  return [
    `  <picture>`,
    `    <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg">`,
    `    <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg">`,
    `    <img alt="${esc(alt)}" src="./profile/cards/${name}-light.svg" width="${widthAttr}">`,
    `  </picture>`,
  ].join("\n");
}

function linkedPictureTag(url, name, alt, widthAttr) {
  return [
    `  <a href="${esc(url)}">`,
    `    <picture>`,
    `      <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg">`,
    `      <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg">`,
    `      <img alt="${esc(alt)}" src="./profile/cards/${name}-light.svg" width="${widthAttr}">`,
    `    </picture>`,
    `  </a>`,
  ].join("\n");
}

function buildReadme(config, projectSlugs, linkSlugs) {
  const name = config.header?.name ?? "DASUN JAYASANKA";
  const role = config.header?.role ?? "";
  const projects = Array.isArray(config.projects) ? config.projects : [];
  const links = Array.isArray(config.links) ? config.links : [];

  const blocks = [];

  blocks.push(
    `<p align="center">\n${pictureTag("header", `${name} - ${role}`, "100%")}\n</p>`
  );
  blocks.push(
    `<p align="center">\n${pictureTag("about", `About ${name} as a git log graph`, "100%")}\n</p>`
  );

  // Link buttons row at 23%
  if (links.length > 0) {
    const linkItems = links.map((l, idx) =>
      linkedPictureTag(l.url, linkSlugs[idx], `${l.name}: ${l.handle}`, "23%")
    );
    blocks.push(`<p align="center">\n${linkItems.join("\n")}\n</p>`);
  }

  blocks.push(
    `<p align="center">\n${pictureTag("stack", `${name}'s tech stack`, "100%")}\n</p>`
  );
  blocks.push(
    `<p align="center">\n${pictureTag("stats", "GitHub statistics tower chart", "49%")}\n${pictureTag("languages", "Programming languages 12x12 grid", "49%")}\n</p>`
  );
  blocks.push(
    `<p align="center">\n${pictureTag("streak", "GitHub contribution year graph and longest streak", "100%")}\n</p>`
  );
  blocks.push(
    `<p align="center">\n${pictureTag("badges", "GitHub milestones and achievement badges", "100%")}\n</p>`
  );
  blocks.push(
    `<p align="center">\n${pictureTag("projects-heading", "Featured Projects heading", "100%")}\n</p>`
  );

  // Pair project cards 2 per row at 49%
  for (let i = 0; i < projects.length; i += 2) {
    const pair = [];
    for (let j = i; j < Math.min(i + 2, projects.length); j++) {
      const p = projects[j];
      const slug = projectSlugs[j];
      pair.push(
        linkedPictureTag(
          p.url,
          slug,
          `${p.name} - ${p.description}`,
          "49%"
        )
      );
    }
    blocks.push(`<p align="center">\n${pair.join("\n")}\n</p>`);
  }

  blocks.push(
    `<p align="center">\n${pictureTag("footer", "git push origin main - Everything up-to-date", "100%")}\n</p>`
  );

  return `${blocks.join("\n\n")}\n`;
}

async function main() {
  const rawConfig = await fs.readFile(CONFIG_PATH, "utf8");
  const config = JSON.parse(rawConfig);
  const data = await loadGitHubData(config);

  await fs.mkdir(CARDS_DIR, { recursive: true });
  const existing = await fs.readdir(CARDS_DIR);
  await Promise.all(
    existing
      .filter((f) => f.endsWith(".svg"))
      .map((f) => fs.unlink(path.join(CARDS_DIR, f)))
  );

  const projects = Array.isArray(config.projects) ? config.projects : [];
  const links = Array.isArray(config.links) ? config.links : [];
  const projectSlugs = projects.map((_, idx) => `project-${idx + 1}`);
  const linkSlugs = links.map((_, idx) => `link-${idx + 1}`);

  const jobs = [
    { name: "header", render: (theme) => renderHeaderCard(config, theme) },
    { name: "about", render: (theme) => renderAboutCard(config, theme) },
    { name: "stack", render: (theme) => renderStackCard(config, theme) },
    { name: "stats", render: (theme) => renderStatsCard(data, theme) },
    { name: "languages", render: (theme) => renderLanguagesCard(data, theme) },
    { name: "streak", render: (theme) => renderStreakCard(data, theme) },
    { name: "badges", render: (theme) => renderBadgesCard(data, theme) },
    { name: "projects-heading", render: (theme) => renderProjectsHeadingCard(config, theme) },
    ...projects.map((project, idx) => ({
      name: projectSlugs[idx],
      render: (theme) => renderProjectCard(project, idx, theme),
    })),
    ...links.map((link, idx) => ({
      name: linkSlugs[idx],
      render: (theme) => renderLinkCard(link, idx, theme),
    })),
    { name: "footer", render: (theme) => renderFooterCard(theme) },
  ];

  let writtenCount = 0;
  for (const job of jobs) {
    for (const [mode, theme] of Object.entries(THEMES)) {
      const card = job.render(theme);
      const svg = await finalizeSvg(card);
      const outPath = path.join(CARDS_DIR, `${job.name}-${mode}.svg`);
      await fs.writeFile(outPath, svg, "utf8");
      writtenCount += 1;
    }
  }

  const readme = buildReadme(config, projectSlugs, linkSlugs);
  await fs.writeFile(README_PATH, readme, "utf8");

  console.log(
    `Rendered ${writtenCount} SVG cards to profile/cards/ (${data.isSample ? "sample data" : "real GitHub data"}) and updated README.md.`
  );
}

main().catch((err) => {
  console.error(`Render failed: ${err.message}`);
  process.exit(1);
});
