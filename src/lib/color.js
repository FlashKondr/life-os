function parseHex(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

/** Змішує колір з білим: ratio 0 — оригінал, 1 — білий. */
export function tint(hex, ratio) {
  const [r, g, b] = parseHex(hex);
  const mix = (channel) => Math.round(channel + (255 - channel) * ratio);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function withAlpha(hex, alpha) {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Темний чи світлий текст читається краще на цьому фоні. */
export function readableText(hex) {
  const [r, g, b] = parseHex(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68 ? '#1d2129' : '#ffffff';
}

export const PALETTE = [
  '#F04422',
  '#F7941E',
  '#FBC02D',
  '#43BE60',
  '#45CFC0',
  '#2D9CF0',
  '#7B3FF2',
  '#EE29A8',
  '#8D6E63',
  '#5A6473',
];
