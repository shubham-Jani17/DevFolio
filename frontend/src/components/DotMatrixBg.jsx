import { useEffect, useRef } from 'react'

export default function DotMatrixBg() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const container = canvas.parentElement
    if (!container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    if (reducedMotion) return

    const CELL = 12
    const DOT = 3
    const RADIUS = 160
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let seeds = new Float32Array(0)
    let rafId = 0

    const pointer = {
      x: -9999,
      y: -9999,
      tx: -9999,
      ty: -9999,
      strength: 0,
      active: false,
    }

    const resize = () => {
      const rect = container.getBoundingClientRect()
      const w = Math.max(1, Math.floor(rect.width))
      const h = Math.max(1, Math.floor(container.scrollHeight))
      if (w === width && h === height) return

      width = w
      height = h
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      cols = Math.ceil(w / CELL) + 1
      rows = Math.ceil(h / CELL) + 1
      seeds = new Float32Array(cols * rows)

      for (let i = 0; i < cols * rows; i++) {
        const n = Math.sin(i * 12.9898 + 78.233) * 43758.5453
        seeds[i] = n - Math.floor(n)
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      if (pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * 0.18
        pointer.y += (pointer.ty - pointer.y) * 0.18
        pointer.strength += (1 - pointer.strength) * 0.16
      } else {
        pointer.strength *= 0.88
      }

      if (pointer.strength > 0.01) {
        const minC = Math.max(0, Math.floor((pointer.x - RADIUS) / CELL))
        const maxC = Math.min(cols - 1, Math.ceil((pointer.x + RADIUS) / CELL))
        const minR = Math.max(0, Math.floor((pointer.y - RADIUS) / CELL))
        const maxR = Math.min(rows - 1, Math.ceil((pointer.y + RADIUS) / CELL))

        for (let r = minR; r <= maxR; r++) {
          const py = r * CELL
          const dy = py - pointer.y

          for (let c = minC; c <= maxC; c++) {
            // Organic dot density inside cursor radius (~68% of grid cells)
            if (seeds[r * cols + c] > 0.68) continue

            const px = c * CELL
            const dx = px - pointer.x
            const distSq = dx * dx + dy * dy
            if (distSq >= RADIUS * RADIUS) continue

            const dist = Math.sqrt(distSq)
            const falloff = Math.pow(1 - dist / RADIUS, 1.5)
            const alpha = falloff * 0.72 * pointer.strength
            if (alpha <= 0.01) continue

            const size = DOT + falloff * 0.85
            const nudge = falloff * 3
            const offsetX = dist > 1 ? (dx / dist) * nudge : 0
            const offsetY = dist > 1 ? (dy / dist) * nudge : 0

            ctx.fillStyle = `rgba(59, 130, 246, ${alpha.toFixed(3)})`
            ctx.beginPath()
            ctx.arc(px + offsetX, py + offsetY, size * 0.5, 0, Math.PI * 2)
            ctx.fill()
          }
        }

        rafId = window.requestAnimationFrame(draw)
      } else {
        pointer.strength = 0
        rafId = 0
      }
    }

    const startLoop = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(draw)
      }
    }

    const handlePointerMove = (event) => {
      const rect = container.getBoundingClientRect()
      const nx = event.clientX - rect.left
      const ny = event.clientY - rect.top
      if (!pointer.active) {
        pointer.x = nx
        pointer.y = ny
      }
      pointer.tx = nx
      pointer.ty = ny
      pointer.active = true
      startLoop()
    }

    const handlePointerLeave = () => {
      pointer.active = false
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container)

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerleave', handlePointerLeave)

    return () => {
      observer.disconnect()
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerleave', handlePointerLeave)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return <canvas ref={canvasRef} className="dot-matrix-bg" aria-hidden="true" />
}
