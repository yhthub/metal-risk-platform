<template>
  <figure v-if="paths.length" class="metal-map" data-orbit-atlas data-path-graph
    :data-layout="compact ? 'tree' : 'radial'" :aria-label="elementLabel + '的证据关系图'">
    <div ref="canvas" class="network-canvas" :class="{ compact, single: paths.length === 1 }">
      <svg class="sky-dust" viewBox="0 0 880 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path v-for="(stars, i) in nightSky" :key="i" :d="stars" :stroke-width=".9 + i * .62" :opacity=".24 + i * .18" />
      </svg>
      <svg class="connections" aria-hidden="true" focusable="false">
        <g v-for="wire in wires" :key="wire.id" :data-graph-edge="wire.id"
          :class="['wire', wire.kind, { current: wire.id === selectedId, hovering: wire.id === hoverId }]"
          @pointerenter="hoverId = wire.id" @pointerleave="hoverId = ''" @click="emit('select', wire.id)">
          <path class="ribbon" :d="wire.ribbon" />
          <path class="filament" :d="wire.fibers" />
          <path class="ink" :d="wire.d" />
          <path v-if="wire.id === selectedId || wire.id === hoverId" :key="selectedId" class="signal" :d="wire.d" pathLength="100" />
          <circle :cx="wire.x" :cy="wire.y" r="3.7" class="terminal" />
          <path class="hit" :d="wire.d" />
        </g>
      </svg>
      <div ref="hub" class="element-hub" data-graph-hub :class="lit?.kind"
        :style="{ '--reflection-angle': (lit?.angle ?? 0) + 'rad' }">
        <AtlasElement :symbols="symbols" />
      </div>
      <div v-for="bank in banks" :key="bank.side" :class="['bank', bank.side]">
        <button v-for="(item, index) in bank.items" :key="item.id" type="button"
          :class="['leaf', item.kind, { hovering: hoverId === item.id }]"
          :style="{ '--inset': bendFor(index, bank.items.length), '--order':index }"
          :data-graph-node="item.id" :data-graph-kind="item.kind" :aria-pressed="selectedId === item.id"
          :aria-label="[categories[item.kind], item.to, item.from, item.studyType, '查看依据'].join('，')"
          @pointerenter="hoverId = item.id" @pointerleave="hoverId = ''"
          @focus="hoverId = item.id" @blur="hoverId = ''" @click="emit('select', item.id)">
          <span class="port" aria-hidden="true">
            <CausalRelationGlyph :path="item" />
          </span>
          <span class="leaf-text">
            <strong>{{ item.to }}</strong>
            <span class="citation">{{ item.studyType }}<span v-if="item.source.year" class="year"><i>·</i>{{ item.source.year }}</span></span>
          </span>
        </button>
      </div>
    </div>
    <figcaption class="legend">
      <span v-for="kind in presentKinds" :key="kind" :class="kind">
        <i aria-hidden="true" />{{ categories[kind] }}<b>{{ paths.filter(p => p.kind === kind).length }}</b>
      </span>
    </figcaption>
  </figure>
</template>


<script setup lang="ts">
import { computed, nextTick, onActivated, onBeforeUnmount, onDeactivated, ref, shallowRef, watch } from 'vue'
import { elementNames, relationKinds as categories, type KnowledgeRelation } from '~/utils/knowledgeTypes'

type Kind = KnowledgeRelation['kind']
const props = defineProps<{ paths: KnowledgeRelation[]; selectedId: string; focusMetal?: string }>()
const emit = defineEmits<{ select: [id: string] }>()
const canvas = ref<HTMLElement | null>(null)
const hub = ref<HTMLElement | null>(null)
const compact = ref(false)
const hoverId = ref('')
const symbols = computed(() => props.focusMetal?.split(',').filter(Boolean) ?? [...new Set(props.paths.flatMap(p => p.metals))])
const elementLabel = computed(() => symbols.value.map(symbol => elementNames[symbol]).join('与'))
const presentKinds = computed(() => (Object.keys(categories) as Kind[]).filter(kind => props.paths.some(p => p.kind === kind)))
const banks = computed(() => {
  const items = presentKinds.value.flatMap(kind => props.paths.filter(p => p.kind === kind))
  // Keep health findings to the left and controls to the right. Divide the
  // intermediate mechanisms evenly when a metal has eight relations.
  const half = items.length / 2
  const cut = items.length === 1 ? 0 : Math.round(half)
  return [{ side: 'west', items: items.slice(0, cut) }, { side: 'east', items: items.slice(cut) }].filter(bank => bank.items.length)
})

