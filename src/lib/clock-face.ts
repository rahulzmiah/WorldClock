const SIZE = 64;
const CENTER = SIZE / 2;
// Raycast draws the gauge ring that serves as the face's circle, about 3pt thick around a 16pt icon.
// This stroke makes the hands the same thickness as that ring once the icon is scaled down.
const STROKE = 12;
const HOUR_HAND = 14;
const MINUTE_HAND = CENTER - STROKE / 2 - 1;

/** Clockwise angles from 12 o'clock, in degrees, for the hands of a 12-hour face. */
export function handAngles(minutesIntoDay: number): { hour: number; minute: number } {
  return { hour: ((minutesIntoDay % 720) / 720) * 360, minute: (minutesIntoDay % 60) * 6 };
}

function hand(angle: number, length: number): string {
  const radians = (angle * Math.PI) / 180;
  const x = (CENTER + length * Math.sin(radians)).toFixed(2);
  const y = (CENTER - length * Math.cos(radians)).toFixed(2);
  return `<line x1="${CENTER}" y1="${CENTER}" x2="${x}" y2="${y}"/>`;
}

/** The hour and minute hands of a clock, as markup. Black, so the host can tint it; the host supplies the circle. */
export function clockHandsSvg(minutesIntoDay: number): string {
  const { hour, minute } = handAngles(minutesIntoDay);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" ` +
    `fill="none" stroke="black" stroke-width="${STROKE}" stroke-linecap="round">` +
    `${hand(hour, HOUR_HAND)}${hand(minute, MINUTE_HAND)}</svg>`
  );
}

export function clockHandsDataUri(minutesIntoDay: number): string {
  return `data:image/svg+xml;base64,${Buffer.from(clockHandsSvg(minutesIntoDay)).toString("base64")}`;
}
