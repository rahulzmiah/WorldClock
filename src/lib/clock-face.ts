const SIZE = 64;
const CENTER = SIZE / 2;
// Raycast draws the gauge's thin track, which serves as the face's circle, around an icon about 16pt
// across. 4 units here are 1pt on screen, so the hands are 1pt thick.
const STROKE = 4;
const HOUR_HAND = 18;
const MINUTE_HAND = 29;

/** Clockwise angles from 12 o'clock, in degrees, for the hands of a 12-hour face. */
export function handAngles(minutesIntoDay: number): { hour: number; minute: number } {
  return { hour: ((minutesIntoDay % 720) / 720) * 360, minute: (minutesIntoDay % 60) * 6 };
}

function tip(angle: number, length: number): string {
  const radians = (angle * Math.PI) / 180;
  return `${(CENTER + length * Math.sin(radians)).toFixed(2)},${(CENTER - length * Math.cos(radians)).toFixed(2)}`;
}

/**
 * The hour and minute hands of a clock as markup: one line from the hour tip through the centre to the
 * minute tip. Black, so the host can tint it; the host supplies the circle.
 */
export function clockHandsSvg(minutesIntoDay: number): string {
  const { hour, minute } = handAngles(minutesIntoDay);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">` +
    `<polyline points="${tip(hour, HOUR_HAND)} ${CENTER},${CENTER} ${tip(minute, MINUTE_HAND)}" ` +
    `fill="none" stroke="black" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  );
}

export function clockHandsDataUri(minutesIntoDay: number): string {
  return `data:image/svg+xml;base64,${Buffer.from(clockHandsSvg(minutesIntoDay)).toString("base64")}`;
}