function bendFor(index: number, count: number) {
  if (count < 3) return '4%'
  const t = index / (count - 1)
  return (Math.sin(Math.PI * t) * 18).toFixed(1) + '%'
}

// Fixed star positions keep the backdrop still while reading or switching evidence.
const nightSky = ['', '', '']
for (let i = 0; i < 460; i++) {
  const x = 440 + 425 * Math.sin(i * 14.763 + Math.cos(i * 5.32))
  const y = 158 + (i * 103.145 % 160 - 80) * 1.52 + 38 * Math.sin(x * .013 + i)
  const layer = i % 23 === 0 ? 2 : i % 5 === 0 ? 1 : 0
  nightSky[layer] += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'h.01'
}

interface Wire { id: string; kind: Kind; d: string; ribbon: string; fibers: string; x:number; y:number; angle:number }
const wires = shallowRef<Wire[]>([])
const lit = computed(() => wires.value.find(w => w.id === (hoverId.value || props.selectedId)))
let observer: ResizeObserver | undefined
let frame = 0

function trace() {
  if (!canvas.value || !hub.value) return
  const box = canvas.value.getBoundingClientRect()
  const narrow = box.width < 510
  if (narrow !== compact.value) {
    compact.value = narrow
    nextTick(scheduleTrace)
    return
  }
  const source = hub.value.getBoundingClientRect()
  const cx = source.left + source.width / 2 - box.left
  const cy = source.top + source.height / 2 - box.top
  const points: Wire[] = []
  for (const node of canvas.value.querySelectorAll<HTMLButtonElement>('[data-graph-node]')) {
    const port = node.querySelector<HTMLElement>('.port')!.getBoundingClientRect()
    const x = port.left + port.width / 2 - box.left
    const y = port.top + port.height / 2 - box.top
    const sign = Math.sign(x - cx) || 1
    const angle = Math.atan2((y - cy) * (narrow ? .34 : 1.46), x - cx)
    const r = source.width / 2
    const sx = cx + Math.cos(angle) * r
    const sy = cy + Math.sin(angle) * r
    const end = x - sign * (port.width / 2 + 1)
    const spread = Math.max(0, Math.abs(end - sx))
    const reach = Math.min(Math.hypot(end - sx,y - sy) * .48, spread * .85)
    const controlX = sx + Math.cos(angle) * reach
    const controlY = sy + Math.sin(angle) * reach
    const outerX = end - sign * spread * .47
    const d = `M ${sx} ${sy} C ${controlX} ${controlY}, ${outerX} ${y}, ${end} ${y}`
    const curve = Math.min(11, spread * .16) * (y < cy ? -1 : 1)
    const ribbon = `${d} C ${outerX} ${y + curve}, ${controlX} ${controlY - curve * 2}, ${sx} ${sy}Z`
    const fibers = [-1, .6, 1.35].map(scale => {
      const offset = curve * scale
      return `M${sx} ${sy - offset} C${controlX} ${controlY - offset * 1.6},${outerX} ${y + offset},${end} ${y}`
    }).join(' ')
    points.push({ id: node.dataset.graphNode!, kind: node.dataset.graphKind as Kind, d, ribbon, fibers, x: end, y, angle })
  }
  wires.value = points
}
function scheduleTrace() {
  if (frame) cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => { frame = 0; trace() })
}
function stopObserving() {
  observer?.disconnect()
  observer = undefined
  window.removeEventListener('resize', scheduleTrace)
  if (frame) { cancelAnimationFrame(frame); frame = 0 }
}
function observeCanvas(el: HTMLElement | null) {
  stopObserving()
  if (!el) return
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(scheduleTrace)
    observer.observe(el)
  }
  window.addEventListener('resize', scheduleTrace)
  scheduleTrace()
}
watch(canvas, observeCanvas, { flush: 'post' })
watch(() => props.paths, paths => {
  if (!paths.some(p => p.id === hoverId.value)) hoverId.value = ''
  if (canvas.value) scheduleTrace()
}, { flush: 'post' })
onActivated(() => { if (canvas.value) observeCanvas(canvas.value) })
onDeactivated(stopObserving)
onBeforeUnmount(stopObserving)
</script>

