const sharp = require('sharp');
const path = require('path');

const SIZE = 1024;
const SPLASH_W = 1284;
const SPLASH_H = 2778;

// SVG for the app icon: green gradient background with wallet icon
const iconSvg = `
<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#006948"/>
      <stop offset="100%" stop-color="#7ff3be"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" rx="220" fill="url(#bg)"/>
  <g transform="translate(${SIZE/2}, ${SIZE/2})" fill="none" stroke="white" stroke-width="38" stroke-linecap="round" stroke-linejoin="round">
    <!-- Wallet body -->
    <rect x="-180" y="-140" width="360" height="280" rx="40"/>
    <!-- Wallet flap -->
    <path d="M 120 -30 L 180 -30 Q 210 -30 210 0 L 210 0 Q 210 30 180 30 L 120 30"/>
    <!-- Wallet clasp dot -->
    <circle cx="170" cy="0" r="12" fill="white" stroke="none"/>
    <!-- Top fold line -->
    <path d="M -140 -140 L -140 -180 Q -140 -210 -110 -210 L 110 -210 Q 140 -210 140 -180 L 140 -140"/>
  </g>
</svg>`;

// SVG for adaptive icon foreground (transparent bg, just the icon)
const adaptiveSvg = `
<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#006948"/>
      <stop offset="100%" stop-color="#7ff3be"/>
    </linearGradient>
  </defs>
  <circle cx="${SIZE/2}" cy="${SIZE/2}" r="420" fill="url(#bg)"/>
  <g transform="translate(${SIZE/2}, ${SIZE/2})" fill="none" stroke="white" stroke-width="38" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-180" y="-140" width="360" height="280" rx="40"/>
    <path d="M 120 -30 L 180 -30 Q 210 -30 210 0 L 210 0 Q 210 30 180 30 L 120 30"/>
    <circle cx="170" cy="0" r="12" fill="white" stroke="none"/>
    <path d="M -140 -140 L -140 -180 Q -140 -210 -110 -210 L 110 -210 Q 140 -210 140 -180 L 140 -140"/>
  </g>
</svg>`;

// Splash: gradient background with centered wallet icon (smaller)
const splashSvg = `
<svg width="${SPLASH_W}" height="${SPLASH_H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="#006948"/>
      <stop offset="100%" stop-color="#004d34"/>
    </linearGradient>
  </defs>
  <rect width="${SPLASH_W}" height="${SPLASH_H}" fill="url(#bg)"/>
  <g transform="translate(${SPLASH_W/2}, ${SPLASH_H/2 - 60})" fill="none" stroke="white" stroke-width="24" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-110" y="-85" width="220" height="170" rx="28"/>
    <path d="M 74 -18 L 110 -18 Q 130 -18 130 0 L 130 0 Q 130 18 110 18 L 74 18"/>
    <circle cx="104" cy="0" r="8" fill="white" stroke="none"/>
    <path d="M -86 -85 L -86 -110 Q -86 -130 -66 -130 L 66 -130 Q 86 -130 86 -110 L 86 -85"/>
  </g>
  <text x="${SPLASH_W/2}" y="${SPLASH_H/2 + 120}" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="64" fill="white" opacity="0.9">Flow</text>
</svg>`;

async function generate() {
  const assetsDir = path.join(__dirname, '..', 'assets');

  await sharp(Buffer.from(iconSvg))
    .resize(SIZE, SIZE)
    .png()
    .toFile(path.join(assetsDir, 'icon.png'));
  console.log('icon.png created');

  await sharp(Buffer.from(adaptiveSvg))
    .resize(SIZE, SIZE)
    .png()
    .toFile(path.join(assetsDir, 'adaptive-icon.png'));
  console.log('adaptive-icon.png created');

  await sharp(Buffer.from(splashSvg))
    .resize(SPLASH_W, SPLASH_H)
    .png()
    .toFile(path.join(assetsDir, 'splash-icon.png'));
  console.log('splash-icon.png created');

  // Favicon 48x48
  await sharp(Buffer.from(iconSvg))
    .resize(48, 48)
    .png()
    .toFile(path.join(assetsDir, 'favicon.png'));
  console.log('favicon.png created');
}

generate().catch(console.error);
