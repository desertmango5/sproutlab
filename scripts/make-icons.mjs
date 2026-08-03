import sharp from "sharp";
import { mkdir } from "node:fs/promises";

/**
 * Generates the app icons from one vector source, so every size stays
 * identical. Run with: node scripts/make-icons.mjs
 */

const BG = "#08090b";
const LEAF = "#a6e052";
const STEM = "#6ea62f";

// Bounds of the artwork below, so it can be centred and scaled to fill
// rather than floating wherever the path coordinates happen to land.
const ART = { x0: 118, y0: 182, x1: 404, y1: 400 };
const ART_CX = (ART.x0 + ART.x1) / 2;
const ART_CY = (ART.y0 + ART.y1) / 2;
const ART_SIZE = Math.max(ART.x1 - ART.x0, ART.y1 - ART.y0);

/** @param {number} inset padding as a fraction — maskable icons need a safe zone */
function svg(inset = 0) {
  const k = (512 * (1 - inset * 2)) / ART_SIZE;
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${BG}"/>
  <g transform="translate(256 256) scale(${k}) translate(${-ART_CX} ${-ART_CY})">
    <!-- stem -->
    <path d="M256 400 C 256 330, 256 300, 256 250"
          stroke="${STEM}" stroke-width="20" stroke-linecap="round" fill="none"/>
    <!-- right leaf -->
    <path d="M262 262 C 300 196, 372 182, 404 200 C 396 272, 322 306, 262 262 Z"
          fill="${LEAF}"/>
    <!-- left leaf -->
    <path d="M250 318 C 214 262, 148 252, 118 272 C 128 338, 196 364, 250 318 Z"
          fill="${LEAF}" opacity="0.72"/>
  </g>
</svg>`;
}

await mkdir("public", { recursive: true });

const targets = [
  { file: "public/icon-192.png", size: 192, inset: 0.14 },
  { file: "public/icon-512.png", size: 512, inset: 0.14 },
  { file: "public/icon-maskable-512.png", size: 512, inset: 0.22 },
  { file: "public/apple-touch-icon.png", size: 180, inset: 0.14 },
];

for (const { file, size, inset } of targets) {
  await sharp(Buffer.from(svg(inset)))
    .resize(size, size)
    .png()
    .toFile(file);
  console.log(`wrote ${file} (${size}px)`);
}
