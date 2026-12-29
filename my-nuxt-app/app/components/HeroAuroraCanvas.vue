<template>
  <div class="aurora-stage" aria-hidden="true">
    <canvas ref="canvasRef" class="aurora-canvas" />
  </div>
  <button
    v-if="showControl"
    type="button"
    class="aurora-motion-toggle"
    :class="{ 'is-paused': isPaused }"
    @click="toggleMotion"
  >
    <span class="toggle-indicator" aria-hidden="true" />
    <span>{{ isPaused ? '播放背景动效' : '暂停背景动效' }}</span>
  </button>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

withDefaults(defineProps<{ showControl?: boolean }>(), { showControl: true })

const canvasRef = ref<HTMLCanvasElement | null>(null)
const isPaused = ref(false)

let rafId = 0
let reducedQuery: MediaQueryList | null = null
let resizeHandler: (() => void) | null = null
let pointerMoveHandler: ((e: PointerEvent) => void) | null = null
let visibilityHandler: (() => void) | null = null
let reducedChangeHandler: (() => void) | null = null

let drawFrame: ((dt: number) => void) | null = null
let userPaused = false
let lastTs = 0

const stopLoop = () => {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

const startLoop = () => {
  if (rafId || !drawFrame || userPaused || reducedQuery?.matches || document.hidden) return
  lastTs = performance.now()
  const tick = (now: number) => {
    const dt = Math.min((now - lastTs) / 1000, 0.05)
    lastTs = now
    drawFrame?.(dt)
    rafId = requestAnimationFrame(tick)
  }
  rafId = requestAnimationFrame(tick)
}

const syncPausedState = () => {
  isPaused.value = userPaused || Boolean(reducedQuery?.matches)
}

const toggleMotion = () => {
  userPaused = !userPaused
  syncPausedState()
  if (isPaused.value) {
    stopLoop()
    drawFrame?.(0)
  } else {
    startLoop()
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d', { alpha: true })
  if (!ctx) return

  reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  syncPausedState()

  let width = 0
  let height = 0
  let dpr = 1
  let time = 0

  const pointer = { nx: 0, ny: 0, sx: 0, sy: 0 }

  interface Motes {
    u: number
    v: number
    vx: number
    vy: number
    r: number
    phase: number
    speed: number
    hue: string
    isSpark: boolean
  }

  const palette = [
    'rgba(0, 113, 227, ',
    'rgba(94, 92, 230, ',
    'rgba(124, 92, 255, ',
    'rgba(8, 145, 178, ',
  ]

  const motes: Motes[] = Array.from({ length: 58 }, (_, idx) => ({
    u: Math.random(),
    v: Math.random() * 0.82,
    vx: (Math.random() - 0.5) * 0.008,
    vy: -0.004 - Math.random() * 0.009,
    r: idx % 9 === 0 ? 4.4 : 1.4 + Math.random() * 2.2,
    phase: Math.random() * Math.PI * 2,
    speed: 0.35 + Math.random() * 0.55,
    hue: palette[idx % palette.length]!,
    isSpark: idx % 9 === 0,
  }))

  const resize = () => {
    const parent = canvas.parentElement
    width = Math.max(320, parent?.clientWidth || window.innerWidth)
    height = Math.max(520, parent?.clientHeight || 720)
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const drawRibbonOrb = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    colorInner: string,
    colorOuter: string
  ) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, ry / rx)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
    g.addColorStop(0, colorInner)
    g.addColorStop(1, colorOuter)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, rx, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const drawFourPointSpark = (x: number, y: number, size: number, colorPrefix: string, alpha: number) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = `${colorPrefix}${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.moveTo(0, -size)
    ctx.quadraticCurveTo(size * 0.16, -size * 0.16, size, 0)
    ctx.quadraticCurveTo(size * 0.16, size * 0.16, 0, size)
    ctx.quadraticCurveTo(-size * 0.16, size * 0.16, -size, 0)
    ctx.quadraticCurveTo(-size * 0.16, -size * 0.16, 0, -size)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  drawFrame = (dt: number) => {
    if (dt > 0) {
      time += dt
      const ease = 1 - Math.exp(-3.2 * dt)
      pointer.sx += (pointer.nx - pointer.sx) * ease
      pointer.sy += (pointer.ny - pointer.sy) * ease
    }

    ctx.clearRect(0, 0, width, height)

    const px = pointer.sx * 26
    const py = pointer.sy * 18

    // Soft Gemini multi-spectral luminous aurora mesh on Apple porcelain sky
    drawRibbonOrb(
      width * 0.34 + Math.sin(time * 0.32) * 38 + px,
      height * 0.14 + Math.cos(time * 0.25) * 20 + py,
      Math.max(width * 0.34, 340),
      Math.max(height * 0.36, 260),
      'rgba(66, 133, 244, 0.14)',
      'rgba(66, 133, 244, 0)'
    )
    drawRibbonOrb(
      width * 0.67 + Math.cos(time * 0.28) * 42 - px * 0.8,
      height * 0.18 + Math.sin(time * 0.31) * 22 + py,
      Math.max(width * 0.32, 320),
      Math.max(height * 0.34, 240),
      'rgba(139, 92, 246, 0.12)',
      'rgba(139, 92, 246, 0)'
    )
    drawRibbonOrb(
      width * 0.52 + Math.sin(time * 0.22 + 1.4) * 48 + px * 0.5,
      height * 0.38 + Math.cos(time * 0.26) * 18 - py * 0.6,
      Math.max(width * 0.3, 280),
      Math.max(height * 0.28, 200),
      'rgba(6, 182, 212, 0.085)',
      'rgba(6, 182, 212, 0)'
    )

    // Delicate floating molecular stardust motes & Gemini 4-point sparkles
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i]!
      if (dt > 0) {
        m.u += m.vx * dt
        m.v += m.vy * dt
        if (m.v < -0.05) {
          m.v = 0.86
          m.u = Math.random()
        }
        if (m.u < -0.04) m.u = 1.04
        if (m.u > 1.04) m.u = -0.04
      }

      const x = m.u * width + Math.sin(time * m.speed + m.phase) * 12 + px * 0.35
      const y = m.v * height + py * 0.25
      const fadeY = Math.sin(Math.min(Math.max(m.v / 0.86, 0), 1) * Math.PI)
      const pulse = 0.58 + 0.42 * Math.sin(time * m.speed * 1.4 + m.phase)
      const alpha = (m.isSpark ? 0.42 : 0.28) * fadeY * pulse

      if (alpha < 0.02) continue

      if (m.isSpark) {
        drawFourPointSpark(x, y, m.r * (0.9 + 0.2 * pulse), m.hue, alpha)
      } else {
        ctx.fillStyle = `${m.hue}${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(x, y, m.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  resize()
  drawFrame(0)
  startLoop()

  resizeHandler = () => {
    resize()
    drawFrame?.(0)
  }
  pointerMoveHandler = (e: PointerEvent) => {
    pointer.nx = (e.clientX / window.innerWidth - 0.5) * 2
    pointer.ny = (e.clientY / window.innerHeight - 0.5) * 2
  }
  visibilityHandler = () => {
    if (document.hidden) stopLoop()
    else startLoop()
  }
  reducedChangeHandler = () => {
    syncPausedState()
    if (isPaused.value) {
      stopLoop()
      drawFrame?.(0)
    } else {
      startLoop()
    }
  }

  window.addEventListener('resize', resizeHandler, { passive: true })
  window.addEventListener('pointermove', pointerMoveHandler, { passive: true })
  document.addEventListener('visibilitychange', visibilityHandler)
  reducedQuery.addEventListener('change', reducedChangeHandler)
})

onBeforeUnmount(() => {
  stopLoop()
  if (resizeHandler) window.removeEventListener('resize', resizeHandler)
  if (pointerMoveHandler) window.removeEventListener('pointermove', pointerMoveHandler)
  if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler)
  if (reducedQuery && reducedChangeHandler) {
    reducedQuery.removeEventListener('change', reducedChangeHandler)
  }
})
</script>

<style scoped>
.aurora-stage {
  position: absolute;
  inset-block-start: 0;
  inset-inline: 0;
  height: 780px;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
  mask-image: linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%);
}

.aurora-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.aurora-motion-toggle {
  position: fixed;
  inset-block-end: 18px;
  inset-inline-start: 20px;
  z-index: 90;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 13px;
  min-height: 32px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.08);
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  color: #6e6e73;
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 550;
  cursor: pointer;
  box-shadow: 0 4px 16px -6px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  transition: color 0.18s ease, border-color 0.18s ease, background-color 0.18s ease;
}

.aurora-motion-toggle:hover {
  color: #1d1d1f;
  background: rgba(255, 255, 255, 0.94);
  border-color: rgba(0, 113, 227, 0.24);
}

.toggle-indicator {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0071e3, #7c5cff);
  box-shadow: 0 0 8px rgba(0, 113, 227, 0.5);
}

.aurora-motion-toggle.is-paused .toggle-indicator {
  background: #86868b;
  box-shadow: none;
}

@media (max-width: 768px) {
  .aurora-motion-toggle {
    inset-block-end: 12px;
    inset-inline-start: 12px;
  }
}
</style>
