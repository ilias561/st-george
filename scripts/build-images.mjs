/**
 * Downloads JPEGs from Pexels (https://www.pexels.com/license/) — swap URLs for venue shots when ready.
 * Run: node scripts/build-images.mjs
 * Re-download all: node scripts/build-images.mjs --force
 * Writes -400.webp, -800.webp, -1600.webp next to each .jpg (Sharp).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const imagesDir = path.join(root, 'images');
const force = process.argv.includes('--force');

const pex = (id) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=2000`;

/** Barista / espresso-bar themed stock (replace with in-house photography when available). */
const sources = [
  /* Hero only: dim bar interior at night (no portrait focal). */
  { file: 'hero-night-bar.jpg', url: pex(1267320) },
  { file: 'exterior-oleander.jpg', url: pex(2159115) },
  { file: 'martinis-bar.jpg', url: pex(2159156) },
  { file: 'exterior-corner.jpg', url: pex(3026807) },
  { file: 'bartender.jpg', url: pex(3796810) },
  { file: 'spritz-board.jpg', url: pex(3026814) },
  { file: 'spritz-patio.jpg', url: pex(3026810) },
  { file: 'wine-bokeh.jpg', url: pex(302899) },
  { file: 'sig-greek-coffee.jpg', url: pex(3124184) },
  { file: 'sig-lemon-thyme.jpg', url: pex(1695052) },
  { file: 'sig-hot-chocolate.jpg', url: pex(4349771) },
  { file: 'sig-negroni.jpg', url: pex(374885) }
];

async function main() {
  fs.mkdirSync(imagesDir, { recursive: true });
  for (const { file, url } of sources) {
    const dest = path.join(imagesDir, file);
    if (force || !fs.existsSync(dest) || fs.statSync(dest).size < 5000) {
      console.log(force ? 'Re-downloading' : 'Downloading', file);
      const res = await fetch(url, { headers: { 'User-Agent': 'st-george-image-build/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buf);
    } else {
      console.log('Skip download (exists):', file);
    }
    const base = file.replace(/\.(jpe?g)$/i, '');
    const inputBuf = fs.readFileSync(dest);
    const meta = await sharp(inputBuf).metadata();
    for (const w of [400, 800, 1600]) {
      const out = path.join(imagesDir, `${base}-${w}.webp`);
      const webpBuf = await sharp(inputBuf)
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 })
        .toBuffer();
      fs.writeFileSync(out, webpBuf);
      console.log('  wrote', path.basename(out));
    }
    console.log('  source', meta.width, 'x', meta.height);
  }
  console.log('Done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
