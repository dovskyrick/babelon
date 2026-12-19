import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Scene, { GROW_R } from './Scene.jsx'
import { createMaze } from './maze.js'
import { randomPage, pickWord, SHOWN, LINES } from './babel.js'
import Rorschach from './Rorschach.jsx'
import { rorschach } from './rorschach.js'

const MIN_OPEN = 450 // ms the reader stays up before walking away can dismiss it

// Floor texts open lazily: the page is generated (and its word picked) the first
// time the player steps onto it.
function openPage(book, rng) {
  if (!book.page) {
    const page = randomPage(rng)
    book.page = { ...page, word: pickWord(page.text, rng) }
  }
  return book.page
}

function TextReader({ book, onClose }) {
  const { addr, from, text, word } = book.page
  const hex = addr.hex.length > 18 ? `${addr.hex.slice(0, 10)}…${addr.hex.slice(-6)}` : addr.hex
  const w = text.slice(word.at, word.at + word.len)
  return (
    <div className="veil" onClick={onClose}>
      <div className="reader" onClick={(e) => e.stopPropagation()}>
        <div className="addr">
          <span title={`hexagon ${addr.hex}`}>Hexagon <b>{hex}</b></span>
          <span>Wall <b>{addr.wall}</b></span><span>Shelf <b>{addr.shelf}</b></span>
          <span>Volume <b>{addr.volume}</b></span><span>Page <b>{addr.page}</b></span>
        </div>
        <div className="lines">lines {from + 1}–{from + SHOWN} of {LINES}</div>
        <p className="page">
          {text.slice(0, word.at)}<mark>{w}</mark>{text.slice(word.at + word.len)}
        </p>
        <div className="foot">
          <span>The word: <mark>{w}</mark></span>
          <button onClick={onClose}>Close · Esc</button>
        </div>
      </div>
    </div>
  )
}

function BlotReader({ painting, onClose }) {
  const { addr, from, text } = painting.page
  const hex = addr.hex.length > 18 ? `${addr.hex.slice(0, 10)}…${addr.hex.slice(-6)}` : addr.hex
  const blobs = useMemo(() => rorschach(text), [text])
  return (
    <div className="veil" onClick={onClose}>
      <div className="reader roshach" onClick={(e) => e.stopPropagation()}>
        <div className="addr">
          <span title={`hexagon ${addr.hex}`}>Hexagon <b>{hex}</b></span>
          <span>Wall <b>{addr.wall}</b></span><span>Shelf <b>{addr.shelf}</b></span>
          <span>Volume <b>{addr.volume}</b></span><span>Page <b>{addr.page}</b></span>
        </div>
        <div className="lines">lines {from + 1}–{from + SHOWN} of {LINES} · the blot below is mapped from these characters</div>
        <div className="blot">
          <div className="ghost" aria-hidden="true">{text}</div>
          <Rorschach blobs={blobs} />
        </div>
        <div className="foot">
          <span>Every page paints a different blot</span>
          <button onClick={onClose}>Close · Esc</button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const gRef = useRef(null)
  if (!gRef.current) {
    const maze = createMaze((Math.random() * 2 ** 32) >>> 0)
    maze.grow(0, 0, GROW_R)
    gRef.current = {
      maze,
      player: { current: { x: 0, z: 0, face: Math.PI } },
      cell: { current: [0, 0] },
      keys: { current: {} },
      paused: { current: false },
      dismissed: { current: null },
      openedAt: { current: 0 },
      walked: new Set(['0,0']),
    }
  }
  const G = gRef.current
  if (location.search.includes('debug')) window.babelon = G
  const [version, setVersion] = useState(0)
  const [view, setView] = useState(null) // { kind: 'text' | 'blot', data }
  const [read, setRead] = useState(0)
  const [painted, setPainted] = useState(0)

  const onCell = useCallback((x, y) => {
    G.cell.current = [x, y]
    G.walked.add(x + ',' + y)
    G.maze.grow(x, y, GROW_R)
    setVersion((v) => v + 1)
  }, [G])

  const onBook = useCallback((b) => {
    openPage(b, G.maze.rng)
    if (!b.read) { b.read = true; setRead((n) => n + 1) }
    G.paused.current = true
    G.openedAt.current = performance.now()
    setView({ kind: 'text', data: b })
  }, [G])

  const onPainting = useCallback((p) => {
    if (!p.read) { p.read = true; setPainted((n) => n + 1) }
    G.paused.current = true
    G.openedAt.current = performance.now()
    setView({ kind: 'blot', data: p })
  }, [G])

  const close = useCallback(() => {
    G.dismissed.current = view?.data ?? null
    G.paused.current = false
    setView(null)
  }, [G, view])

  // Walking away (or tapping a movement key) dismisses the reader, but only
  // after a short grace period so it can't vanish the instant it appears.
  const closeOnMove = useCallback(() => {
    if (performance.now() - G.openedAt.current < MIN_OPEN) return
    close()
  }, [G, close])

  useEffect(() => {
    const down = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (k.startsWith('Arrow')) e.preventDefault()
      G.keys.current[k] = true
      if (e.repeat) return // auto-repeat shouldn't dismiss the reader
      if (view) {
        if (k === 'Escape' || k === 'Enter' || k === ' ') { e.preventDefault(); close() }
        else if (k.startsWith('Arrow') || 'wasd'.includes(k)) closeOnMove()
      }
    }
    const up = (e) => { G.keys.current[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false }
    const blur = () => { G.keys.current = {} }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [G, view, close, closeOnMove])

  // on-screen arrows for touch devices
  const hold = (k) => ({
    onPointerDown: (e) => { e.preventDefault(); if (view) closeOnMove(); G.keys.current[k] = true },
    onPointerUp: () => { G.keys.current[k] = false },
    onPointerLeave: () => { G.keys.current[k] = false },
  })

  return (
    <div className="app">
      <Scene g={G} version={version} onCell={onCell} onBook={onBook} onPainting={onPainting} />
      <div className="panel">
        <div className="title">Babelon</div>
        <div>Rooms walked <b>{G.walked.size}</b> · Texts read <b>{read}</b> · Paintings <b>{painted}</b></div>
        <div className="hint">Arrow keys or WASD to move. Step onto a glowing text to read it, or walk into a wall painting to view its blot.</div>
      </div>
      <div className="pad">
        <button {...hold('ArrowUp')} className="up">▲</button>
        <button {...hold('ArrowLeft')} className="left">◀</button>
        <button {...hold('ArrowDown')} className="down">▼</button>
        <button {...hold('ArrowRight')} className="right">▶</button>
      </div>
      {view?.kind === 'text' && <TextReader book={view.data} onClose={close} />}
      {view?.kind === 'blot' && <BlotReader painting={view.data} onClose={close} />}
    </div>
  )
}
