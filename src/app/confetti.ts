// Pixel confetti: square "bits" thrown up from a point and pulled down by gravity,
// drawn on a temporary full-screen canvas that removes itself when the burst is over.
const COLORS = ["#ffb02e", "#ece8df", "#b06cff", "#5fd38d", "#ff6b5a"]
const GRAVITY = 1400 // px/s²
const DRAG = 0.985
const LIFETIME_MS = 1800
const PIXEL_SIZES = [4, 6, 8]

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
}

export function confetti(origin: { x: number; y: number }, count: number) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return

  const canvas = document.createElement("canvas")
  canvas.className = "confetti"
  canvas.setAttribute("aria-hidden", "true")
  const ratio = Math.min(devicePixelRatio, 2)
  canvas.width = innerWidth * ratio
  canvas.height = innerHeight * ratio
  document.body.append(canvas)
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas.remove()
  ctx.scale(ratio, ratio)

  const bits: Bit[] = Array.from({ length: count }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9
    const speed = 450 + Math.random() * 650
    return {
      x: origin.x,
      y: origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: PIXEL_SIZES[Math.floor(Math.random() * PIXEL_SIZES.length)],
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }
  })

  const startedAt = performance.now()
  let last = startedAt

  function frame(now: number) {
    const dt = (now - last) / 1000
    last = now
    const age = now - startedAt
    ctx!.clearRect(0, 0, innerWidth, innerHeight)
    ctx!.globalAlpha = Math.max(0, 1 - age / LIFETIME_MS)

    for (const bit of bits) {
      bit.vy += GRAVITY * dt
      bit.vx *= DRAG
      bit.x += bit.vx * dt
      bit.y += bit.vy * dt
      ctx!.fillStyle = bit.color
      // Snap to whole pixels so the bits stay crisp squares
      ctx!.fillRect(Math.round(bit.x), Math.round(bit.y), bit.size, bit.size)
    }

    if (age < LIFETIME_MS) requestAnimationFrame(frame)
    else canvas.remove()
  }

  requestAnimationFrame(frame)
}
