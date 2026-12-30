<script setup lang="ts">
const chapters=[
  ['overview','系统首页'],['case-journey','个人干预'],['capabilities','随访回放'],
  ['cohort','群体档案'],['experience-guide','快速开始']
] as const
const current=ref(0)
const props=defineProps<{night:boolean}>()
const dark=ref(false)
let frame=0
function mark(){
  const mid=window.innerHeight/2
  let distance=Infinity
  for(const [index,[id]] of chapters.entries()){
    const box=document.getElementById(id)?.getBoundingClientRect()
    if(!box)continue
    const gap=Math.max(0,box.top-mid,mid-box.bottom)
    if(gap<distance){distance=gap;current.value=index}
    if(id==='cohort')dark.value=box.top<mid&&box.bottom>mid
  }
}
function visit(index:number){
  const block=document.getElementById(chapters[index]![0])
  if(!block)return
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  block.scrollIntoView({behavior:reduce?'instant':'smooth',block:index===0||block.clientHeight>window.innerHeight-140?'start':'center'})
}
function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;mark()})
}
function stop(){
  cancelAnimationFrame(frame)
  frame=0
  window.removeEventListener('scroll',schedule)
  window.removeEventListener('resize',schedule)
}
onActivated(()=>{
  mark()
  window.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('resize',schedule)
})
onDeactivated(stop)
onBeforeUnmount(stop)
</script>
<template>
  <nav class="chapters" aria-label="首页章节" :class="{dark:dark||(current===0&&props.night)}">
    <button v-for="([id,label],index) in chapters" :key="id" type="button" :aria-current="index===current?'location':undefined"
      :aria-controls="id" @click="visit(index)">
      <span>{{label}}</span>
    </button>
  </nav>
</template>
<style scoped>
.chapters{position:fixed;right:clamp(10px,1.25vw,36px);top:50%;transform:translateY(-50%);z-index:5;display:grid;justify-items:end}
button{position:relative;width:30px;height:30px;display:grid;place-items:center;background:none;border:0;cursor:pointer;border-radius:50%;padding:0}
button::before{content:"";width:6px;height:6px;border-radius:5px;background:#94a5bf}
.dark button::before{background:#9dbbda}
button[aria-current]::before{height:18px;background:#215fc8}
.dark button[aria-current]::before{background:#c9f2ff}
button span{position:absolute;right:100%;font-size:13px;line-height:1.6;padding:5px 12px;border-radius:9px;background:#102950;color:#fff;white-space:nowrap;opacity:0;pointer-events:none;transform:translateX(4px)}
button:hover span,button:focus-visible span{opacity:1;transform:translateX(0)}
button:focus-visible{outline:2px solid #4e89e7}
@media(prefers-reduced-motion:no-preference){button::before,button span{transition:height .26s,background .26s,transform .18s,opacity .18s}}
@media(max-width:1100px),print{.chapters{display:none}}
</style>
