// Genera src/features/home/land-dots.js (puntos de tierra firme para el globo de la portada).
// Uso (desde la raíz del repo):
//   npm i --no-save world-atlas topojson-client d3-geo
//   node scripts/web/generate-land-dots.mjs
import fs from 'fs';
import { feature } from 'topojson-client';
import { geoContains } from 'd3-geo';

const STEP = 2.0; // grados entre puntos
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json', 'utf8'));
const land = feature(topo, topo.objects.land);

const out = [];
for (let lat = -58; lat <= 82; lat += STEP) {
  const n = Math.max(1, Math.round((360 * Math.cos((lat * Math.PI) / 180)) / STEP));
  for (let i = 0; i < n; i++) {
    const lon = -180 + (i * 360) / n;
    if (geoContains(land, [lon, lat])) out.push(Math.round(lon * 10), Math.round(lat * 10));
  }
}

fs.writeFileSync('src/features/home/land-dots.js',
  '// Puntos de tierra firme (malla de ~2°) generados desde Natural Earth 50m (dominio público).\n' +
  '// Formato: [lon*10, lat*10, lon*10, lat*10, ...]. Regenerar con scripts/web/generate-land-dots.mjs\n' +
  `export const LAND = [${out.join(',')}];\n`);
console.log(`${out.length / 2} puntos`);