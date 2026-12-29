<template>
  <div ref="shellRef" class="celestial-hero-bg" @click="handleStageClick">
    <canvas
      ref="canvasRef"
      class="celestial-canvas"
      role="img"
      aria-label="深空宇宙中暖金与冰蓝双轨星尘粒子沿对称弧线优雅流淌，环绕系统主视觉标题"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    mode?: 'iconic' | 'orbit'
    paused?: boolean
  }>(),
  {
    mode: 'iconic',
    paused: false,
  }
)

const emit = defineEmits<{
  'reduced-motion-change': [reduced: boolean]
}>()

const shellRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const TAU = Math.PI * 2
const clamp = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function gaussianRandom() {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(TAU * v)
}

function evalCubicBezier(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number
) {
  const u = 1 - t
  const tt = t * t
  const uu = u * u
  const uuu = uu * u
  const ttt = tt * t
  const x = uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x
  const y = uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
  const dx = 3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x)
  const dy = 3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y)
  const len = Math.hypot(dx, dy) || 1
  return { x, y, tx: dx / len, ty: dy / len, nx: -dy / len, ny: dx / len }
}

function createRadialSprite(size: number, stops: Array<[number, string]>) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const half = size / 2
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half)
  for (const [offset, color] of stops) grad.addColorStop(offset, color)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  return c
}

function createStarFlareSprite(size: number, coreColor: string, midColor: string, outerColor: string) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  const h = size / 2

  const halo = ctx.createRadialGradient(h, h, 0, h, h, h * 0.5)
  halo.addColorStop(0, coreColor)
  halo.addColorStop(0.28, midColor)
  halo.addColorStop(0.65, outerColor)
  halo.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, size, size)

  const drawSpike = (rx: number, ry: number, alpha: number) => {
    ctx.save()
    ctx.translate(h, h)
    ctx.globalAlpha = alpha
    const g = ctx.createLinearGradient(-rx, -ry, rx, ry)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.28, midColor)
    g.addColorStop(0.5, '#ffffff')
    g.addColorStop(0.72, midColor)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    const halfThick = size * 0.03
    if (Math.abs(rx) > Math.abs(ry)) {
      ctx.moveTo(-rx, 0)
      ctx.quadraticCurveTo(0, -halfThick, rx, 0)
      ctx.quadraticCurveTo(0, halfThick, -rx, 0)
    } else {
      ctx.moveTo(0, -ry)
      ctx.quadraticCurveTo(halfThick, 0, 0, ry)
      ctx.quadraticCurveTo(-halfThick, 0, 0, -ry)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  drawSpike(h * 0.96, 0, 0.94)
  drawSpike(0, h * 0.96, 1)

  const core = ctx.createRadialGradient(h, h, 0, h, h, size * 0.14)
  core.addColorStop(0, 'rgba(255,255,255,1)')
  core.addColorStop(0.45, coreColor)
  core.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(h, h, size * 0.14, 0, TAU)
  ctx.fill()
  return c
}

let triggerBurst: ((clientX: number, clientY: number) => void) | null = null
let updateLoopState: (() => void) | null = null
let cleanupEngine: (() => void) | null = null

const handleStageClick = (e: MouseEvent) => {
  triggerBurst?.(e.clientX, e.clientY)
}

watch(
  () => [props.mode, props.paused],
  () => {
    updateLoopState?.()
  }
)

