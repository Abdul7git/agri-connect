import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.resolve(__dirname, '../public/equipment');
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

const CATEGORIES = [
  { file: 'cat-tractors.svg', title: 'Tractors', bg: '#dcfce7', accent: '#15803d', glyph: '🚜', badge: '45-75 HP' },
  { file: 'cat-rotavators.svg', title: 'Rotavators', bg: '#fef3c7', accent: '#b45309', glyph: '⚙️', badge: '6-7 Feet' },
  { file: 'cat-cultivators.svg', title: 'Cultivators', bg: '#e0f2fe', accent: '#0369a1', glyph: '🔩', badge: '9-11 Tine' },
  { file: 'cat-ploughs.svg', title: 'Ploughs', bg: '#fee2e2', accent: '#b91c1c', glyph: '⛏️', badge: 'MB / Disc' },
  { file: 'cat-harvesters.svg', title: 'Combine Harvesters', bg: '#fef9c3', accent: '#a16207', glyph: '🌾', badge: 'Multi-Crop' },
  { file: 'cat-reapers.svg', title: 'Reapers', bg: '#fce7f3', accent: '#be185d', glyph: '🌿', badge: 'Reaper Binder' },
  { file: 'cat-threshers.svg', title: 'Threshers', bg: '#ede9fe', accent: '#6d28d9', glyph: '🏭', badge: 'Paddy & Maize' },
  { file: 'cat-seed-drills.svg', title: 'Seed Drills', bg: '#dcfce7', accent: '#166534', glyph: '🌱', badge: 'Precision' },
  { file: 'cat-transplanters.svg', title: 'Transplanters', bg: '#ccfbf1', accent: '#0f766e', glyph: '🌾', badge: 'Paddy 6-Row' },
  { file: 'cat-power-sprayers.svg', title: 'Power Sprayers', bg: '#dbeafe', accent: '#1d4ed8', glyph: '💦', badge: 'HTP / Boom' },
  { file: 'cat-drone-sprayers.svg', title: 'Drone Sprayers', bg: '#e0e7ff', accent: '#4338ca', glyph: '🚁', badge: '10-16 L' },
  { file: 'cat-water-pumps.svg', title: 'Water Pumps', bg: '#cffafe', accent: '#0e7490', glyph: '🚰', badge: 'Diesel / Solar' },
  { file: 'cat-trailers.svg', title: 'Tractor Trailers', bg: '#ffedd5', accent: '#c2410c', glyph: '🚛', badge: 'Tipping' },
  { file: 'cat-brush-cutters.svg', title: 'Brush Cutters', bg: '#f3e8ff', accent: '#7e22ce', glyph: '🪚', badge: '2-4 Stroke' },
  { file: 'cat-power-weeders.svg', title: 'Power Weeders', bg: '#ecfccb', accent: '#4d7c0f', glyph: '🛞', badge: 'Inter-Row' },
  { file: 'cat-other.svg', title: 'Other Equipment', bg: '#f1f5f9', accent: '#334155', glyph: '🛠️', badge: 'Custom Tools' },
];

for (const c of CATEGORIES) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c.bg}"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="320" height="200" rx="22" fill="url(#g)" />
  <circle cx="275" cy="40" r="55" fill="${c.accent}" fill-opacity="0.10" />
  <circle cx="48" cy="175" r="46" fill="${c.accent}" fill-opacity="0.08" />
  <rect x="20" y="20" width="96" height="24" rx="12" fill="${c.accent}" />
  <text x="68" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">${c.badge}</text>
  <text x="160" y="108" text-anchor="middle" font-size="58">${c.glyph}</text>
  <rect x="20" y="142" width="280" height="38" rx="12" fill="#ffffff" fill-opacity="0.88" stroke="${c.accent}" stroke-opacity="0.22" />
  <text x="160" y="166" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="800" fill="${c.accent}">${c.title}</text>
</svg>`;
  fs.writeFileSync(path.join(OUT_DIR, c.file), svg, 'utf8');
}

console.log(`[AgriConnect] Generated ${CATEGORIES.length} equipment SVG cards in ${OUT_DIR}`);
