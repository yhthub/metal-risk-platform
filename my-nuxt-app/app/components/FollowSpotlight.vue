<script setup lang="ts">
import {clinic,home,weeks,personal,visitOffsets} from '~/utils/hypertensionFollowup'
const chosen=ref(4)
const hover=ref<number>()
const current=computed(()=>hover.value??chosen.value)
const source=ref<'clinic'|'home'>('clinic')
const data=computed(()=>source.value==='clinic'?clinic['P-017']!:home)
const values=computed(()=>data.value[current.value]!)
const comparison=computed(()=>{
  if(current.value===0)return '首次记录'
  const deltas=values.value.map((n,i)=>n-data.value[0]![i]!)
  return '较基线 '+deltas.map(n=>n>0?'+'+n:n.toString().replace('-','−')).join(' / ')+' mmHg'
})
const followNote=computed(()=>{
  const visit=personal[current.value]!
  if(source.value==='clinic')return visit.note
  return '该周服药 '+visit.days+' 天，步行 '+visit.walk+' 分钟，体重 '+visit.weight+' kg。'
})

const chart=ref<HTMLElement>()
const playbackButton=ref<HTMLButtonElement>()
const plan=computed(()=>({
  path:'/plan/hypertension',
  query:{week:visitOffsets[chosen.value],scene:source.value}
}))
const running=ref(false)
const revealed=ref(false)
const played=ref(false)
const intervalMs=2400
const last=visitOffsets.length-1
const action=computed(()=>{
  if(running.value)return '暂停回放'
  if(!played.value)return '回放随访'
  return chosen.value===last?'重新回放':'继续回放'
})
let timer:ReturnType<typeof setInterval>|undefined
let observer:IntersectionObserver
function pause(){
  clearInterval(timer)
  running.value=false
}
function togglePlayback(){
  if(running.value){pause();return}
  hover.value=undefined
  played.value=true
  if(chosen.value===last)chosen.value=0
  running.value=true
  timer=setInterval(()=>{
    chosen.value++
    if(chosen.value===last)pause()
  },intervalMs)
}
function start(){
  pause()
  chosen.value=0
  playbackButton.value?.focus({preventScroll:true})
  chart.value?.scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  togglePlayback()
}
defineExpose({start})
function browse(i?:number){
  if(i!==undefined)pause()
  hover.value=i
}
function pick(i:number){
  pause()
  chosen.value=i
}
function switchSource(next:typeof source.value){
  if(next===source.value)return
  pause()
  hover.value=undefined
  source.value=next
}
function switchKey(event:KeyboardEvent){
  const next=event.key==='ArrowLeft'?'clinic':'home'
  switchSource(next)
  const row=event.currentTarget as HTMLElement
  row.querySelectorAll('button')[next==='clinic'?0:1]?.focus()
}
function background(){if(document.hidden)pause()}
onMounted(()=>{
  observer=new IntersectionObserver(([entry])=>{
    if(!entry?.isIntersecting)pause()
    else if(entry.intersectionRatio>=.34)revealed.value=true
  },{threshold:[0,.34]})
  observer.observe(chart.value!)
  document.addEventListener('visibilitychange',background)
})
onDeactivated(pause)
onBeforeUnmount(()=>{
  pause()
  observer?.disconnect()
  document.removeEventListener('visibilitychange',background)
})
</script>
<template>
  <div class="spot">
    <div class="copy">
      <div class="meta">高血压专项随访</div>
      <h2>十二周，<br/>看见血压的变化。</h2>
      <p>切换诊室与家庭记录，查看同一个案在五个时间点的血压读数和干预安排。</p>
      <NuxtLink :to="plan">查看个人干预方案 <span>→</span></NuxtLink>
      <NuxtLink to="/assessment?scope=group">浏览群体档案 <span>→</span></NuxtLink>
    </div>
    <div ref="chart" class="example" :class="{revealed}">
      <header>
        <span>合成档案 · P-017</span>
        <div class="switch" role="group" aria-label="测量场景" @keydown.left.prevent="switchKey" @keydown.right.prevent="switchKey" :class="{home:source==='home'}"><button type="button" :aria-pressed="source==='clinic'" @click="switchSource('clinic')">诊室</button>
          <button type="button" :aria-pressed="source==='home'" @click="switchSource('home')">家庭</button></div>
      </header>
      <div class="reading" aria-live="polite"><strong :key="source+current">{{values[0]}}<span>/</span>{{values[1]}}</strong> mmHg <span class="legend"><i/>收缩压<i/>舒张压</span></div>
      <div class="change">
        <b>{{weeks[current]}}</b><span>{{comparison}}</span>
        <button ref="playbackButton" type="button" class="replay" :class="{playing:running}" @click="togglePlayback">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="12" r="10" stroke="currentColor" fill="none" stroke-width="1.6" :opacity="running ? .2 : .8"/>
            <template v-if="running">
              <circle :key="chosen" class="step" :style="{animationDuration:intervalMs+'ms'}" cx="12" cy="12" r="10" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" pathLength="1" transform="rotate(-90 12 12)"/>
              <path d="M9 8h2v8H9zm4 0h2v8h-2z"/>
            </template>
            <path v-else d="M9.6 7.9a.55.55 0 0 1 .83-.48l6.34 4.1a.57.57 0 0 1 0 .96l-6.34 4.1a.55.55 0 0 1-.83-.48Z"/>
          </svg>
          {{action}}
        </button>
      </div>
      <PressurePlot :visits="data" :selected="chosen" :revealing="revealed" @pick="pick" @preview="browse" />
      <div class="follow-note" aria-live="polite"><div :key="source+current"><b>{{source==='clinic'?'复评记录':'居家记录'}}</b>{{followNote}}</div></div>
    </div>
  </div>
