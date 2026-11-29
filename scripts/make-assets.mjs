// Draws the app icon and splash artwork from the brand palette. Replace with approved artwork
// when the organiser supplies it. Run: node scripts/make-assets.mjs
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(new URL("../apps/api/package.json", import.meta.url));
const sharp = require("sharp");
const out = fileURLToPath(new URL("../apps/mobile/assets/", import.meta.url));
mkdirSync(out, { recursive: true });

const C = { purple: "#5B1FBF", orange: "#FF5A14", pink: "#FF2E86", acid: "#E6FF3A" };

// Three interlocking arches: three strands, one celebration. Paths only, so no font is needed.
const mark = (colours, size = 1024, scale = 1) => {
  const arch = (cx, r, colour) =>
    `<path d="M${cx - r} 700 V520 A${r} ${r} 0 0 1 ${cx + r} 520 V700" fill="none" stroke="${colour}" stroke-width="92" stroke-linecap="round"/>`;
  return `<g transform="translate(${size / 2} ${size / 2}) scale(${scale}) translate(-512 -512)">
    ${arch(352, 150, colours[0])}${arch(672, 150, colours[2])}${arch(512, 230, colours[1])}
  </g>`;
};

const svg = (body, size = 1024) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`,
  );

const colours = [C.orange, C.acid, C.pink];
const white = ["#FFFFFF", "#FFFFFF", "#FFFFFF"];
const solid = `<rect width="1024" height="1024" fill="${C.purple}"/>`;

const files = {
  "icon.png": svg(solid + mark(colours, 1024, 1.05)),
  "adaptive-icon.png": svg(mark(colours, 1024, 0.75)),
  "monochrome-icon.png": svg(mark(white, 1024, 0.75)),
  "splash.png": svg(mark(colours)),
  "favicon.png": svg(solid + mark(colours, 1024, 1.1)),
};

for (const [name, source] of Object.entries(files)) {
  let image = sharp(source);
  if (name === "favicon.png") image = image.resize(96, 96);
  // The App Store rejects icons with an alpha channel.
  if (name === "icon.png") image = image.flatten({ background: C.purple });
  await image.png().toFile(out + name);
  console.log("wrote", name);
}