onMounted(() => {
  const canvas = canvasRef.value
  const shell = shellRef.value
  if (!canvas || !shell) return
  const ctx = canvas.getContext('2d', { alpha: true })
  if (!ctx) return

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  emit('reduced-motion-change', reducedQuery.matches)

  let width = 0
  let height = 0
  let dpr = 1
  let stageW = 0
  let stageH = 0
  let stageOriginX = 0
  let orbitMix = props.mode === 'orbit' ? 1 : 0
  let orbitAngle = -0.35
  let time = 0
  let lastTs = 0
  let rafId = 0

  const pointer = {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    normX: 0,
    normY: 0,
    smoothNormX: 0,
    smoothNormY: 0,
  }

  const sprites = {
    solCore: createRadialSprite(48, [
      [0, 'rgba(255, 255, 252, 1)'],
      [0.36, 'rgba(255, 246, 220, 0.98)'],
      [0.6, 'rgba(255, 214, 138, 0.54)'],
      [1, 'rgba(255, 174, 66, 0)'],
    ]),
    solWarm: createRadialSprite(48, [
      [0, 'rgba(255, 244, 210, 1)'],
      [0.42, 'rgba(255, 206, 118, 0.84)'],
      [0.72, 'rgba(232, 152, 54, 0.22)'],
      [1, 'rgba(200, 110, 24, 0)'],
    ]),
    astraCore: createRadialSprite(48, [
      [0, 'rgba(255, 255, 255, 1)'],
      [0.36, 'rgba(218, 242, 255, 0.98)'],
      [0.58, 'rgba(116, 198, 255, 0.6)'],
      [1, 'rgba(72, 114, 245, 0)'],
    ]),
    astraCool: createRadialSprite(48, [
      [0, 'rgba(232, 246, 255, 1)'],
      [0.42, 'rgba(148, 196, 255, 0.84)'],
      [0.72, 'rgba(124, 92, 255, 0.26)'],
      [1, 'rgba(56, 82, 210, 0)'],
    ]),
    flareGold: createStarFlareSprite(
      96,
      'rgba(255, 252, 238, 1)',
      'rgba(255, 224, 152, 0.86)',
      'rgba(255, 188, 88, 0.22)'
    ),
    flareBlue: createStarFlareSprite(
      96,
      'rgba(246, 252, 255, 1)',
      'rgba(164, 220, 255, 0.88)',
      'rgba(124, 92, 255, 0.22)'
    ),
  }

  interface BgStar {
    u: number
    v: number
    r: number
    alpha: number
    twinkleFreq: number
    twinklePhase: number
    tint: 'cool' | 'warm'
    depth: number
  }

  interface StreamParticle {
    streamType: 'sol' | 'astra'
    s: number
    speed: number
    lateral: number
    lateralDrift: number
    swirlFreq: number
    swirlPhase: number
    swirlAmp: number
    size: number
    tier: number
    warmVariant: boolean
    alphaBase: number
    twinkleFreq: number
    twinklePhase: number
    ox: number
    oy: number
    vx: number
    vy: number
  }

  interface BurstParticle {
    x: number
    y: number
    vx: number
    vy: number
    life: number
    maxLife: number
    size: number
    isFlare: boolean
    streamType: 'sol' | 'astra'
  }

  let bgStars: BgStar[] = []
  let solParticles: StreamParticle[] = []
  let astraParticles: StreamParticle[] = []
  const burstParticles: BurstParticle[] = []

  const toScreen = (u: number, v: number) => ({
    x: stageOriginX + u * stageW,
    y: v * stageH,
  })

  const createStreamParticle = (streamType: 'sol' | 'astra', initialS?: number): StreamParticle => {
    const rand = Math.random()
    let tier = 0
    if (rand > 0.945) tier = 2
    else if (rand > 0.58) tier = 1

    const size =
      tier === 2
        ? lerp(16, 32, Math.random())
        : tier === 1
        ? lerp(3.8, 8.8, Math.pow(Math.random(), 1.3))
        : lerp(1.5, 3.5, Math.random())

    return {
      streamType,
      s: initialS !== undefined ? initialS : Math.random() * 0.04,
      speed: lerp(0.04, 0.102, Math.random()) * (tier === 2 ? 0.78 : 1),
      lateral: gaussianRandom() * (Math.random() > 0.84 ? 1.5 : 0.7),
      lateralDrift: lerp(-0.07, 0.07, Math.random()),
      swirlFreq: lerp(0.6, 1.7, Math.random()),
      swirlPhase: Math.random() * TAU,
      swirlAmp: lerp(2.2, 10, Math.random()),
      size,
      tier,
      warmVariant: Math.random() > 0.36,
      alphaBase:
        tier === 2
          ? lerp(0.84, 1.0, Math.random())
          : tier === 1
          ? lerp(0.7, 0.98, Math.random())
          : lerp(0.36, 0.82, Math.random()),
      twinkleFreq: lerp(0.36, 1.18, Math.random()),
      twinklePhase: Math.random() * TAU,
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0,
    }
  }

  const resize = () => {
    const rect = shell.getBoundingClientRect()
    width = Math.max(320, Math.round(rect.width))
    height = Math.max(540, Math.round(rect.height))
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    stageH = height
    stageW = clamp(width, height * 1.08, height * 1.62)
    stageOriginX = (width - stageW) * 0.5
  }

  const initParticles = () => {
    const density = clamp((width * height) / (1360 * 820), 0.52, 1.12)
    const bgCount = Math.round(240 * density)
    const streamCount = Math.round(660 * density)

    bgStars = Array.from({ length: bgCount }, () => ({
      u: Math.random(),
      v: Math.random(),
      r: lerp(0.45, 1.35, Math.pow(Math.random(), 2.2)),
      alpha: lerp(0.14, 0.54, Math.random()),
      twinkleFreq: lerp(0.18, 0.62, Math.random()),
      twinklePhase: Math.random() * TAU,
      tint: Math.random() > 0.38 ? 'cool' : 'warm',
      depth: lerp(0.25, 1, Math.random()),
    }))

    solParticles = Array.from({ length: streamCount }, () =>
      createStreamParticle('sol', Math.pow(Math.random(), 1.18))
    )
    astraParticles = Array.from({ length: streamCount }, () =>
      createStreamParticle('astra', Math.pow(Math.random(), 1.16))
    )
  }

  const sampleCurve = (streamType: 'sol' | 'astra', s: number, breathT: number, mix: number) => {
    const solDx = Math.sin(breathT * 0.45) * 0.0045
    const solDy = Math.cos(breathT * 0.36) * 0.0052
    const astraDx = Math.sin(breathT * 0.42 + Math.PI) * 0.0045
    const astraDy = Math.cos(breathT * 0.34 + Math.PI) * 0.0052

    // Frame the centered Gemini Hero typography cleanly with wide graceful arcs
    const iconicPt =
      streamType === 'sol'
        ? evalCubicBezier(
            toScreen(0.76 + solDx, 0.28 + solDy),
            toScreen(0.56, 0.11),
            toScreen(0.18, 0.10),
            toScreen(-0.08, 0.42),
            s
          )
        : evalCubicBezier(
            toScreen(0.24 + astraDx, 0.77 + astraDy),
            toScreen(0.42, 0.92),
            toScreen(0.78, 0.92),
            toScreen(1.08, 0.54),
            s
          )

    if (mix <= 0.001) return iconicPt

    const centerX = width * 0.5
    const centerY = height * 0.51
    const rx = stageW * 0.47
    const ry = stageH * 0.35
    const tilt = -0.2
    const cosT = Math.cos(tilt)
    const sinT = Math.sin(tilt)
    const baseAngle = streamType === 'sol' ? orbitAngle : orbitAngle + Math.PI
    const theta = baseAngle - s * 2.55

    const ex = Math.cos(theta) * rx
    const ey = Math.sin(theta) * ry
    const ox = centerX + ex * cosT - ey * sinT
    const oy = centerY + ex * sinT + ey * cosT

    const dEx = -Math.sin(theta) * rx
    const dEy = Math.cos(theta) * ry
    const txRaw = dEx * cosT - dEy * sinT
    const tyRaw = dEx * sinT + dEy * cosT
    const len = Math.hypot(txRaw, tyRaw) || 1
    const tx = txRaw / len
    const ty = tyRaw / len
    const nx = -ty
    const ny = tx

    if (mix >= 0.999) return { x: ox, y: oy, tx, ty, nx, ny }

    const bx = lerp(iconicPt.nx, nx, mix)
    const by = lerp(iconicPt.ny, ny, mix)
    const bLen = Math.hypot(bx, by) || 1
    return {
      x: lerp(iconicPt.x, ox, mix),
      y: lerp(iconicPt.y, oy, mix),
      tx: lerp(iconicPt.tx, tx, mix),
      ty: lerp(iconicPt.ty, ty, mix),
      nx: bx / bLen,
      ny: by / bLen,
    }
  }

  const drawSolOrb = (head: { x: number; y: number }) => {
    const scale = clamp(stageW / 1280, 0.56, 1.12)
    const orbR = 20 * scale
    const pulse = 1 + 0.035 * Math.sin(time * 1.5)
    const x = head.x + pointer.smoothNormX * 5
    const y = head.y + pointer.smoothNormY * 4

    const coronaR = orbR * 4.2 * pulse
    const corona = ctx.createRadialGradient(x, y, orbR * 0.3, x, y, coronaR)
    corona.addColorStop(0, 'rgba(255, 240, 194, 0.72)')
    corona.addColorStop(0.28, 'rgba(255, 206, 118, 0.34)')
    corona.addColorStop(0.62, 'rgba(232, 152, 54, 0.08)')
    corona.addColorStop(1, 'rgba(200, 110, 20, 0)')
    ctx.fillStyle = corona
    ctx.beginPath()
    ctx.arc(x, y, coronaR, 0, TAU)
    ctx.fill()

    const disc = ctx.createRadialGradient(x - orbR * 0.12, y - orbR * 0.12, orbR * 0.05, x, y, orbR * 1.06)
    disc.addColorStop(0, 'rgba(255, 252, 238, 0.99)')
    disc.addColorStop(0.58, 'rgba(255, 238, 198, 0.96)')
    disc.addColorStop(0.86, 'rgba(252, 212, 134, 0.92)')
    disc.addColorStop(1, 'rgba(255, 194, 96, 0)')
    ctx.fillStyle = disc
    ctx.beginPath()
    ctx.arc(x, y, orbR * 1.06, 0, TAU)
    ctx.fill()
  }

  const drawAstraStar = (head: { x: number; y: number }) => {
    const scale = clamp(stageW / 1280, 0.56, 1.12)
    const pulse = 1 + 0.04 * Math.sin(time * 1.8 + 1.1)
    const x = head.x - pointer.smoothNormX * 5
    const y = head.y - pointer.smoothNormY * 4

    const haloR = 52 * scale * pulse
    const halo = ctx.createRadialGradient(x, y, 0, x, y, haloR)
    halo.addColorStop(0, 'rgba(242, 250, 255, 0.96)')
    halo.addColorStop(0.2, 'rgba(166, 222, 255, 0.62)')
    halo.addColorStop(0.5, 'rgba(110, 148, 255, 0.22)')
    halo.addColorStop(1, 'rgba(42, 78, 210, 0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(x, y, haloR, 0, TAU)
    ctx.fill()

    const drawSpike = (lenNeg: number, lenPos: number, thickness: number, vertical: boolean, alpha: number) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.globalAlpha = alpha
      const grad = vertical
        ? ctx.createLinearGradient(0, -lenNeg, 0, lenPos)
        : ctx.createLinearGradient(-lenNeg, 0, lenPos, 0)
      const mid = lenNeg / (lenNeg + lenPos)
      grad.addColorStop(0, 'rgba(128, 206, 255, 0)')
      grad.addColorStop(Math.max(0.05, mid - 0.18), 'rgba(164, 220, 255, 0.44)')
      grad.addColorStop(mid, 'rgba(255, 255, 255, 1)')
      grad.addColorStop(Math.min(0.95, mid + 0.18), 'rgba(164, 220, 255, 0.44)')
      grad.addColorStop(1, 'rgba(128, 206, 255, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      if (vertical) {
        ctx.moveTo(0, -lenNeg)
        ctx.quadraticCurveTo(thickness, 0, 0, lenPos)
        ctx.quadraticCurveTo(-thickness, 0, 0, -lenNeg)
      } else {
        ctx.moveTo(-lenNeg, 0)
        ctx.quadraticCurveTo(0, -thickness, lenPos, 0)
        ctx.quadraticCurveTo(0, thickness, -lenNeg, 0)
      }
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }

    drawSpike(126 * scale * pulse, 96 * scale * pulse, 1.55 * scale, true, 0.98)
    drawSpike(50 * scale * pulse, 52 * scale * pulse, 1.45 * scale, false, 0.86)

    const coreR = 9 * scale
    const core = ctx.createRadialGradient(x, y, 0, x, y, coreR)
    core.addColorStop(0, 'rgba(255, 255, 255, 1)')
    core.addColorStop(0.45, 'rgba(232, 248, 255, 0.96)')
    core.addColorStop(1, 'rgba(148, 212, 255, 0)')
    ctx.fillStyle = core
    ctx.beginPath()
    ctx.arc(x, y, coreR, 0, TAU)
    ctx.fill()
  }

  const renderFrame = (dt: number) => {
    if (dt > 0) {
      time += dt
      const pEase = 1 - Math.exp(-4.2 * dt)
      pointer.smoothNormX = lerp(pointer.smoothNormX, pointer.active ? pointer.normX : 0, pEase)
      pointer.smoothNormY = lerp(pointer.smoothNormY, pointer.active ? pointer.normY : 0, pEase)
      pointer.vx *= 0.82
      pointer.vy *= 0.82

      const targetMix = props.mode === 'orbit' ? 1 : 0
      orbitMix = lerp(orbitMix, targetMix, 1 - Math.exp(-2.8 * dt))
      if (orbitMix > 0.002) orbitAngle += dt * 0.38
    }

    ctx.clearRect(0, 0, width, height)
    const minDim = Math.min(width, height)
    const solHead = sampleCurve('sol', 0, time, orbitMix)
    const astraHead = sampleCurve('astra', 0, time, orbitMix)

    // Subtle Gemini multi-spectral cosmic wash
    const geminiBlue = ctx.createRadialGradient(width * 0.78, height * 0.84, 0, width * 0.78, height * 0.84, minDim * 0.82)
    geminiBlue.addColorStop(0, 'rgba(32, 86, 178, 0.22)')
    geminiBlue.addColorStop(0.48, 'rgba(62, 54, 152, 0.09)')
    geminiBlue.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = geminiBlue
    ctx.fillRect(0, 0, width, height)

    const solHalo = ctx.createRadialGradient(solHead.x, solHead.y, 0, solHead.x, solHead.y, minDim * 0.36)
    solHalo.addColorStop(0, 'rgba(255, 198, 98, 0.14)')
    solHalo.addColorStop(0.5, 'rgba(180, 112, 32, 0.04)')
    solHalo.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = solHalo
    ctx.fillRect(0, 0, width, height)

    // Background deep starfield
    const px = pointer.smoothNormX * 8
    const py = pointer.smoothNormY * 6
    for (let i = 0; i < bgStars.length; i++) {
      const st = bgStars[i]!
      const x = st.u * width - px * st.depth
      const y = st.v * height - py * st.depth
      const twinkle = 0.68 + 0.32 * Math.sin(time * st.twinkleFreq * TAU + st.twinklePhase)
      const alpha = st.alpha * twinkle
      ctx.fillStyle = st.tint === 'cool' ? `rgba(204, 232, 255, ${alpha.toFixed(3)})` : `rgba(255, 240, 212, ${alpha.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(x, y, st.r, 0, TAU)
      ctx.fill()
    }

    // Additive stardust streams + celestial orbs
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'

    const drawStream = (particles: StreamParticle[], streamType: 'sol' | 'astra') => {
      const isSol = streamType === 'sol'
      const coreSprite = isSol ? sprites.solCore : sprites.astraCore
      const tintSprite = isSol ? sprites.solWarm : sprites.astraCool
      const flareSprite = isSol ? sprites.flareGold : sprites.flareBlue
      const parX = pointer.smoothNormX * (isSol ? 14 : -14)
      const parY = pointer.smoothNormY * (isSol ? 10 : -10)
      const interactR = minDim * 0.22

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!
        if (dt > 0) {
          p.s += p.speed * (0.72 + (1 - p.s) * 0.54) * dt
          if (p.s >= 1) {
            p.s %= 1
            p.lateral = gaussianRandom() * (Math.random() > 0.84 ? 1.5 : 0.7)
            p.ox = 0
            p.oy = 0
            p.vx = 0
            p.vy = 0
          }
        }
        const pt = sampleCurve(streamType, p.s, time, orbitMix)
        const spread = Math.pow(p.s, 1.38)
        const halfW = minDim * (0.008 + spread * (isSol ? 0.11 : 0.125))
        const curl = Math.sin(time * p.swirlFreq + p.swirlPhase + p.s * 6.5) * p.swirlAmp * (0.2 + p.s * 0.9)
        const lat = (p.lateral + p.lateralDrift * p.s) * halfW + curl
        let x = pt.x + pt.nx * lat + parX * (0.3 + p.s * 0.7)
        let y = pt.y + pt.ny * lat + parY * (0.3 + p.s * 0.7)

        if (dt > 0) {
          if (pointer.active) {
            const dx = x + p.ox - pointer.x
            const dy = y + p.oy - pointer.y
            const dist = Math.hypot(dx, dy)
            if (dist < interactR && dist > 1) {
              const force = (1 - dist / interactR) * 260
              const nx = dx / dist
              const ny = dy / dist
              p.vx += ((-ny * 0.55 + nx * 0.45) * force + pointer.vx * 1.3) * dt
              p.vy += ((nx * 0.55 + ny * 0.45) * force + pointer.vy * 1.3) * dt
            }
          }
          p.vx += -p.ox * 5.2 * dt
          p.vy += -p.oy * 5.2 * dt
          const damp = Math.exp(-3.6 * dt)
          p.vx *= damp
          p.vy *= damp
          p.ox += p.vx * dt
          p.oy += p.vy * dt
        }

        x += p.ox
        y += p.oy

        const headFade = clamp(p.s / 0.055, 0, 1)
        const tailFade = 1 - Math.pow(clamp((p.s - 0.78) / 0.22, 0, 1), 1.6)
        const twinkle = 0.66 + 0.34 * Math.sin(time * p.twinkleFreq * TAU + p.twinklePhase)
        const alpha = clamp(p.alphaBase * headFade * tailFade * twinkle, 0, 1)
        if (alpha < 0.02) continue

        const sz = p.size * (0.78 + p.s * 0.44) * ((stageW / 1280) * 0.42 + 0.58)
        ctx.globalAlpha = alpha
        if (p.tier === 2) {
          const fSz = sz * (0.9 + 0.16 * twinkle)
          ctx.drawImage(flareSprite, x - fSz * 0.5, y - fSz * 0.5, fSz, fSz)
        } else {
          ctx.drawImage(p.warmVariant ? coreSprite : tintSprite, x - sz * 0.5, y - sz * 0.5, sz, sz)
        }
      }
      ctx.globalAlpha = 1
    }

    drawStream(solParticles, 'sol')
    drawStream(astraParticles, 'astra')

    // Click nova bursts
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const b = burstParticles[i]!
      if (dt > 0) {
        b.life += dt
        if (b.life >= b.maxLife) {
          burstParticles.splice(i, 1)
          continue
        }
        const drag = Math.exp(-2.8 * dt)
        b.vx *= drag
        b.vy *= drag
        b.x += b.vx * dt
        b.y += b.vy * dt
      }
      const prog = b.life / b.maxLife
      const alpha = Math.pow(1 - prog, 1.7)
      const sprite = b.isFlare
        ? b.streamType === 'sol' ? sprites.flareGold : sprites.flareBlue
        : b.streamType === 'sol' ? sprites.solCore : sprites.astraCore
      const sz = b.size * (0.65 + (1 - prog) * 0.55)
      ctx.globalAlpha = clamp(alpha, 0, 1)
      ctx.drawImage(sprite, b.x - sz * 0.5, b.y - sz * 0.5, sz, sz)
    }
    ctx.globalAlpha = 1

    drawSolOrb(solHead)
    drawAstraStar(astraHead)
    ctx.restore()
  }

  const shouldPause = () => props.paused || reducedQuery.matches || document.hidden

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  const startLoop = () => {
    if (rafId || shouldPause()) return
    lastTs = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05)
      lastTs = now
      renderFrame(dt)
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
  }

  updateLoopState = () => {
    if (shouldPause()) {
      stopLoop()
      orbitMix = props.mode === 'orbit' ? 1 : 0
      renderFrame(0)
    } else {
      startLoop()
    }
  }

  triggerBurst = (clientX: number, clientY: number) => {
    if (reducedQuery.matches) return
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const solHead = sampleCurve('sol', 0, time, orbitMix)
    const astraHead = sampleCurve('astra', 0, time, orbitMix)
    const streamType = Math.hypot(x - solHead.x, y - solHead.y) < Math.hypot(x - astraHead.x, y - astraHead.y) ? 'sol' : 'astra'
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU + (Math.random() - 0.5) * 0.3
      const sp = lerp(45, 200, Math.pow(Math.random(), 0.72))
      burstParticles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        maxLife: lerp(0.7, 1.35, Math.random()),
        size: i % 6 === 0 ? lerp(12, 22, Math.random()) : lerp(2.2, 6, Math.random()),
        isFlare: i % 6 === 0,
        streamType,
      })
    }
    if (shouldPause()) renderFrame(0)
  }

  let resizeTimer: ReturnType<typeof setTimeout> | null = null
  const onResize = () => {
    if (resizeTimer) clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      resize()
      initParticles()
      renderFrame(0)
    }, 120)
  }

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    const nx = e.clientX - rect.left
    const ny = e.clientY - rect.top
    if (ny < 0 || ny > rect.height) {
      pointer.active = false
      return
    }
    pointer.vx = nx - pointer.x
    pointer.vy = ny - pointer.y
    pointer.x = nx
    pointer.y = ny
    pointer.normX = (nx / width - 0.5) * 2
    pointer.normY = (ny / height - 0.5) * 2
    pointer.active = true
  }

  const onPointerLeave = () => {
    pointer.active = false
  }

  const onVisibility = () => updateLoopState?.()
  const onReducedChange = () => {
    emit('reduced-motion-change', reducedQuery.matches)
    updateLoopState?.()
  }

  resize()
  initParticles()
  renderFrame(0)
  startLoop()

  window.addEventListener('resize', onResize, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('pointerleave', onPointerLeave)
  document.addEventListener('visibilitychange', onVisibility)
  reducedQuery.addEventListener('change', onReducedChange)

  cleanupEngine = () => {
    stopLoop()
    if (resizeTimer) clearTimeout(resizeTimer)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('pointermove', onPointerMove)
    document.removeEventListener('pointerleave', onPointerLeave)
    document.removeEventListener('visibilitychange', onVisibility)
    reducedQuery.removeEventListener('change', onReducedChange)
  }
})

onBeforeUnmount(() => {
  cleanupEngine?.()
})
</script>

<style scoped>
.celestial-hero-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background:
    radial-gradient(64% 56% at 78% 82%, rgba(20, 56, 118, 0.28) 0%, rgba(6, 14, 30, 0.18) 48%, rgba(0, 0, 0, 0) 100%),
    radial-gradient(40% 40% at 72% 28%, rgba(74, 48, 18, 0.16) 0%, rgba(0, 0, 0, 0) 70%),
    radial-gradient(50% 45% at 24% 78%, rgba(44, 34, 118, 0.18) 0%, rgba(0, 0, 0, 0) 72%),
    #03050a;
}

.celestial-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
