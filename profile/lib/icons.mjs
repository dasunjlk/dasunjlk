import * as simpleIcons from "simple-icons";

const ALIASES = {
  javascript: "siJavascript",
  js: "siJavascript",
  typescript: "siTypescript",
  ts: "siTypescript",
  react: "siReact",
  vite: "siVite",
  nodejs: "siNodedotjs",
  "node.js": "siNodedotjs",
  nodedotjs: "siNodedotjs",
  express: "siExpress",
  mongodb: "siMongodb",
  tailwindcss: "siTailwindcss",
  tailwind: "siTailwindcss",
  php: "siPhp",
  mysql: "siMysql",
  python: "siPython",
  pytorch: "siPytorch",
  tensorflow: "siTensorflow",
  figma: "siFigma",
  git: "siGit",
  github: "siGithub",
  docker: "siDocker",
  instagram: "siInstagram",
  gmail: "siGmail",
  fastapi: "siFastapi",
  flutter: "siFlutter",
  qt: "siQt",
  pyqt6: "siQt",
  espressif: "siEspressif",
  esp32: "siEspressif",
  linux: "siLinux",
  postgresql: "siPostgresql",
  postgres: "siPostgresql",
  nextjs: "siNextdotjs",
  "next.js": "siNextdotjs",
  cpp: "siCplusplus",
  "c++": "siCplusplus",
};

// Simple crisp 24x24 geometric line icons when simple-icons does not include a brand
const LINE_ICONS = {
  linkedin: [
    '<rect x="3" y="3" width="18" height="18" rx="3.5" fill="none" stroke="currentColor" stroke-width="2" />',
    '<line x1="8" y1="10.5" x2="8" y2="16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />',
    '<rect x="7" y="7" width="2" height="2" rx="0.5" fill="currentColor" />',
    '<path d="M12 16.5v-4.2a2.2 2.2 0 0 1 4.4 0v4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />',
  ].join("\n"),
  email: [
    '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2" />',
    '<path d="M3.5 6.5l8.5 6.2 8.5-6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />',
  ].join("\n"),
  mail: [
    '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2" />',
    '<path d="M3.5 6.5l8.5 6.2 8.5-6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />',
  ].join("\n"),
  code: [
    '<path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.5 5.5l-3 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />',
  ].join("\n"),
  link: [
    '<path d="M10 13.5a4.5 4.5 0 0 0 6.4.2l2.1-2.1a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />',
    '<path d="M14 10.5a4.5 4.5 0 0 0-6.4-.2L5.5 12.4a4.5 4.5 0 0 0 6.4 6.4l1.1-1.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />',
  ].join("\n"),
};

function toSimpleIconsExportName(rawKey) {
  const normalized = String(rawKey ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (!normalized) return null;
  return `si${normalized[0].toUpperCase()}${normalized.slice(1)}`;
}

export function renderLogoSvgGroup(iconKey, { x, y, size, color }) {
  const key = String(iconKey ?? "").toLowerCase().trim();
  const exportName = ALIASES[key] ?? toSimpleIconsExportName(key);
  const siIcon = exportName ? simpleIcons[exportName] : null;
  const scale = (size / 24).toFixed(4);

  if (siIcon?.path) {
    return `<g transform="translate(${x}, ${y}) scale(${scale})"><path d="${siIcon.path}" fill="${color}" /></g>`;
  }

  const lineMarkup = (LINE_ICONS[key] ?? LINE_ICONS.code).replaceAll("currentColor", color);
  return `<g transform="translate(${x}, ${y}) scale(${scale})">\n${lineMarkup}\n</g>`;
}
