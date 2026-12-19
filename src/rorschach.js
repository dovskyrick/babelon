// rorschach.js — a deterministic "Rorschach" inkblot mapped directly from a
// page of the Library of Babel.
//
// The inkblot is a symmetric arrangement of overlapping ellipses, each one a
// 2D Gaussian (a centre + a covariance) plotted on a flat map. The characters
// of the page are mapped to those parameters: the page is split into one block
// per Gaussian and each block's letters are read as base-25 digits. Different
// bijections of those digits (multiply by a unit mod 25, then shift) yield the
// centre, orientation, semi-axes and opacity of that Gaussian. The map is
// deterministic, so the same page always paints the same blot and distinct
// pages paint distinct blots.
//
// The number of blobs per size tier is fixed in this file (chosen for the fixed
// 5×80 = 400-character page snippet shown in the reader).

import { ALPHABET } from './babel.js'

export const TIERS = [
  { count: 4, size: 40 }, // few big shapes
  { count: 10, size: 20 }, // medium ones
  { count: 15, size: 9 }, // many small ones
]
export const BLOCKS = TIERS.reduce((n, t) => n + t.count, 0) // 29 Gaussians

const idx = (ch) => {
  const i = ALPHABET.indexOf(ch)
  return i < 0 ? 0 : i
}

// Read `chars` as a base-25 fraction in [0, 1). `mul` must be coprime to 25
// (not a multiple of 5) so `(idx * mul + add) % 25` is a bijection of the
// 25 symbols, giving independent-looking values from the same block.
function frac(chars, mul, add) {
  let x = 0
  for (let i = chars.length - 1; i >= 0; i--) {
    const d = (idx(chars[i]) * mul + add) % 25
    x = (x + d) / 25
  }
  return x
}

// Split `text` into `n` blocks as evenly as possible.
function blocks(text, n) {
  const out = []
  const len = text.length
  for (let i = 0; i < n; i++) {
    const a = Math.floor((i * len) / n)
    const b = Math.floor(((i + 1) * len) / n)
    out.push(text.slice(a, b))
  }
  return out
}

// Returns a list of Gaussians. Each has: cx, cy in [0,1] (centre in the right
// half; the mirror half is drawn by the component), ang (radians), rx/ry
// (semi-axes, so rx:ry encodes the covariance), and op (fill opacity).
export function rorschach(text) {
  const chunks = blocks(text, BLOCKS)
  const blobs = []
  let i = 0
  for (const tier of TIERS) {
    for (let k = 0; k < tier.count; k++) {
      const c = chunks[i++] || ' '
      blobs.push({
        cx: frac(c, 1, 0),
        cy: frac(c, 7, 1),
        ang: frac(c, 13, 2) * Math.PI,
        rx: tier.size * (0.5 + 0.9 * frac(c, 3, 3)),
        ry: tier.size * (0.5 + 0.9 * frac(c, 11, 4)) * (0.35 + 0.65 * frac(c, 17, 5)),
        op: 0.45 + 0.55 * frac(c, 23, 6),
      })
    }
  }
  return blobs
}

// Draw the same symmetric inkblot onto a <canvas> (paper background + mirrored
// ellipses). Used to texture the wall paintings in the 3D scene.
export function blotCanvas(text, W = 320, H = 220) {
  const blobs = rorschach(text)
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  const AXIS = W / 2

  ctx.fillStyle = '#f3edda'
  ctx.fillRect(0, 0, W, H)
  for (const b of blobs) {
    ctx.fillStyle = `rgba(14,11,13,${b.op.toFixed(3)})`
    const right = { x: AXIS + b.cx * AXIS, y: b.cy * H, ang: b.ang }
    const left = { x: W - right.x, y: right.y, ang: -b.ang }
    for (const { x, y, ang } of [right, left]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(ang)
      ctx.beginPath()
      ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }
  // a faint frame so it reads as a painting hung on the wall
  ctx.strokeStyle = 'rgba(43,33,20,0.55)'
  ctx.lineWidth = 6
  ctx.strokeRect(3, 3, W - 6, H - 6)
  return canvas
}
