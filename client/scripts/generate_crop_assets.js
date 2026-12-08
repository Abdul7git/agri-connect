import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const outDir = path.resolve(__dirname, '../public/crops');
fs.mkdirSync(outDir, { recursive: true });

const ASSETS = [
  { file: 'cat-spices.svg', bg1: '#FEE2E2', bg2: '#FECACA', accent: '#DC2626', icon: '🌶️', label: 'మిర్చి & సుగంధం' },
  { file: 'cat-grains.svg', bg1: '#FEF3C7', bg2: '#FDE68A', accent: '#D97706', icon: '🌾', label: 'వరి & ధాన్యాలు' },
  { file: 'cat-pulses.svg', bg1: '#ECFCCB', bg2: '#D9F99D', accent: '#65A30D', icon: '🫘', label: 'పప్పుధాన్యాలు' },
  { file: 'cat-commercial.svg', bg1: '#E0F2FE', bg2: '#BAE6FD', accent: '#0284C7', icon: '☁️', label: 'పత్తి & నూనెగింజలు' },
  { file: 'cat-vegetables.svg', bg1: '#DCFCE7', bg2: '#BBF7D0', accent: '#16A34A', icon: '🍅', label: 'కూరగాయలు' },
  { file: 'cat-fruits.svg', bg1: '#FFEDD5', bg2: '#FED7AA', accent: '#EA580C', icon: '🥭', label: 'పండ్లు & తోటలు' },

  { file: 'prod-chilli.svg', bg1: '#FEF2F2', bg2: '#FCA5A5', accent: '#B91C1C', icon: '🌶️', label: 'Guntur Mirchi' },
  { file: 'prod-turmeric.svg', bg1: '#FEF9C3', bg2: '#FDE047', accent: '#CA8A04', icon: '🟡', label: 'Turmeric' },
  { file: 'prod-paddy.svg', bg1: '#FEF3C7', bg2: '#FCD34D', accent: '#B45309', icon: '🌾', label: 'Paddy Rice' },
  { file: 'prod-maize.svg', bg1: '#FEF9C3', bg2: '#FACC15', accent: '#A16207', icon: '🌽', label: 'Maize Corn' },
  { file: 'prod-pulses.svg', bg1: '#F7FEE7', bg2: '#BEF264', accent: '#4D7C0F', icon: '🫘', label: 'Pulses' },
  { file: 'prod-cotton.svg', bg1: '#F0F9FF', bg2: '#E0F2FE', accent: '#0369A1', icon: '☁️', label: 'Cotton' },
  { file: 'prod-groundnut.svg', bg1: '#FFFBEB', bg2: '#FDE68A', accent: '#92400E', icon: '🥜', label: 'Groundnut' },
  { file: 'prod-tomato.svg', bg1: '#FEF2F2', bg2: '#FECACA', accent: '#DC2626', icon: '🍅', label: 'Tomato' },
  { file: 'prod-okra.svg', bg1: '#ECFDF5', bg2: '#A7F3D0', accent: '#059669', icon: '🫑', label: 'Okra' },
  { file: 'prod-banana.svg', bg1: '#FEFCE8', bg2: '#FEF08A', accent: '#CA8A04', icon: '🍌', label: 'Banana' },
  { file: 'prod-mango.svg', bg1: '#FFF7ED', bg2: '#FDBA74', accent: '#C2410C', icon: '🥭', label: 'Mango' },
  { file: 'prod-ginger.svg', bg1: '#FEF3C7', bg2: '#FDE68A', accent: '#92400E', icon: '🫚', label: 'Ginger' },
  { file: 'prod-sugarcane.svg', bg1: '#ECFDF5', bg2: '#A7F3D0', accent: '#15803D', icon: '🎋', label: 'Sugarcane' },
  { file: 'prod-brinjal.svg', bg1: '#F3E8FF', bg2: '#D8B4FE', accent: '#7E22CE', icon: '🍆', label: 'Brinjal' },
  { file: 'prod-onion.svg', bg1: '#FCE7F3', bg2: '#FBCFE8', accent: '#BE185D', icon: '🧅', label: 'Onion' },
  { file: 'prod-greenchilli.svg', bg1: '#DCFCE7', bg2: '#86EFAC', accent: '#15803D', icon: '🌶️', label: 'Green Chilli' },
  { file: 'prod-gourd.svg', bg1: '#ECFCCB', bg2: '#BEF264', accent: '#4D7C0F', icon: '🥒', label: 'Gourds' },
  { file: 'prod-papaya.svg', bg1: '#FFEDD5', bg2: '#FDBA74', accent: '#C2410C', icon: '🍈', label: 'Papaya' },
  { file: 'prod-guava.svg', bg1: '#ECFDF5', bg2: '#86EFAC', accent: '#16A34A', icon: '🍐', label: 'Guava' },
  { file: 'prod-coconut.svg', bg1: '#F0FDF4', bg2: '#BBF7D0', accent: '#166534', icon: '🥥', label: 'Coconut' },
  { file: 'prod-watermelon.svg', bg1: '#FEF2F2', bg2: '#FCA5A5', accent: '#DC2626', icon: '🍉', label: 'Watermelon' },
];

for (const a of ASSETS) {
  const safeLabel = a.label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${a.bg1}"/>
      <stop offset="100%" stop-color="${a.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="320" height="220" rx="20" fill="url(#g)"/>
  <circle cx="275" cy="40" r="55" fill="#ffffff" fill-opacity="0.35"/>
  <circle cx="45" cy="190" r="65" fill="#ffffff" fill-opacity="0.25"/>
  <circle cx="160" cy="96" r="54" fill="#ffffff" fill-opacity="0.88" stroke="${a.accent}" stroke-width="3" stroke-opacity="0.25"/>
  <text x="160" y="114" text-anchor="middle" font-size="56">${a.icon}</text>
  <rect x="62" y="168" width="196" height="32" rx="16" fill="#ffffff" fill-opacity="0.92"/>
  <text x="160" y="189" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="${a.accent}">${safeLabel}</text>
</svg>`;
  fs.writeFileSync(path.join(outDir, a.file), svg, 'utf8');
}

console.log(`Generated ${ASSETS.length} crop SVG assets in ${outDir}`);
