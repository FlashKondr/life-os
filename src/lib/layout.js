/*
  Геометрія карти життя. Одна й та сама математика використовується і для
  початкової мапи, і для кнопки «Автоукладка», і при додаванні цілі.
*/

const RAD = Math.PI / 180;

export const CENTER_SIZE = 190;

/** Довгі назви цілей потребують більшої бульбашки, щоб текст не тиснувся. */
export function goalSize(title = '') {
  const length = title.trim().length;
  return Math.round(Math.max(112, Math.min(152, 94 + length * 1.8)));
}

export function polar(angleDeg, radius) {
  return { x: Math.cos(angleDeg * RAD) * radius, y: Math.sin(angleDeg * RAD) * radius };
}

/**
 * Розкладає цілі віялом назовні від сфери так, щоб сусідні бульбашки
 * не перекривались: крок обмежений, а радіус підбирається під нього.
 */
export function fanPositions({ center, angleDeg, areaSize, titles }) {
  const count = titles.length;
  if (!count) return [];

  const sizes = titles.map((title) => goalSize(title));
  const widest = Math.max(...sizes);
  const step = count > 1 ? Math.min(50, 140 / (count - 1)) : 0;
  const gap = widest + 16;
  const spacingRadius = step ? gap / (2 * Math.sin((step / 2) * RAD)) : 0;
  const distance = Math.max(areaSize / 2 + widest / 2 + 22, spacingRadius);
  const start = angleDeg - (step * (count - 1)) / 2;

  return titles.map((_, index) => {
    const offset = polar(start + step * index, distance);
    return { x: Math.round(center.x + offset.x), y: Math.round(center.y + offset.y) };
  });
}

/** Рівномірне коло сфер — база для автоукладки. */
export function areaAngle(index, total) {
  return -90 + (360 / Math.max(1, total)) * index;
}
