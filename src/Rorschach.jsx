import { useMemo } from 'react'

// Draw a symmetric inkblot: every Gaussian (ellipse) is drawn once on the right
// half and mirrored across the vertical axis, like a Rorschach card. Ellipses
// are plain vector shapes with solid fills; overlapping fills darken naturally.
const W = 320
const H = 220
const AXIS = W / 2

export default function Rorschach({ blobs }) {
  const shapes = useMemo(() => blobs.map((b, i) => {
    const x = AXIS + b.cx * AXIS
    const y = b.cy * H
    const deg = (b.ang * 180) / Math.PI
    const fill = `rgba(14,11,13,${b.op.toFixed(3)})`
    return {
      key: i,
      right: { x, y, deg, rx: b.rx, ry: b.ry, fill },
      left: { x: W - x, y, deg: -deg, rx: b.rx, ry: b.ry, fill },
    }
  }), [blobs])

  return (
    <svg className="blot-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Rorschach inkblot generated from the page">
      {shapes.map((s) => (
        <g key={s.key}>
          <ellipse cx={s.right.x} cy={s.right.y} rx={s.right.rx} ry={s.right.ry}
            transform={`rotate(${s.right.deg} ${s.right.x} ${s.right.y})`} fill={s.right.fill} />
          <ellipse cx={s.left.x} cy={s.left.y} rx={s.left.rx} ry={s.left.ry}
            transform={`rotate(${s.left.deg} ${s.left.x} ${s.left.y})`} fill={s.left.fill} />
        </g>
      ))}
    </svg>
  )
}
