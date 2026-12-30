<script setup lang="ts">
import { elementNames } from '~/utils/knowledgeTypes'
import { metalSymbols, type Beam, type Marker } from '~/utils/metalDrift'
import type MetalConnections from './MetalConnections.vue'
import type TideCanvas from './TideCanvas.vue'

import type {SkyMode} from '~/composables/useSkySchedule'
defineProps<{night:boolean;mode:SkyMode}>()
defineEmits<{sky:[value:SkyMode]}>()
const appearances=[
  {value:'auto',name:'自动',title:'自动跟随设备时间，20:00 至次日 06:00 显示星夜'},
  {value:'day',name:'日间',title:'日间模式'},
  {value:'night',name:'星夜',title:'星夜模式'}
] as const
const wave=ref<InstanceType<typeof TideCanvas>>()
const paused=ref(false)
const tide=ref<HTMLDivElement>()
const group=shallowRef<string[]>([])
const shown=computed(()=>group.value.length>0)
const leadCadmium=computed(()=>group.value.length===2 && group.value.includes('Pb') && group.value.includes('Cd'))
const groupName=computed(()=>group.value.map(symbol=>elementNames[symbol]).join('、'))
const still=ref(false)
const connections=ref<InstanceType<typeof MetalConnections>>()
function updateProtection(selected:string[],staticView:boolean){
  group.value=selected
  still.value=staticView
}
const dismissed=ref<string>()
let markers:NodeListOf<HTMLElement>|undefined
function place(points:Marker[],beams:Beam[]){
  connections.value?.place(beams)
  markers??=tide.value?.querySelectorAll<HTMLElement>('.atom')
  markers?.forEach(node=>{
    const p=points.find(m=>m.token===node.dataset.symbol)
    if(!p){
      if(!node.hidden)node.hidden=true
      return
    }
    if(node.hidden)node.hidden=false
    node.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%)'
  })
}
function focusBeam(key:string){
  wave.value?.release()
  wave.value?.hold(key)
}
function inspect(event:Event){
  dismissed.value=undefined
  const node=event?.currentTarget as HTMLElement | undefined
  if(node){
    const box=node.getBoundingClientRect()
    const cx=box.left+box.width/2
    node.style.setProperty('--shift',Math.max(92-cx, Math.min(0,innerWidth-92-cx))+'px')
  }
  if(node?.dataset.symbol)focusBeam(node.dataset.symbol)
}
function resume(){
  const active=tide.value?.querySelector<HTMLElement>(':is(.atom,.beam):is(:hover,:focus-visible)')
  wave.value?.hold(active?.dataset.symbol || active?.dataset.pair)
}
const elements=metalSymbols.map((token,i)=>({
  token,name:elementNames[token],size:[60,54,56,50,52,51,49,50][i]||50
}))
</script>
<template>
  <div class="tide" ref="tide" :class="{night}" @pointermove="wave?.steer($event)"
       @pointerdown="wave?.pulse($event)" @pointerleave="wave?.release()" @pointercancel="wave?.release()">
    <TideCanvas ref="wave" :night="night" :paused="paused" @positions="place" @protection="updateProtection" />
    <MetalConnections ref="connections" @cut="key=>wave?.intervene(key)" @hold="focusBeam" @release="resume" />
    <div class="intervention" :class="{shown}" @pointermove.stop="wave?.release()">
      <button type="button" class="intercept" @click="wave?.intervene()"
        :aria-label="shown?(still?'查看干预前状态':'再次演示智能干预'):'演示智能干预'" aria-describedby="current-description"
        :title="shown?'职业暴露干预示意':'点击任意琥珀色光束或使用按钮，演示智能干预'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path v-if="shown" d="M4 5v5h5M4.5 9a8 8 0 1 1 0 6"/>
          <path v-else d="M12 2.2Q16 5 20 5.3V11Q20 18 12 22Q4 18 4 11V5.3Q8 5 12 2.2Z M12 8v7m-3.5-3.5h7"/>
        </svg>
        {{shown?(still?'干预前':'再次干预'):'演示智能干预'}}
      </button>
      <NuxtLink v-if="shown" class="see-plan" :to="leadCadmium?'/plan/hypertension?week=0':'/plan'">
        <span class="steps">{{groupName}} · 分流演示</span>
        <span>{{leadCadmium?'查看铅镉方案':'查看干预方案'}}</span>
        <svg viewBox="0 0 16 16" width="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10m-4-4 4 4-4 4"/></svg>
      </NuxtLink>
    </div>
    <span id="current-description" class="flow-description" aria-live="polite">{{shown?groupName+'分流演示。可查看岗位防护、健康监测和随访复评方案。':'点击任一琥珀色光束，体验职业暴露风险干预。连线为交互示意。'}}</span>
    <NuxtLink v-for="el in elements" :key="el.token" class="atom" :data-symbol="el.token" :class="[el.token,{dismissed:dismissed===el.token}]" :style="{'--size':el.size+'px'}"
      @pointerenter="inspect" @focus="inspect" @pointerleave="resume" @blur="resume" @keydown.esc="dismissed=el.token"
      :to="{path:'/causal',query:{metals:el.token,outcome:'all'}}" :aria-label="'查看'+el.name+'暴露图谱'">
      <span class="orb">{{el.token}}</span>
      <span class="hint" aria-hidden="true">{{el.name}} · 暴露图谱
        <svg viewBox="0 0 16 16" width="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10m-4-4 4 4-4 4"/></svg>
      </span>
    </NuxtLink>
    <div class="sky" role="group" aria-label="首页光效模式" @pointermove.stop="wave?.release()">
      <button v-for="item in appearances" :key="item.value" type="button" :data-mode="item.value"
        :aria-label="item.title" :title="item.title" :aria-pressed="mode===item.value" @click="$emit('sky',item.value)">
        <svg v-if="item.value==='auto'" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="7.6"/><path d="M10 5.5V10l3 1.8"/>
        </svg>
        <svg v-else-if="item.value==='day'" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="3.6"/><path d="M10 1v2m0 14v2M1 10h2m14 0h2M3.6 3.6 5 5m10 10 1.4 1.4M3.6 16.4 5 15M15 5l1.4-1.4"/>
        </svg>
        <svg v-else viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M8 2.5a7.6 7.6 0 1 0 9.5 9.5A7.6 7.6 0 0 1 8 2.5Z"/><path d="M14.5 2.2v4.6M12.2 4.5h4.6"/>
        </svg>
        <span>{{item.name}}</span>
      </button>
    </div>
    <button class="motion-control" @pointermove.stop="wave?.release()" type="button" :aria-label="paused?'继续血流动画':'暂停血流动画'"
      :title="paused?'继续动画':'暂停动画'" @click="paused=!paused">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path v-if="paused" d="M4 3.2a.6.6 0 0 1 .9-.52l8 4.8a.6.6 0 0 1 0 1.04l-8 4.8a.6.6 0 0 1-.9-.52Z"/>
        <path v-else d="M5.7 3.7v8.6m4.6-8.6v8.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
    </button>
  </div>