<style scoped>
.metal-map {
  margin:0; min-width:0; color:#1c304a; container-type:inline-size; display:flex; flex-direction:column; flex:1;
  background:radial-gradient(ellipse 47% 45% at 50% 45%,#e4f2ff,#f6faff 65%,transparent);
}
.network-canvas {
  isolation:isolate; position:relative; display:grid; align-items:center; box-sizing:border-box; flex:1;
  grid-template-columns:minmax(0,1fr) 31% minmax(0,1fr);
  grid-template-areas:'west hub east'; padding:clamp(13px,1.75cqw,20px) clamp(12px,2.4cqw,25px);
  min-height:clamp(262px,31cqw,287px);
}
.health { --ink:#007669; --edge:#14aa9a; --bright:#30d6c0; --pale:#ddf8f4; }
.mechanism { --ink:#a75310; --edge:#ee9132; --bright:#ffbe62; --pale:#fff0da; }
.control { --ink:#1653bd; --edge:#407df4; --bright:#63acff; --pale:#e2eeff; }
.connections { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.wire { color:var(--edge); }
.wire .ink { fill:none; stroke:currentColor; stroke-width:1.4; stroke-linecap:round; opacity:.56; }
.ribbon { fill:currentColor; opacity:.12; }
.filament { fill:none; stroke:currentColor; stroke-width:.68; opacity:.32; }
.wire .terminal { stroke:#fff; stroke-width:1.5; fill:currentColor; }
.wire:is(.current,.hovering) .ink { opacity:1; stroke-width:2.3; }
.wire:is(.current,.hovering) .ribbon { opacity:.24; }
.signal { stroke:#fff; stroke-width:2; stroke-linecap:round; stroke-dasharray:3 102; fill:none; }
.wire .hit { fill:none; stroke:transparent; stroke-width:16; pointer-events:stroke; cursor:pointer; }
.element-hub {
  grid-area:hub; justify-self:center; position:relative; z-index:1; pointer-events:none;
  --reflection-color:var(--bright);
  width:clamp(74px,12.2cqw,118px); aspect-ratio:1; border-radius:50%;
}
.bank {
  position:relative; display:grid; min-width:0; row-gap:clamp(13px,2.2cqw,22px);
  pointer-events:none; align-content:space-evenly;
}
.bank:has(> :nth-child(2):last-child) { row-gap:clamp(35px,7.5cqw,78px); }
.west { grid-area:west; justify-items:end; }.east { grid-area:east; justify-items:start; }
.leaf {
  position:relative; display:inline-flex; align-items:center; gap:clamp(9px,1.45cqw,16px);
  --offset:min(var(--inset),max(0px,100% - 190px));
  width:max-content; max-width:calc(100% - var(--offset)); min-height:58px; box-sizing:border-box; padding:3px 0;
  appearance:none; cursor:pointer; border:0; border-radius:12px; background:transparent; color:inherit; font:inherit;
  pointer-events:auto; -webkit-tap-highlight-color:transparent;
}
.west .leaf { margin-right:var(--offset); flex-direction:row-reverse; text-align:right; }
.east .leaf { margin-left:var(--offset); text-align:left; }
.port {
  position:relative; display:grid; place-items:center; flex:none; box-sizing:border-box; width:clamp(42px,5.9cqw,56px);
  aspect-ratio:1; border-radius:50%; color:var(--ink); background:linear-gradient(145deg,#fff 14%,var(--pale));
  border:1px solid color-mix(in srgb,var(--edge) 28%, white);
  box-shadow:inset 0 0 0 2px #ffffffaf,0 4px 10px -6px color-mix(in srgb,var(--ink) 37%, transparent);
}
.port > svg { width:55%; height:55%; }
.leaf-text { min-width:0; display:grid; gap:5px; }
.leaf strong { font-size:clamp(14px,1.83cqw,17px); font-weight:650; letter-spacing:-.015em; line-height:1.4; overflow-wrap:anywhere; text-wrap:balance; }
.citation { color:#5f7187; font-size:clamp(12px,1.38cqw,13px); line-height:1.45; overflow-wrap:anywhere; }
.year { white-space:nowrap; }
.citation i { padding:0 .28em; font-style:normal; }
.leaf:is([aria-pressed=true],.hovering) strong { color:var(--ink); }
.leaf[aria-pressed=true] .port {
  color:white; background:radial-gradient(circle at 23% 12%,var(--bright),var(--edge) 33%,var(--ink) 93%);
  border-color:var(--edge); box-shadow:inset 0 1px 2px #ffffff87,0 0 0 3px white,0 0 0 4px var(--edge),0 5px 22px -4px var(--bright);
}
.leaf.hovering .port { box-shadow:0 0 0 3px white,0 0 0 4px var(--edge),0 5px 22px -6px var(--edge); }
.leaf:focus-visible { outline:2px solid var(--ink); outline-offset:5px; }
.legend { margin:0; padding:7px 12px 17px; display:flex; justify-content:center; align-items:center; gap:clamp(12px,3.1cqw,30px); color:#455775; font-size:13px; }
.legend span { display:inline-flex; align-items:center; gap:7px; }
.legend b { font-weight:600; font-variant-numeric:tabular-nums; color:var(--ink); }
.legend i { width:8px; height:8px; border-radius:50%; background:var(--edge); }
.legend .mechanism i { border-radius:1px; transform:rotate(45deg); }.legend .control i { border-radius:2px; }
.single:not(.compact) { grid-template-columns:43% minmax(0,1fr); grid-template-areas:'hub east'; column-gap:10%; }
.single:not(.compact) .element-hub { justify-self:end; margin-right:12%; }
.network-canvas.compact {
  grid-template-areas:'hub west' 'hub east'; grid-template-columns:clamp(69px,22%,102px) minmax(0,1fr);
  min-height:0; padding:16px 12px 12px; column-gap:clamp(12px,6cqw,48px); row-gap:6px;
}
.network-canvas.single.compact { grid-template-areas:'hub east'; }
.compact .element-hub { width:clamp(56px,17cqw,85px); }
.network-canvas.compact .bank { justify-items:stretch; gap:5px; }
.compact .leaf { margin:0; padding:5px 4px 5px 0; width:100%; max-width:none; flex-direction:row; gap:11px; text-align:start; min-height:48px; }
.compact .port { width:36px; }.compact .leaf strong { font-size:14px; }.compact .citation { font-size:12px; }.compact .leaf-text { gap:2px; }
.compact + .legend { padding:9px 8px 15px; font-size:12px; gap:10px; }
.compact + .legend span { gap:4px; }
.sky-dust { display:none; }
.starlit { color:#ecf5ff; background:none; --shell-color:#5cb8fc; }
.starlit .sky-dust {
  display:block; position:absolute; pointer-events:none; inset:0; width:100%; height:100%;
  stroke-linecap:round; stroke:#bbdeff; fill:none; mask-image:radial-gradient(ellipse,#000 20%,#0008 57%,transparent 85%);
}
.starlit .health { --ink:#5aedd6; --edge:#27d6bd; --glow:#0c876f; }
.starlit .control { --ink:#88c6ff; --edge:#509fff; --glow:#196dd8; }
.starlit .mechanism { --ink:#ffc377; --edge:#f9a84c; --glow:#bd6513; }
.starlit .port {
  border-color:color-mix(in srgb,var(--ink) 52%,transparent);
  background:radial-gradient(ellipse at 40% -15%,color-mix(in srgb,var(--edge) 38%,transparent),transparent 90%),#09203b;
  box-shadow:inset 0 0 10px #9adbff17,0 0 18px -8px var(--glow);
}
.starlit .leaf:is(.hovering,[aria-pressed=true]) .port {
  color:white; border-color:var(--ink);
  background:radial-gradient(circle at 28% 12%,var(--edge),var(--glow) 75%);
  box-shadow:0 0 0 3px #112644,0 0 0 4px var(--edge),0 0 23px -3px var(--glow);
}
.starlit .citation,.starlit .legend { color:#b4cce5; }
.starlit .terminal { stroke:#142b47; }
.starlit .wire:is(.current,.hovering) .ink { filter:drop-shadow(0 0 4px var(--edge)); }
.starlit :deep(.lens) { box-shadow:0 0 0 3px #d1ecff35,0 0 23px #198cfcc7,0 0 68px #1a7ffb96; }
.starlit :deep(.element-art::before) { opacity:.48; }

@container (min-width:510px) and (max-width:660px) {
  .network-canvas:not(.single) { grid-template-columns:minmax(0,1fr) 29% minmax(0,1fr); }
  .leaf { --offset:min(var(--inset),max(0px,100% - 170px)); gap:8px; }
  .leaf strong { font-size:13.5px; }
  .port { width:37px; }
  .citation { font-size:11.5px; }
  .leaf .citation i { padding:0 .17em; }
}
@media(prefers-reduced-motion:no-preference) {
  .leaf { animation:arrive .38s ease-out calc(var(--order)*.05s) backwards; }
  .port,.wire .ink,.ribbon,.leaf strong { transition:box-shadow .2s,opacity .22s,color .18s,stroke-width .2s; }
  .leaf.hovering .port > svg { scale:1.12; }
  .port > svg { transition:scale .22s; }
  .signal { animation:light 3s ease-in-out infinite; }
  .wire:not(.current) .signal { animation-duration:1.3s; }
  .network-canvas:has(.hovering) .wire:not(.hovering,.current) { opacity:.44; }
  .wire { transition:opacity .23s; }
  @keyframes arrive { from { opacity:0; } }
  @keyframes light { 0% { stroke-dashoffset:4; } 75%,100% { stroke-dashoffset:-100; } }
}
@media(prefers-reduced-motion:reduce) { .signal { display:none; } }
</style>