</template>
<style scoped>
.spot{display:grid;grid-template-columns: .94fr 1.06fr;align-items:center;gap:6%;padding:clamp(36px,5.3vw,86px);border-radius:36px;background:radial-gradient(ellipse at 95% 100%,#d7f3fb,transparent 65%),linear-gradient(127deg,#f1f6fd,#e6eeff);color:#181c27;font-weight:450;text-align:left}
.meta{font-size:16px;font-weight:600;color:#1d60c5}
h2{margin:20px 0;font-size:clamp(32px,3.15vw,50px);font-weight:710;letter-spacing:-.045em;line-height:1.28}
.copy p{color:#5d6879;font-size:17px;line-height:1.8;max-width:22em;margin:0 0 28px}
.copy a{font-size:16px;font-weight:550;color:#185fcc;display:block;width:max-content;padding:7px 0}
.copy a span{display:inline-block;transition:transform .2s}
.copy a:hover span{transform:translateX(5px)}
.example{scroll-margin-top:64px;background:#ffffffeb;border-radius:28px;padding:26px 30px;box-shadow:0 24px 60px -23px #4f619c42,0 2px 10px #4c618405;border:1px solid #fff}
header,.switch,.reading,.legend,.weeks{display:flex;align-items:center}
header{justify-content:space-between;gap:12px;font-size:14px;color:#687581}
.switch{isolation:isolate;position:relative;background:#f0f0f5;padding:3px;border-radius:20px}
.switch::before{content:'';position:absolute;z-index:-1;inset:3px auto 3px 3px;width:calc(50% - 3px);border-radius:20px;background:white;box-shadow:0 1px 5px #3431481d}
.switch.home::before{transform:translateX(100%)}
button{color:inherit;cursor:pointer;font-size:13px;border-radius:20px;border:none;background:transparent;padding:6px 15px;line-height:1.55}
.switch button[aria-pressed=true]{color:#242737}
.switch button:hover{color:#1c5ac5}
button:focus-visible{outline:2px solid #5653b0;outline-offset:2px}
.replay{display:inline-flex;align-items:center;gap:6px;padding:6px 9px;margin-left:auto;white-space:nowrap;background:#eff6ff;color:#1d5ab7;font-weight:550}
.replay:is(:hover,:focus-visible),.replay.playing{background:#e2eeff;color:#134592}
.step{stroke-dasharray:1}
.reading{gap:8px;color:#617181;font-size:14px;margin-top:20px;align-items:baseline}
.reading strong{font:650 42px/1.2 'Segoe UI',sans-serif;letter-spacing:-.045em;color:#141c2f}
.reading strong span{font-weight:300;margin-inline:2px;color:#7a8ca7}
.legend{margin-left:auto;font-size:12px}
.legend i{width:7px;height:7px;border-radius:50%;background:#e74567;margin:0 5px 0 10px}
.legend i+i{background:#635acb}
.change{margin-top:6px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:13px;color:#637289;font-variant-numeric:tabular-nums}
.change b{font-weight:580;color:#1f5cc3}
.change span{border-left:1px solid #d6dfee;padding-left:10px}
.follow-note b{color:#194fae;font-weight:600;margin-right:9px}
.reading strong{font-variant-numeric:tabular-nums}
.follow-note{margin-top:16px;font-size:14px;line-height:1.7;color:#384657;border-top:1px solid #e3e7ec;padding-top:14px;min-height:4.4em}
@media(max-width:960px){.spot{padding:34px;gap:26px;grid-template-columns:.76fr 1fr}.example{padding:20px}.reading{flex-wrap:wrap}.legend{width:100%;margin:4px 0 0}.legend i:first-child{margin-left:0}}
@media(max-width:720px){.spot{padding:26px 14px 14px;grid-template-columns:1fr;border-radius:24px}.example{padding:18px 15px;border-radius:18px}.copy{padding-inline:10px}.copy p{font-size:15px;margin-bottom:15px}.copy a{display:inline-block;font-size:14px;margin-right:10px}h2{font-size:clamp(22px,5.8vw,31px);margin:8px 0}h2 br{display:none}.reading strong{font-size:34px}.weeks button{min-width:15%;font-size:11px}.meta{font-size:14px}.switch button{padding:5px 10px}header{font-size:12px;flex-wrap:wrap}.follow-note{font-size:13px}}
@media(prefers-reduced-motion:no-preference){
  .reading strong,.follow-note>div{animation:appear .25s ease-out}
  .switch::before{transition:transform .32s cubic-bezier(.22,.75,.18,1.08)}
  .step{animation:elapsed linear}
  .replay{transition:background .18s,color .18s,transform .18s}
  .replay:active{transform:scale(.965)}
  .example.revealed{animation:lift .68s cubic-bezier(.15,.75,.24,1) both}
  .switch button{transition:color .2s,background-color .2s}
}
@keyframes appear {from{opacity:.6;transform:translateY(4px)}}
@keyframes elapsed{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes lift{from{transform:translateY(16px);box-shadow:0 14px 26px -20px #603c6921}}
@media(max-width:440px){.change{gap:5px;min-height:34px}.change span{padding-left:6px}.replay{padding:5px 7px;font-size:12px;gap:4px}}
@media(max-width:410px){.change{font-size:12px}.weeks button{min-height:35px}.follow-note{min-height:6.4em}}
.example :deep(.pressure-plot){margin-top:13px}

</style>
