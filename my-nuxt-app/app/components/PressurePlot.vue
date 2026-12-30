<script setup lang="ts">
import { weeks, visitOffsets as timeline, type Pressure } from '~/utils/hypertensionFollowup'

const props=defineProps<{
  visits:readonly (Pressure|null)[]
  selected?:number
  compact?:boolean
  legend?:boolean
  revealing?:boolean
}>()
const emit=defineEmits<{pick:[index:number],preview:[index:number|undefined]}>()
const uid='pressure-'+useId().replace(/[^\da-z-]/gi,'')
const host=ref<HTMLDivElement>()
const width=ref(500)
let observer:ResizeObserver|undefined
onMounted(()=>{
  observer=new ResizeObserver(([entry])=>{
    const w=Math.round(entry?.contentRect.width??0)
    if(w&&w!==width.value)width.value=w
  })
  observer.observe(host.value!)
})
onBeforeUnmount(()=>observer?.disconnect())

const hovered=ref<number>()
const pinned=ref<number>(timeline.length-1)
const active=computed(()=>hovered.value??props.selected??pinned.value)
const reading=computed(()=>props.visits[active.value])
const height=computed(()=>props.compact?152:198)
const top=14
const floor=computed(()=>height.value-37)
const x=(i:number)=>37+(width.value-71)*timeline[i]!/12
const y=(v:number)=>top+(160-v)*(floor.value-top)/100
const series=[{label:'收缩压',main:'#e74567',from:'#ff986d',to:'#ec3564'},
              {label:'舒张压',main:'#635acb',from:'#9392fe',to:'#5753c8'}] as const
const marks=[160,130,100,70]
const pathColor=(n:number,key:string)=>'url(#'+uid+key+n+')'

// Piecewise monotone Hermite splines keep measured extrema intact.
// Only the recorded visits are selectable. Null visits break the path.
function curves(k:0|1){
  const parts:{x:number;y:number}[][]=[]
  props.visits.forEach((p,i)=>{
    if(!p)return
    if(!i||!props.visits[i-1])parts.push([])
    parts.at(-1)!.push({x:x(i),y:y(p[k])})
  })
  return parts.map(nodes=>{
    const slopes=nodes.slice(1).map((b,i)=>(b.y-nodes[i]!.y)/(b.x-nodes[i]!.x))
    const tangents=nodes.map((_,i)=>{
      const a=slopes[i-1],b=slopes[i]
      if(a===undefined)return b??0
      if(b===undefined)return a
      return a*b<=0?0:2*a*b/(a+b)
    })
    const first=nodes[0]!,last=nodes.at(-1)!
    let line='M'+first.x+' '+first.y
    for(let j=1;j<nodes.length;j++){
      const a=nodes[j-1]!,b=nodes[j]!,h=(b.x-a.x)/3
      line+=' C'+(a.x+h)+' '+(a.y+h*tangents[j-1]!)+' '+(b.x-h)+' '+(b.y-h*tangents[j]!)+' '+b.x+' '+b.y
    }
    return {line,area:line+' V'+floor.value+' H'+first.x+' Z'}
  })
}
const paths=computed(()=>[curves(0),curves(1)])
function preview(i?:number){
  if(hovered.value===i)return
  hovered.value=i
  emit('preview',i)
}
function select(i:number){
  pinned.value=i
  preview()
  emit('pick',i)
}
function atPointer(e:MouseEvent){
  const offset=e.clientX-(e.currentTarget as SVGElement).getBoundingClientRect().left
  return timeline.reduce((best,_,i)=>Math.abs(x(i)-offset)<Math.abs(x(best)-offset)?i:best,0)
}
// Hover is a temporary reading. Releasing a drag pins a real visit,
// even when the pointer has gone past the first or last point.
const dragId=ref<number|null>(null)
onDeactivated(()=>{
  dragId.value=null
  preview()
})
function begin(e:PointerEvent){
  if(!e.isPrimary||e.button!==0)return
  const svg=e.currentTarget as SVGSVGElement
  svg.setPointerCapture(e.pointerId)
  dragId.value=e.pointerId
  preview(atPointer(e))
}
function move(e:PointerEvent){
  if(e.pointerId===dragId.value||(dragId.value===null&&e.pointerType==='mouse'))preview(atPointer(e))
}
function end(e:PointerEvent,commit=false){
  if(dragId.value!==e.pointerId)return
  dragId.value=null
  if(commit)select(atPointer(e))
  else preview()
}
const label=(i:number)=>weeks[i]+'，'+(props.visits[i]?.join(' / ')??'缺测')
</script>