</template>
<style scoped>
.tide{position:absolute;inset:auto -1.5% 0;height:52%;user-select:none}
@media(max-height:860px) and (min-width:720px){.tide{height:49%}}
.tide::before{content:'';inset:0;position:absolute;pointer-events:none;background:radial-gradient(ellipse 42% 37% at 10% 45%,#7eb7ff40,transparent),radial-gradient(ellipse 34% 32% at 49% 59%,#69e6ff42,transparent),radial-gradient(ellipse 32% 36% at 86% 37%,#94baff59,transparent)}
.tide.night::before{background:radial-gradient(ellipse 44% 32% at 20% 48%,#00499c47,transparent),radial-gradient(ellipse 40% 35% at 56% 58%,#007ad445,transparent),radial-gradient(ellipse 30% 36% at 93% 33%,#1c60ba3f,transparent)}
.sky,.motion-control{border-radius:32px;position:absolute;bottom:26px;color:#39557e;background:#eff5fd;border:1px solid #dae7f8a6;cursor:pointer;height:36px;display:flex;align-items:center;justify-content:center}
.sky{left:calc(1.5% + 3vw);padding:3px;gap:1px;height:40px;bottom:24px}
.sky button{display:inline-flex;align-items:center;justify-content:center;padding:0 12px;gap:5px;height:32px;border:0;border-radius:24px;cursor:pointer;font:inherit;font-size:13px;line-height:1;font-weight:530;color:inherit;background:none}
.sky svg{width:16px;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.55}
.sky button:hover{background:#dfeafb}
.sky button[aria-pressed=true]{background:#fff;color:#114eac;box-shadow:0 2px 6px #132e5817}
.motion-control{right:calc(1.5% + 3vw);width:36px}
.motion-control:is(:hover,:focus-visible){background:#e1edfb;color:#184ab4}
.night :is(.sky,.motion-control){background:#d1eaff10;border-color:#ceeaff33;color:#cadcf2}
.night .motion-control:is(:hover,:focus-visible),.night .sky button:hover{background:#d1eaff28}
.night .sky button[aria-pressed=true]{background:#def0ff;color:#103453}
@media(max-width:900px){.sky button{width:32px;padding:0}.sky button span{display:none}}
@media(max-width:440px){.sky{gap:0}.sky button{width:28px}}
.night .atom .orb{background:radial-gradient(circle at 30% 15%,#f1fdffcd,#338cf68c 22%,#052256cc 68%,#7ac4ff);box-shadow:0 0 36px #3391ff66,inset 0 -1px 6px #bae4ff;color:white;border-color:#b5dfffcc}

.night .atom{--ring:#abe2ff9c}
.atom{position:absolute;top:0;left:0;width:var(--size);aspect-ratio:1;border-radius:50%;will-change:transform;transform:translate(-200%,-200%)}
.atom[hidden]{display:none}
.atom:is(:hover,:focus-visible){z-index:3}
.flow-description{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap}
.intervention{position:absolute;left:50%;top:23%;transform:translate(-50%,-50%);z-index:2;display:flex;align-items:center;white-space:nowrap;border-radius:32px;color:#164e90;background:#ffffffdb;box-shadow:0 4px 24px #254a9214,inset 0 0 0 1px #aecff3ae;backdrop-filter:blur(14px)}
.intercept,.see-plan{display:inline-flex;align-items:center;justify-content:center;gap:7px;font:inherit;line-height:1.4;color:inherit;font-size:14px;font-weight:550;border:0;background:none;border-radius:inherit;padding:0 18px;min-height:42px;cursor:pointer}
.intercept svg{width:19px;height:19px}
.intercept:focus-visible,.see-plan:focus-visible{outline:2px solid #3081ed;outline-offset:3px}
.intercept:hover,.see-plan:hover{background:#2675e510}
.intervention.shown{color:#006864;background:#f7fffee8;box-shadow:0 4px 20px #0f5b8714,inset 0 0 0 1px #94cec580}
.see-plan{padding-left:0;gap:4px;border-radius:0 30px 30px 0}
.see-plan::before{content:'';height:16px;width:1px;background:currentColor;opacity:.22;margin-right:10px}
.steps{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:480;margin-right:14px;color:#395472}

.night .intervention{background:#0a2647db;color:#e1f3ff;box-shadow:0 0 26px #277ff032,inset 0 0 0 1px #70bdff69}
.night .intervention.shown{background:#072c3df0;color:#94ffec;box-shadow:0 0 26px #00ffe420,inset 0 0 0 1px #53ffe955}
.night .steps{color:#d7f1fb}
.night :is(.intercept,.see-plan):hover{background:#ffffff12}
@media(prefers-reduced-motion:no-preference){
  .intervention{transition:background .25s,box-shadow .25s}
  .intercept svg{transition:transform .3s}
  .intercept:hover svg{transform:scale(1.12)}
  .shown .intercept:hover svg{transform:rotate(-35deg)}
  .see-plan{animation:emerge .38s ease both}
}
@keyframes emerge{from{opacity:0;translate:-6px 0}}
@media(max-width:760px){
  .steps{display:none}
  .intercept,.see-plan{font-size:13px;min-height:38px}
  .intervention{top:21%}
}
.atom{--tint:#2551a3;--ring:#437eef42;display:grid;isolation:isolate}
.atom:is(.Cd,.Se,.Ni){--tint:#117580;--ring:#1dc4c445}
.orb{display:grid;place-items:center;border-radius:50%;border:1px solid #a3c3fb70;font:560 22px/1 'Segoe UI',sans-serif;letter-spacing:-.02em;color:var(--tint);background:radial-gradient(circle at 29% 18%,#fff 1%,#fff9 13%,#d7f1ff7d 45%,#b9c8ff92 73%,#f9ffff 93%);box-shadow:0 15px 26px -10px #4667c352,inset 3px 3px 6px #fff,inset -3px -5px 8px #fff,inset 1px -4px 11px #638bee96;backdrop-filter:blur(6px)}
.atom:is(.Cd,.Se,.Ni) .orb{background:radial-gradient(circle at 32% 25%,white,#e5ffffc4 35%,#96eee984 80%,#fff);font-size:19px}
.atom .orb{position:relative;font-size:calc(var(--size)*.345)}
.atom:is(.Mn,.As){--tint:#414fa1}
.atom:is(.Mn,.As) .orb{background:radial-gradient(circle at 30% 10%,white,#e3eaffaa 43%,#b6bae9ab 70%,#e2f0ff)}
.night .atom:is(.Mn,.As) .orb{background:radial-gradient(circle at 30% 15%,#eeefffcc,#6978dbbc 24%,#1c2859dd 66%,#9ab3ff)}
.night .atom:is(.Cd,.Se,.Ni) .orb{background:radial-gradient(circle at 30% 15%,#f1fdffcd,#36bfe88c 22%,#003751cc 68%,#64e3ff)}
.atom .orb::after{content:'';position:absolute;inset:-6px;border-radius:inherit;border:1px solid var(--ring);opacity:0}
.hint{display:flex;align-items:center;gap:8px;position:absolute;left:calc(50% + var(--shift,0px));bottom:calc(100% + 29px);padding:9px 14px;background:#fffffff5;color:var(--tint);border:1px solid #fff;box-shadow:0 5px 25px #2d55a81c,0 0 0 1px #4b6ea70d;line-height:1.4;font-size:14px;font-weight:550;border-radius:22px;white-space:nowrap;pointer-events:none;opacity:0;transform:translate(-50%,7px) scale(.96)}
.hint::before{content:'';position:absolute;inset:100% 0 -32px}
.atom:not(.dismissed):is(:hover,:focus-visible) .hint{opacity:1;pointer-events:auto;transform:translate(-50%,0) scale(1)}
.atom:is(:hover,:focus-visible) .orb::after{opacity:1}
.sky button:focus-visible,.atom:focus-visible,.motion-control:focus-visible{outline:2px solid #1a60ca;outline-offset:6px}
@media(prefers-reduced-motion:no-preference){
  .orb{transition:scale .32s cubic-bezier(.16,.82,.32,1.32)}
  .atom:is(:hover,:focus-visible) .orb{scale:1.105}
  .atom:active .orb,.motion-control:active{scale:.96;transition-duration:.09s}
  .orb::after,.hint,.sky,.sky button,.motion-control{transition:opacity .2s,transform .28s cubic-bezier(.2,.75,.15,1),background .2s,scale .2s}
}
@media(prefers-reduced-motion:reduce){.motion-control{display:none}}

@media(max-width:720px){
  .tide{height:41%;left:-4%;right:-4%}
  .intervention{top:14%}
  .atom{width:42px}
  .atom .orb,.atom:is(.Cd,.Se,.Ni) .orb{font-size:15px}.hint{font-size:12px;padding:7px 10px}

  .sky{left:calc(4% + 11px);bottom:12px}.motion-control{right:calc(4% + 12px);bottom:14px}
}
</style>
