export type Mood =
  'calm' | 'happy' | 'music' | 'focus' | 'curious' | 'reminder' | 'transfer' | 'sleep';
export interface Activity {
  transfer: boolean;
  reminders: boolean;
  focusing: boolean;
  playing: boolean;
  hovered: boolean;
  lastInteraction: number;
  happyUntil: number;
}
export const labels: Record<Mood, string> = {
  calm: 'Tranquilo',
  happy: 'Contento',
  music: 'Escuchando música',
  focus: 'Concentrado',
  curious: 'Curioso',
  reminder: 'Recordatorio pendiente',
  transfer: 'Copiando archivos',
  sleep: 'Dormido',
};
export function mood(activity: Activity, now: number): Mood {
  if (activity.transfer) return 'transfer';
  if (activity.reminders) return 'reminder';
  if (activity.focusing) return 'focus';
  if (activity.happyUntil > now) return 'happy';
  if (activity.playing) return 'music';
  if (activity.hovered) return 'curious';
  if (now - activity.lastInteraction >= 120000) return 'sleep';
  return 'calm';
}

// Original small-format interpretation of Órbito. Inline vector layers permit
// precise per-skin colors without remote assets, canvas filters or font glyphs.
export const art = `<svg fill="none" class="orbito-art" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
<g class="orbito-float">
 <g class="orbito-antennas" stroke="var(--orbito-shade)" stroke-width="1.5" stroke-linecap="round">
  <path d="M16 13 13 7 9 5M25 13 28 7 31 5"/>
  <path d="m8 2 3 2-1 3H6L5 4Z" fill="var(--orbito-ring)" stroke="var(--orbito-outline)" stroke-width=".7"/>
  <path d="m31 2 3 2-1 3h-4l-1-3Z" fill="var(--orbito-ring)" stroke="var(--orbito-outline)" stroke-width=".7"/>
 </g>
 <path d="M14 33v3h5v-3m5 0v3h5v-4" fill="var(--orbito-shade)" stroke="var(--orbito-outline)" stroke-width=".7"/>
 <ellipse cx="20" cy="24" rx="17" ry="5" transform="rotate(-15 20 24)" stroke="var(--orbito-ring)" stroke-width="2.2"/>
 <path d="M8 21c0-7 5-11 12-11s12 5 12 12c0 8-5 12-12 12S8 29 8 21Z" fill="var(--orbito-body)" stroke="var(--orbito-outline)" stroke-width="1"/>
 <path d="M10 25c3 7 14 9 21 0-2 7-6 9-11 9s-9-3-10-9Z" fill="var(--orbito-shade)"/>
 <path d="M12 16c2-3 6-5 11-4" stroke="var(--orbito-light)" stroke-width="1.5" stroke-linecap="round"/>
 <circle cx="13" cy="17" r="1.6" fill="var(--orbito-shade)"/><circle cx="16" cy="14" r="1" fill="var(--orbito-shade)"/>
 <g class="orbito-face face-calm face-reminder face-transfer" fill="var(--orbito-eye)">
  <ellipse cx="16" cy="21" rx="1.7" ry="2.3"/><ellipse cx="25" cy="20" rx="1.7" ry="2.3"/>
  <path d="M19 25q2 2 4-1" fill="none" stroke="var(--orbito-eye)" stroke-width="1.2" stroke-linecap="round"/>
 </g>
 <g class="orbito-face face-happy" stroke="var(--orbito-eye)" stroke-width="1.5" stroke-linecap="round">
  <path d="M14 21q2-4 4 0m5-1q2-4 4 0"/><path d="M19 25q2 5 5-1Z" fill="var(--orbito-eye)"/>
 </g>
 <g class="orbito-face face-music" stroke="var(--orbito-eye)" stroke-width="1.5" stroke-linecap="round">
  <path d="M14 20q2 4 4 0m5-1q2 4 4 0m-8 6q2 2 4-1"/>
 </g>
 <g class="orbito-face face-focus" fill="var(--orbito-eye)" stroke="var(--orbito-eye)" stroke-width="1.3" stroke-linecap="round">
  <path d="m13 18 5 1m5 0 5-2M19 26h4"/><path d="M14 19v4h3v-4m7-1v4h3v-4"/>
 </g>
 <g class="orbito-face face-curious" fill="var(--orbito-eye)">
  <ellipse cx="16" cy="20" rx="1.7" ry="2.3"/><ellipse cx="25" cy="19" rx="2" ry="2.7"/><ellipse cx="22" cy="25" rx="1.2" ry="1.5"/>
 </g>
 <g class="orbito-face face-sleep" stroke="var(--orbito-eye)" stroke-width="1.3" stroke-linecap="round">
  <path d="M13 21q2 3 5 0m5-1q2 3 5 0"/><circle cx="21" cy="26" r="1" fill="var(--orbito-eye)"/>
 </g>
 <g class="orbito-cheeks" fill="var(--orbito-cheek)"><ellipse cx="12.5" cy="24" rx="2" ry="1"/><ellipse cx="29" cy="23" rx="2" ry="1"/></g>
 <path d="M3.5 28c3 4 24 0 33-9" stroke="var(--orbito-ring)" stroke-width="2.3" stroke-linecap="round"/>
 <g class="orbito-accessory accessory-music" stroke="var(--orbito-outline)" stroke-width="1">
  <path d="M8 20c-1-14 25-15 25-1" fill="none" stroke="var(--orbito-ring)" stroke-width="2"/>
  <rect x="6" y="18" width="4" height="7" rx="1" fill="var(--orbito-ring)"/><rect x="30" y="17" width="4" height="7" rx="1" fill="var(--orbito-ring)"/>
 </g>
 <g class="orbito-accessory accessory-focus" stroke="var(--orbito-outline)" stroke-width="1"><circle cx="34" cy="11" r="4" fill="var(--orbito-ring)"/><path d="M34 8v3h2"/></g>
 <g class="orbito-accessory accessory-curious" fill="none" stroke="var(--orbito-ring)" stroke-width="1.7" stroke-linecap="round"><path d="M33 11c0-3 5-3 5 0 0 2-3 1-3 4m0 3v.2"/></g>
 <g class="orbito-accessory accessory-reminder" fill="var(--orbito-ring)" stroke="var(--orbito-outline)" stroke-width=".8"><path d="M31 13h7l-1-2V9c0-4-5-4-5 0v2Z"/><circle cx="34.5" cy="15" r="1"/></g>
 <g class="orbito-accessory accessory-transfer" stroke="var(--orbito-outline)" stroke-width=".8"><path d="M16 26h9l4 4v9H16Z" fill="var(--orbito-ring)"/><path d="M25 26v4h4M19 33h7m-7 3h5" fill="none"/><circle cx="15" cy="32" r="2" fill="var(--orbito-body)"/><circle cx="30" cy="32" r="2" fill="var(--orbito-body)"/></g>
 <g class="orbito-accessory accessory-sleep" stroke="var(--orbito-ring)" stroke-width="1.1" stroke-linecap="square"><path d="M31 13h4l-4 4h4m0-9h4l-4 4h4"/></g>
</g></svg>`;