<template>
  <div class="pressure-plot" ref="host" :class="{compact,dragging:dragId!==null,revealing}">
    <div v-if="legend" class="plot-key">
      <span v-for="(s,k) in series" :key="s.label" :style="{'--key':s.main}">{{s.label}}</span>
      <small>mmHg</small>
    </div>
    <svg :viewBox="'0 0 '+width+' '+height" role="slider" aria-label="随访血压，左右键切换时间"
      tabindex="0" :aria-valuemin="0" :aria-valuemax="4" :aria-valuenow="active" :aria-valuetext="label(active)"
      @pointerdown="begin" @pointermove="move" @pointerleave="dragId===null && preview()"
      @pointerup="end($event,true)" @pointercancel="end($event)" @lostpointercapture="end($event)"
      @keydown.left.prevent="select(Math.max(0,active-1))" @keydown.down.prevent="select(Math.max(0,active-1))"
      @keydown.right.prevent="select(Math.min(4,active+1))" @keydown.up.prevent="select(Math.min(4,active+1))" @keydown.home.prevent="select(0)" @keydown.end.prevent="select(4)">
      <defs>
        <template v-for="(s,i) in series" :key="s.label">
          <linearGradient :id="uid+'stroke'+i" x1="0" x2="1" y1="0" y2="0">
            <stop :stop-color="s.from"/><stop offset=".83" :stop-color="s.to"/>
          </linearGradient>
          <linearGradient :id="uid+'haze'+i" gradientUnits="userSpaceOnUse" x1="0" x2="0" :y1="y(i?96:150)" :y2="y(i?60:94)">
            <stop :stop-color="s.main" stop-opacity=".15"/><stop offset="1" :stop-color="s.main" stop-opacity="0"/>
          </linearGradient>
        </template>
      </defs>
      <g v-for="t in marks" :key="t">
        <text x="0" :y="y(t)+4" class="tick">{{t}}</text>
        <path :d="'M30 '+y(t)+'H'+(width-7)" stroke="#e9e9ed"/>
      </g>
      <g class="traces">
        <g v-for="(s,k) in series" :key="s.label" :color="s.main">
          <g v-for="(part,i) in paths[k]" :key="i">
            <path :d="part.area" :fill="pathColor(k,'haze')" class="ribbon"/>
            <path :d="part.line" :stroke="pathColor(k,'stroke')" stroke-width="3.3" stroke-linecap="round" fill="none" class="ribbon"/>
          </g>
          <template v-for="(p,i) in visits" :key="i">
            <circle v-if="p&&i!==active" :cx="x(i)" :cy="y(p[k]!)" r="3.4" fill="currentColor" stroke="white" stroke-width="1.8"/>
          </template>
        </g>
      </g>
      <line class="guide" :class="{inspecting:hovered!==undefined}" :x1="x(active)" :x2="x(active)" :y1="top" :y2="floor" stroke="#797485" stroke-dasharray="2 4" opacity=".55"/>
      <g v-if="reading" v-for="(s,k) in series" :key="s.label" :color="s.main" class="marker" :transform="'translate('+x(active)+' '+y(reading[k]!)+')'">
        <circle class="aura" :key="active" r="11" fill="currentColor" opacity=".12"/>
        <circle r="5.8" fill="currentColor" stroke="white" stroke-width="2.6"/>
        <text class="emphasis" :x="active===0?12:active===4?-12:0" :y="k===0?-13:22"
          :text-anchor="active===0?'start':active===4?'end':'middle'">{{reading[k]}}</text>
      </g>
      <text v-if="!reading" :x="x(active)" :y="height/2" text-anchor="middle">缺测</text>
      <rect class="week-pill" :x="x(active)-30" :y="height-24" width="60" height="23" rx="11.5" fill="#f0f0f5"/>
      <g v-for="(week,i) in weeks" :key="week">
        <text :x="x(i)" :y="height-8" text-anchor="middle" :class="{current:i===active}">{{week}}</text>
      </g>
    </svg>
  </div>
</template>
<style scoped>
.pressure-plot{width:100%;font-variant-numeric:tabular-nums;min-width:0}
.plot-key,.plot-key span{display:flex;align-items:center;gap:18px;color:#626372;font-size:13px}
.plot-key span{gap:7px}.plot-key span::before{content:'';background:var(--key);width:9px;height:9px;border-radius:50%}
.plot-key small{margin-left:auto;color:#777889;font-size:12px}
svg{display:block;overflow:visible;width:100%;margin:9px 0 0;padding:0;touch-action:pan-y pinch-zoom;cursor:crosshair;user-select:none}
.guide{opacity:0;pointer-events:none}
.guide.inspecting,svg:focus-visible .guide{opacity:.5}
.dragging svg{cursor:ew-resize}
.dragging .week-pill,svg:focus-visible .week-pill{fill:#ebeafc}
.dragging .aura{r:14px}
svg .marker,svg .traces{pointer-events:none}
svg:focus-visible{outline-offset:5px;border-radius:7px}
text{font:450 12px 'Segoe UI','Microsoft YaHei',sans-serif;fill:#737581}
.tick{font-size:11.5px;fill:#888b98}
text.current{font-weight:600;fill:#343344}
text.emphasis{font-size:14.5px;font-weight:650;fill:currentColor;paint-order:stroke;stroke:white;stroke-width:4;stroke-linejoin:round}
@media(prefers-reduced-motion:no-preference){
  .ribbon{transition:d .34s cubic-bezier(.22,.67,.3,1)}
  .traces circle{transition:cy .34s cubic-bezier(.22,.67,.3,1)}
  .guide{transition:opacity .16s}
  .week-pill{transition:x .2s cubic-bezier(.22,.75,.2,1),fill .18s}
  .dragging .week-pill{transition:none}
  .aura{animation:locate .42s ease-out}
  .revealing .traces{animation:trace-in .94s cubic-bezier(.22,.66,.27,1) both}
  .revealing .marker{animation:point-in .32s .56s ease-out backwards}
}
@keyframes trace-in{from{clip-path:inset(-30% 106% -30% -6%)}to{clip-path:inset(-30% -6% -30% -6%)}}
@keyframes point-in{from{opacity:0}}
@keyframes locate{from{r:6px;opacity:.3}55%{r:14px}}
</style>
