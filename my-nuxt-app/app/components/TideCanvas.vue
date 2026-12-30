<script setup lang="ts">
import type { Beam, Marker } from '~/utils/metalDrift'
import {createExposureRibbon} from '~/utils/exposureRibbon'

const props=defineProps<{night?:boolean;compact?:boolean;paused?:boolean}>()
const emit=defineEmits<{
  positions:[points:Marker[],beams:Beam[]]
  protection:[group:string[],still:boolean]
}>()
const canvas=ref<HTMLCanvasElement>()
let ribbon:ReturnType<typeof createExposureRibbon>
let frame=0, last=0, clock=0, x=.5, y=.5, pressure=0
let inView=false, active=true, ready=false
let resize:ResizeObserver, view:IntersectionObserver, motion:MediaQueryList
const target={x:.5,y:.5,pressure:0}
function permitted(){
  return active&&ready&&inView&&!props.paused&&!motion.matches&&!document.hidden
}
function steer(e:PointerEvent){
  if(!permitted()||e.pointerType==='touch')return
  const box=canvas.value!.getBoundingClientRect()
  if(!box.width||!box.height)return
  const u=(e.clientX-box.left)/box.width,v=(e.clientY-box.top)/box.height
  if(u<0||u>1||v<.04||v>.96){release();return}
  target.x=u
  target.y=v
  if(pressure<.01){x=u;y=v}
  target.pressure=1
  requestFrame()
}
function pulse(e:PointerEvent){
  if(!permitted()||!e.isPrimary||e.button!==0||(e.target as Element).closest('button,a'))return
  const box=canvas.value!.getBoundingClientRect()
  if(!box.width||!box.height)return
  const u=(e.clientX-box.left)/box.width,v=(e.clientY-box.top)/box.height
  ribbon?.pulse(u,v,clock)
}
function release(){target.pressure=0}
function hold(key?:string){ribbon?.metals?.hold(key)}
function intervene(key?:string){
  const current=ribbon?.metals
  if(!current)return
  current.intercept(key)
  draw()
  requestFrame()
}
let protectedView:string[]|undefined, staticView=false
function draw(){
  if(!ready)return
  const scene=ribbon?.paint(clock,x,y,pressure,!!props.night,!!props.paused||motion.matches)
  if(!scene)return
  emit('positions',scene.points,scene.beams)
  if(protectedView!==scene.lastGroup || staticView!==scene.still){
    protectedView=scene.lastGroup
    staticView=scene.still
    emit('protection',protectedView,staticView)
  }
}
function requestFrame(){
  if(!frame&&permitted()){
    last=performance.now()
    frame=requestAnimationFrame(tick)
  }
}
function tick(now:number){
  frame=0
  if(!permitted())return
  const dt=Math.min((now-last)/1000,.08)
  const interval=(target.pressure||pressure>.01) ? .014 : .031
  if(dt>=interval){
    last=now
    clock+=dt
    const ease=1-Math.exp(-dt*12)
    x+=(target.x-x)*ease
    y+=(target.y-y)*ease
    pressure+=(target.pressure-pressure)*(1-Math.exp(-dt*(target.pressure?9:5)))
    draw()
  }
  // The workbench gets one short entrance; it rests until approached again.
  if(!props.compact||clock<2.2||pressure>.004||target.pressure)frame=requestAnimationFrame(tick)
}
function sync(){
  if(permitted())requestFrame()
  else{
    cancelAnimationFrame(frame)
    frame=0
    release()
    pressure=0
    if(ready)draw()
  }
}
function measure(){
  if(!canvas.value?.clientWidth)return
  ribbon?.resize()
  draw()
}
watch(()=>props.paused,sync)
watch(()=>props.night,draw)
onMounted(()=>{
  const el=canvas.value!
  ribbon=createExposureRibbon(el,props.compact)
  if(!ribbon)return
  motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  ready=true
  motion.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  resize=new ResizeObserver(measure)
  resize.observe(el)
  view=new IntersectionObserver(([entry])=>{inView=!!entry?.isIntersecting;sync()})
  view.observe(el)
  measure()
})
onActivated(()=>{active=true;sync()})
onDeactivated(()=>{active=false;hold();sync()})
onBeforeUnmount(()=>{
  ready=false
  cancelAnimationFrame(frame)
  motion?.removeEventListener('change',sync)
  document.removeEventListener('visibilitychange',sync)
  resize?.disconnect()
  view?.disconnect()
})
defineExpose({steer,release,pulse,hold,intervene})
</script>

<template>
  <canvas class="flow" aria-hidden="true" ref="canvas" />
</template>

<style scoped>
.flow{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
</style>
