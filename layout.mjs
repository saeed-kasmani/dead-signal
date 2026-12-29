import { readFileSync } from 'node:fs'
const text = readFileSync('arena/layout.blood', 'utf8')
export const layout = Object.fromEntries(
  Array.from(text.matchAll(/pub const (\w+): \w+ = ([\d.]+)/g), (m) => [m[1], Number(m[2])]),
)
