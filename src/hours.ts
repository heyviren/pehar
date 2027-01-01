// Time of day: how much of each baked light (day, dusk, night, morning) is showing at an hour.
const KEYS: [number, number[]][] = [
  [14, [1, 0, 0, 0]], [16.6, [1, 0, 0, 0]], [17.8, [.6, .5, 0, 0]], [18.6, [0, 1, .5, 0]], [19.6, [0, .35, .95, 0]], [20.6, [0, 0, 1, 0]],
  [28.5, [0, 0, 1, 0]], [30, [0, 0, .55, .45]], [31, [0, 0, .08, 1]], [32, [0, 0, 0, 1]], [34.6, [.85, 0, 0, .15]], [36, [1, 0, 0, 0]], [40, [1, 0, 0, 0]]]
export const weights = (h: number, out = [0, 0, 0, 0]) => {
  let i = 0; while (i < KEYS.length - 2 && h > KEYS[i + 1][0]) i++
  const [a, A] = KEYS[i], [b, B] = KEYS[i + 1], t = Math.min(1, Math.max(0, (h - a) / (b - a))), k = t * t * (3 - 2 * t)
  for (let j = 0; j < 4; j++) out[j] = A[j] + (B[j] - A[j]) * k
  return out
}
