/**
 * Builds public/icons/tech/sprite.svg from the single-icon SVGs in the same folder.
 *
 * Add an icon:    drop "name.svg" (viewBox + explicit fills) into public/icons/tech/,
 *                 reference it in src/data/tech_stacks.json as "/icons/tech/name.svg",
 *                 then run `npm run sprite`.
 * Remove an icon: delete it from tech_stacks.json (and the file), then run `npm run sprite`.
 *
 * The symbol id is the file name without ".svg" (e.g. next-js.svg -> #next-js).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "public", "icons", "tech");
const files = fs
  .readdirSync(dir)
  .filter((file) => file.endsWith(".svg") && file !== "sprite.svg")
  .sort();

let out = '<svg xmlns="http://www.w3.org/2000/svg">\n';
let count = 0;
for (const file of files) {
  const raw = fs.readFileSync(path.join(dir, file), "utf8").trim();
  const match = raw.match(/^<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>$/);
  if (!match) {
    console.warn(`skipped ${file}: needs a viewBox and a single <svg> root`);
    continue;
  }
  out += `<symbol id="${file.replace(/\.svg$/, "")}" viewBox="${match[1]}">${match[2]}</symbol>\n`;
  count++;
}
out += "</svg>\n";

fs.writeFileSync(path.join(dir, "sprite.svg"), out);
console.log(`sprite.svg: ${count} icons, ${(out.length / 1024).toFixed(0)} KB`);

// Warn about icons referenced in tech_stacks.json that have no symbol.
const ids = new Set(files.map((file) => file.replace(/\.svg$/, "")));
const groups = JSON.parse(fs.readFileSync(path.join(root, "src", "data", "tech_stacks.json"), "utf8"));
for (const group of groups) {
  for (const item of group.stack) {
    const id = item.icon.split("/").pop().replace(/\.svg$/, "");
    if (!ids.has(id)) {
      console.warn(`missing icon file for "${item.name}": ${item.icon}`);
    }
  }
}
