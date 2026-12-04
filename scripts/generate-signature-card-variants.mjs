import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
const manifest = JSON.parse(await readFile("src/content/tour-card-variants.json", "utf8"));
const check = process.argv.includes("--check");
const hash = (bytes) => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const directory = "public/tour-card-variants";
if (!check) await mkdir(directory, { recursive: true });
for (const source of manifest.sources) {
  const original = await readFile(source.path);
  if (hash(original) !== source.sha) throw new Error("Source changed; review and regenerate variants: " + source.path);
  const meta = await sharp(original).metadata();
  if (meta.width < Math.max(...manifest.widths)) throw new Error("Unexpected source dimensions: " + source.path);
  for (const width of manifest.widths) {
    const path = directory + "/" + source.id + "-" + source.sha.slice(0, 10) + "-" + width + ".webp";
    const bytes = check ? await readFile(path) : await sharp(original).autoOrient().resize({ width, withoutEnlargement: true }).webp({ quality: 82, effort: 5 }).toBuffer();
    const result = await sharp(bytes).metadata();
    if (result.format !== "webp" || result.width !== width || bytes.length >= original.length) throw new Error("Invalid or oversized variant: " + path);
    if (!check) await writeFile(path, bytes);
    console.log("CARD_VARIANT " + path + " " + hash(bytes) + " " + bytes.length + " " + original.length);
  }
}
