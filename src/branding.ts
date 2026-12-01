import { nativeImage } from 'electron';
function image(size = 256, tray = false) {
  const pixels = Buffer.alloc(size * size * 4),
    samples = 4;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0, 0];
      for (let sy = 0; sy < samples; sy++)
        for (let sx = 0; sx < samples; sx++) {
          const extent = tray ? 176 : 256;
          const px = ((x + (sx + 0.5) / samples) * extent) / size + (tray ? 40 : 0),
            py = ((y + (sy + 0.5) / samples) * extent) / size + (tray ? 32 : 0);
          const dx = px - 127,
            dy = py - 144,
            r = Math.hypot(dx, dy);
          const stem =
            (px >= 74 && px <= 108 && py >= 62 && py <= 144) || Math.hypot(px - 91, py - 62) <= 17;
          const ring = r <= 53 && r >= 27;
          const star = Math.abs(dx) + Math.abs(dy) <= 18 && Math.abs(dx) * Math.abs(dy) <= 45;
          const mark = (stem || ring || star) && !(r < 27 && !star);
          let color;
          if (mark) {
            const t = Math.min(1, (px + py) / 512);
            color = [
              Math.round(222 - 57 * t),
              Math.round(193 - 39 * t),
              Math.round(255 - 5 * t),
              255,
            ];
          } else if (
            !tray &&
            Math.hypot(
              Math.max(0, Math.abs(px - 128) - 66),
              Math.max(0, Math.abs(py - 128) - 66),
            ) <= 58
          ) {
            const t = (px + py) / 512;
            color = [
              Math.round(28 - 17 * t),
              Math.round(27 - 16 * t),
              Math.round(41 - 23 * t),
              255,
            ];
          } else color = [0, 0, 0, 0];
          for (let k = 0; k < 4; k++) sum[k] += color[k];
        }
      const i = (y * size + x) * 4;
      pixels[i] = Math.round(sum[2] / 16);
      pixels[i + 1] = Math.round(sum[1] / 16);
      pixels[i + 2] = Math.round(sum[0] / 16);
      pixels[i + 3] = Math.round(sum[3] / 16);
    }
  return nativeImage.createFromBitmap(pixels, { width: size, height: size, scaleFactor: 1 });
}
export { image };
