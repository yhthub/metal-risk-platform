<script setup lang="ts">
import { clinic, home, pairedSummary } from '~/utils/hypertensionFollowup'

const props = defineProps<{ group: boolean, clinical?:boolean }>()
const visit=defineModel<number>('visit',{default:4})
const scene=defineModel<'clinic'|'home'>('scene',{default:'clinic'})
const diastolic=ref(false)
const alternate=computed({
  get:()=>props.group?diastolic.value:scene.value==='home',
  set:(second:boolean)=>{
    if(props.group)diastolic.value=second
    else scene.value=second?'home':'clinic'
  }
})
const paired = pairedSummary()
const visits = computed(() => alternate.value ? home : clinic['P-017']!)
const label = computed(() => props.group ? alternate.value ? '舒张压' : '收缩压' : alternate.value ? '家庭' : '诊室')
const pairs = computed(() => Object.entries(clinic).flatMap(([id,v]) => {
  const n = alternate.value ? 1 : 0
  return v[4] ? [{ id, a:v[0][n], b:v[4][n], delta:v[4][n]-v[0][n] }] : []
}))
watch(()=>props.group,()=>{diastolic.value=false})
</script>

<template>
  <section class="bp-figure" :aria-label="group ? '配对人群血压变化' : '个人血压随访'">
    <div class="figure-head">
      <h2>{{ group ? '配对血压变化' : '12 周血压随访' }}</h2>
      <div class="toggle" :class="{second:alternate}" role="group" :aria-label="group ? '切换血压指标' : '切换测量场景'">
        <button v-for="(item,i) in (group ? ['收缩压','舒张压'] : ['诊室','家庭'])" :key="item"
          type="button" :aria-pressed="alternate === !!i" @click="alternate = !!i">{{ item }}</button>
      </div>
    </div>
    <PressurePlot v-if="!group" :visits="visits" :selected="visit" @pick="visit=$event" legend />
    <div v-else class="pair-list">
      <div class="pair head"><span>编号</span><span>基线</span><span>12 周</span><span>变化量</span><span>mmHg</span></div>
      <div class="pair" v-for="row in pairs" :key="row.id" :class="{up:row.delta>0,even:!row.delta}">
        <NuxtLink v-if="clinical" :to="{path:'/assessment',query:{id:row.id}}" :aria-label="'查看'+row.id+'的随访档案'">{{row.id}}</NuxtLink><span v-else>{{row.id}}</span>
        <span>{{row.a}}</span><b>{{row.b}}</b>
        <span class="plot" aria-hidden="true"><i :style="{width:Math.abs(row.delta)/32*100+'%'}"/></span>
        <strong>{{row.delta>0?'+':''}}{{String(row.delta).replace('-','−')}}</strong>
      </div>
    </div>
    <p aria-live="polite" v-if="group">{{paired.n}} 人配对，{{ label }}平均下降 <strong>{{ Math.abs(alternate ? paired.dbp : paired.sbp).toFixed(2) }} mmHg</strong>。<span style="white-space:nowrap">P-024 末次缺测。</span></p>
    <p v-else aria-live="polite">{{ label }}{{ alternate ? ' 7 日均值' : '血压' }}由 <strong>{{ visits[0]?.join('/') }}</strong> 降至 <strong>{{ visits[4]?.join('/') }} mmHg</strong>，变化为 −{{ visits[0]![0]-visits[4]![0] }}/−{{ visits[0]![1]-visits[4]![1] }} mmHg。</p>
  </section>
</template>

<style scoped>
.bp-figure { min-width:0;font-variant-numeric:tabular-nums;padding:26px 32px 24px;align-self:center; }
.figure-head,.toggle { display:flex;align-items:center;flex-wrap:wrap;gap:8px; }
.figure-head { justify-content:space-between;margin-bottom:19px; }
h2 { font-size:19px;font-weight:650;letter-spacing:-.025em;color:#22222a }
.toggle { position:relative;isolation:isolate;padding:3px;background:#f1f1f4;border-radius:12px;gap:2px; }
.toggle::before{content:"";position:absolute;inset:3px auto 3px 3px;width:calc(50% - 4px);border-radius:inherit;background:white;box-shadow:0 1px 4px #16161c13;z-index:-1}
.toggle.second::before{transform:translateX(calc(100% + 2px))}
.toggle button { cursor:pointer;color:#656775;padding:6px 13px;line-height:1.4;font-size:13px;border-radius:9px; }
.toggle button[aria-pressed=true] { color:#22232b;font-weight:600; }
.toggle button:hover{color:#252546}
.pair:has(a){position:relative;border-radius:6px}
.pair a{text-align:left;color:#504a99;cursor:pointer}
.pair a::after{content:'';position:absolute;inset:0;z-index:1;border-radius:6px}
.pair:has(a):is(:hover,:focus-within){background:#f5f5fb;box-shadow:0 0 0 4px #f5f5fb}
.pair:is(:hover,:focus-within) a{text-decoration:underline;text-underline-offset:3px}
.pair:is(:hover,:focus-within) .plot i{transform:scaleY(1.22)}
.pair-list {font:500 14px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;color:#646472}
.pair {display:grid;grid-template-columns:1.16fr 1fr 1fr 4.5fr 48px;gap:8px;align-items:center;min-height:32px;text-align:center}
.pair span:first-child{text-align:left}.pair>:last-child{text-align:right}
.pair.head{font-size:12px;color:#7b7b87;min-height:22px;padding-bottom:5px}
.pair b{color:#26262e;font-weight:620}
.pair strong{color:#564ab5}.pair.up strong{color:#bb4058}.pair.even strong{color:#555560}
.plot{position:relative;height:100%;background:linear-gradient(to right,transparent calc(75% - .5px),#dbdbe3 calc(75% - .5px),#dbdbe3 calc(75% + .5px),transparent calc(75% + .5px))}
.plot i{display:block;position:absolute;top:calc(50% - 5px);height:10px;right:25%;border-radius:6px 2px 2px 6px;background:linear-gradient(90deg,#7764d9,#c2bafa)}
.up .plot i{left:75%;border-radius:2px 6px 6px 2px;right:auto;background:linear-gradient(90deg,#ffb5ac,#eb6575)}
p { margin:18px 0 0;color:#606372;font-size:14px;line-height:1.75; }
strong { color:#292935;font-weight:610; }
@media(prefers-reduced-motion:no-preference){
  .plot i{transition:width .28s ease,transform .2s ease}
  .pair{transition:background .18s,box-shadow .18s}
  .toggle::before{transition:transform .3s cubic-bezier(.22,.75,.18,1.06)}
}
@media(max-width:660px) {
  .bp-figure { padding:18px 16px; }
  .toggle button { font-size:12px; padding:7px 9px; }
  h2 { font-size:16px; }
  .pair{font-size:12px;gap:6px;grid-template-columns:46px 28px 35px auto 38px}
}
</style>
