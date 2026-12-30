<script setup lang="ts">
import { ArrowRight,Right } from '@element-plus/icons-vue'
import type TideCanvas from './TideCanvas.vue'
import FollowDetail from './FollowDetail.vue'
import records from '~/data/g01Archive.json'
import {buildRegistry,cohortTotals,filterArchive,outcomeText} from '~/utils/clinicalArchive'
import { clinic,pairedSummary } from '~/utils/hypertensionFollowup'
const paired=pairedSummary()
const wave=ref<InstanceType<typeof TideCanvas>>()
const detail=ref<InstanceType<typeof FollowDetail>>()
const fallbackTrigger=ref<HTMLButtonElement>()
const grades=['controlled','uncontrolled','missing'] as const
type Category=typeof grades[number]
const hovered=ref<Category>()
const focused=ref<Category>()
const highlight=computed(()=>hovered.value??focused.value)
function showGrade(grade:Category,fromChart=false){
  if(fromChart)fallbackTrigger.value?.focus({preventScroll:true})
  hovered.value=undefined
  detail.value?.show('end',grade)
}
const cohort=filterArchive(buildRegistry(records,clinic),'','','tracked','code')
const end=cohortTotals(cohort)
const slices=grades.map((key,i,list)=>({
  key,value:end[key],length:Math.max(0,100*end[key]/end.n-5),
  offset:-(100*list.slice(0,i).reduce((sum,v)=>sum+end[v],0)/end.n+2.5),
  color:['#2374de','#ee8965','#ccd6e4'][i]
}))
</script>
<template>
  <section class="overview no-print" aria-label="第十二周复评概况">
    <div class="lead" @pointermove="wave?.steer($event)" @pointerleave="wave?.release()" @pointercancel="wave?.release()">
      <TideCanvas compact class="alloy" ref="wave"/>
      <div class="label"><span>G01</span> 高血压专项</div>
      <h2>第 12 周复评</h2>
      <NuxtLink to="/assessment?scope=group" class="registry">36 人 · 3 个工序 · 合成档案 <el-icon><ArrowRight/></el-icon></NuxtLink>
    </div>
    <div class="pairing">
      <h3><button type="button" @click="detail?.show('pair')" aria-haspopup="dialog">配对达标人数 <el-icon><ArrowRight/></el-icon></button></h3>
      <div class="numbers">{{paired.start}} <el-icon><Right/></el-icon><strong>{{paired.end}}</strong><small>/ {{paired.n}} 人</small></div>
      <p>基线与第 12 周均有记录</p>
      <div class="tracks" aria-hidden="true">
        <div v-for="(n,row) in [paired.start,paired.end]" :key="row"><i v-for="i in paired.n" :key="i" :class="{on:i<=n}" :style="{'--delay':(row*120+i*34)+'ms'}"/></div>
      </div>
    </div>
    <div class="endpoints">
      <div class="circle" aria-hidden="true"><svg viewBox="0 0 105 105" fill="none" stroke-width="10" stroke-linecap="round">
        <g transform="translate(52.5,52.5) rotate(-88)">
          <circle v-for="s in slices" :key="s.key" pathLength="100" r="43" :stroke="s.color" :stroke-dasharray="s.length+' 101'" :stroke-dashoffset="s.offset"
            :class="{muted:highlight&&highlight!==s.key,active:highlight===s.key}" @pointerenter="hovered=s.key" @pointerleave="hovered=undefined" @click="showGrade(s.key,true)" />
        </g></svg>
        <b :key="highlight||'all'">{{highlight?end[highlight]:end.n}}<small> 人</small><em v-if="highlight">{{outcomeText[highlight]}}</em></b>
      </div>
      <div class="report">
        <h3><button ref="fallbackTrigger" type="button" @click="detail?.show('end')" aria-haspopup="dialog">期末确诊者 <span>{{end.n}} 人</span><el-icon><ArrowRight/></el-icon></button></h3>
        <div class="legend">
          <button v-for="s in slices" :key="s.key" type="button" aria-haspopup="dialog" :aria-label="'查看期末'+outcomeText[s.key]+'名单，'+s.value+' 人'"
            :style="{'--tone':s.color}" :class="{active:highlight===s.key}" @pointerenter="hovered=s.key" @pointerleave="hovered=undefined"
            @focus="focused=s.key" @blur="focused=undefined" @click="showGrade(s.key)">{{outcomeText[s.key]}} <b>{{s.value}}</b></button>
        </div>
        <NuxtLink to="/plan/hypertension?scope=group">群体干预方案 <el-icon><ArrowRight/></el-icon></NuxtLink>
      </div>
    </div>
    <FollowDetail ref="detail" :rows="cohort" />
  </section>
