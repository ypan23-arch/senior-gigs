import sharp from "sharp";
import { writeFile } from "node:fs/promises";
import { logoPaths, logoViewBox } from "../src/brand/logo.ts";
const shapes = logoPaths.map((d) => `<path d="${d}"/>`).join("");
const svg = (color) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${logoViewBox}" width="2000" height="2000" fill="${color}">${shapes}</svg>`;
for (const [name, color] of [
  ["black", "#000000"],
  ["yellow", "#FFB900"],
]) {
  const source = svg(color);
  await writeFile(`public/brand/senior-gigs-logo-${name}.svg`, source);
  await sharp(Buffer.from(source))
    .png()
    .toFile(`public/brand/senior-gigs-logo-${name}.png`);
}
// Keep the established yellow tile; both colorways share the same geometry.
const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><rect width="1000" height="1000" rx="210" fill="#FFB900"/><g transform="translate(110 110) scale(.78)" fill="#000000">${shapes}</g></svg>`;
await writeFile("public/icon.svg", tile);
for (const [name, size] of [
  ["icon-192", 192],
  ["icon-512", 512],
  ["apple-touch-icon", 180],
]) {
  // Full-bleed background keeps the install icon safe under platform masks.
  const full = tile.replace('rx="210"', 'rx="0"');
  await sharp(Buffer.from(full))
    .resize(size, size)
    .png()
    .toFile(`public/${name}.png`);
}
console.log(
  "Exported matching 2000×2000 transparent PNGs, SVG masters and app icons.",
);