</template>
<style scoped>
.overview{display:grid;grid-template-columns:1.32fr .84fr 1fr;gap:0;border:1px solid #1b1e2409;background:#fff;border-radius:24px;overflow:hidden;box-shadow:var(--paper-shadow)}
.overview>div{position:relative;align-content:center;min-width:0;padding:26px clamp(24px,2.25vw,38px)}
.overview .lead{isolation:isolate;overflow:hidden;background:radial-gradient(ellipse 38% 64% at 76% 50%,#cfecff,transparent),linear-gradient(105deg,#f2f8ff,#fafcff 74%,white)}
.lead .alloy{position:absolute;inset:3% 0 3% auto;z-index:-1;width:58%;height:94%;mask-image:linear-gradient(90deg,transparent,#000 33%,#000 85%,transparent)}
.lead:is(:hover,:focus-within) .registry{color:#1058bc}
.pairing::before{content:"";position:absolute;width:1px;background:#edf2f8;top:20%;bottom:20%;left:0}
.label,.lead a,.numbers,.endpoints,.legend,.report a{display:flex;align-items:center}
.label{gap:10px;font-size:14px;font-weight:550;color:#3d5570}
.label span{font:600 13px/1.15 'Segoe UI',sans-serif;color:#175ac1;border-right:1px solid #c9d8e9;padding-right:9px}
.lead h2{font-size:clamp(25px,2.05vw,34px);font-weight:670;letter-spacing:-.04em;color:#122545;margin:10px 0;line-height:1.24}
.overview a{gap:6px;font-size:13px;font-weight:520;width:max-content;color:#185bb4;line-height:1.65}
.lead a{color:#435e7f}
.overview a:hover{text-decoration:underline;text-underline-offset:4px}
.overview h3{font-size:14px;color:#555664;font-weight:540}
.numbers{gap:12px;letter-spacing:-.03em;font:550 31px/1.26 "Segoe UI",sans-serif;margin:7px 0;color:#403b4f}
.numbers strong{font-size:34px;color:#195ec7;font-weight:640}
.numbers .el-icon{font-size:19px;color:#aeacb8}
.numbers small,.pairing p{color:#6e6f7b;font-size:13px;font-weight:435;letter-spacing:0}
.numbers small{align-self:flex-end;margin:0 0 5px -5px}
.tracks{position:absolute;right:10%;top:41%;display:grid;gap:6px}
.tracks>div{display:flex;gap:4px}
.tracks i{height:13px;width:6px;border-radius:4px;background:#efeff4}
.tracks .on{background:#a5cef7}
.tracks>div+div .on{background:#2975df}
.endpoints{justify-content:center;gap:clamp(15px,1.7vw,30px)}
.endpoints::before{position:absolute;content:'';width:1px;background:#efeff2;top:20%;bottom:20%;left:0}
.circle{display:grid;place-items:center;width:clamp(76px,5.8vw,98px);flex:none}
.circle svg,.circle b{grid-area:1/1}
.circle svg{display:block;width:100%}
.circle b{letter-spacing:-.03em;font:610 24px/1.2 'Segoe UI',sans-serif}
.circle small{font-weight:450;font-size:12px}
.report{min-width:0}
.report h3 span{display:none}
.legend{gap:12px;margin:13px 0;color:#72717e;font-size:12px;white-space:nowrap}
.legend b{color:#29293a;font-weight:590;font-size:14px}
.legend button{z-index:1;position:relative;line-height:1.6;border-radius:5px;white-space:nowrap}
.legend button::before{content:"";display:inline-block;width:7px;height:7px;margin:0 5px 1px 0;border-radius:50%;background:var(--tone)}
.legend .active{color:#23232c;box-shadow:0 0 0 4px #edf5ff;background:#edf5ff}
.circle{pointer-events:none;position:relative;z-index:1}
.circle circle{pointer-events:stroke;cursor:pointer}
.circle .active{stroke-width:13}
.circle .muted{opacity:.31}
.circle b{display:block;text-align:center}
.circle em{font:500 11px/1.25 "Microsoft YaHei",sans-serif;color:#646371;display:block;margin-top:1px}
@media screen and (min-width:1271px){.overview>div{padding-block:clamp(27px,3.4vh,40px)}}
@media(max-width:1460px){.lead .alloy{width:56%}.overview{gap:0}.overview>div{padding:20px}.tracks i{width:5px;height:11px}.tracks{right:6%}}
@media(max-width:1270px){.tracks{display:none}.legend{gap:6px}.endpoints{gap:10px}.overview{grid-template-columns:1.15fr .77fr 1.15fr}.overview>div{padding:18px}.lead .alloy{width:48%;right:0;mask-image:linear-gradient(90deg,transparent,#000 40%,#000 84%,transparent)}.overview .endpoints{padding-inline:10px}.circle{width:66px}.circle b{font-size:19px}}
@media(max-width:1120px) and (min-width:1025px), (max-width:895px){.circle{display:none}.report h3 span{display:inline;color:var(--ink)}.legend{gap:12px}.overview{grid-template-columns:1.2fr .9fr .97fr}.legend b{font-size:13px}}
@media(max-width:760px){
 .overview{grid-template-columns:1fr 1.18fr;gap:10px}
 .overview .lead{grid-column:1/-1;padding:17px 20px}
 .lead .alloy{width:245px;max-width:55%;right:0}.pairing::before{display:none}
 .lead h2{font-size:25px;margin:8px 0 6px}
 .overview>div{padding:15px;border-radius:17px}
 .overview .endpoints{padding:15px;justify-content:flex-start}
 .overview h3{font-size:13px}
 .legend{gap:9px;margin:8px 0;flex-wrap:wrap}
 .numbers{font-size:25px;gap:7px;margin:3px 0}
 .numbers strong{font-size:27px}
 .pairing p{font-size:12px}
 .report a{font-size:12px}
}
@media(max-width:465px){.overview>div,.overview .endpoints{padding:13px}.pairing p{font-size:11px}.report{width:100%}.legend{gap:5px;font-size:11px}.legend button::before{width:5px;height:5px;margin-right:2px}.legend b{font-size:12px}.numbers small{font-size:12px}.lead .alloy{width:49%}}
@media(max-width:370px){.legend button::before{display:none}.overview>div,.overview .endpoints{padding:11px}.pairing p{white-space:normal}.overview{gap:7px;grid-template-columns:.87fr 1.13fr}.overview .lead{padding-inline:14px}.lead .alloy{width:46%}}
.overview h3 button{display:flex;position:static;align-items:center;gap:5px;font:inherit;text-align:left}
.overview h3 button::after,.lead a::after{content:"";position:absolute;inset:0;border-radius:20px}
.overview h3 button .el-icon{font-size:12px;color:#7587a5}
.report a{position:relative;z-index:1}
.overview>div:has(h3 button:focus-visible,.registry:focus-visible){outline:2px solid #286ac0;outline-offset:-3px;border-radius:20px}
@media(hover:hover){
 .overview>div:hover h3 button,.overview>div:hover h3 button .el-icon{color:var(--blue)}
 .overview>div:hover:not(.lead){background:#fbfbfd}
}
@media(prefers-reduced-motion:no-preference){
 .overview>div,.overview .el-icon,.legend button{transition:background-color .2s,box-shadow .2s,color .2s,transform .2s}
 .overview :is(button,a):is(:hover,:focus-visible) .el-icon{transform:translateX(3px)}
 .lead .alloy{transition:transform .55s cubic-bezier(.2,.8,.2,1)}
 .overview .lead:is(:hover,:focus-within) .alloy{transform:scale(1.07)}
 .tracks i{transform-origin:bottom;animation:rise .46s var(--delay) cubic-bezier(.22,.8,.2,1) both;transition:transform .2s}
 .numbers .el-icon{transition:transform .32s}
 .pairing:is(:hover,:focus-within) .tracks .on{transform:scaleY(1.18)}
 .pairing:is(:hover,:focus-within) .numbers .el-icon{transform:translateX(2px);color:var(--blue)}
 .circle svg{animation:ring-in .56s cubic-bezier(.22,.7,.2,1)}
 .circle circle{transition:stroke-width .2s,opacity .2s}
 .circle b{animation:number-in .18s ease-out}
 @keyframes rise{from{opacity:0;scale:1 .4}}
 @keyframes ring-in{from{opacity:.25;transform:rotate(-36deg) scale(.88)}}
 @keyframes number-in{from{opacity:.55;transform:translateY(2px)}}
}
@media(max-width:380px){.overview h3 button .el-icon{display:none}}
</style>
