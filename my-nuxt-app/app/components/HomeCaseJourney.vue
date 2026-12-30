<script setup lang="ts">
import records from '~/data/g01Archive.json'
import { stations } from '~/utils/clinicalArchive'
import { clinic, home } from '~/utils/hypertensionFollowup'
import { individualMeasures } from '~/utils/hypertensionPlan'

// Use the same archived estimates and synthetic visit as the individual file.
const person = records.find(row => row.id === 'P-017')!
const station = stations[person.job as keyof typeof stations]
const tests = [
  { symbol:'Pb', name:'全血铅' }, { symbol:'Cd', name:'全血镉' }, { symbol:'Hg', name:'全血总汞' },
]
const pressures = [
  { label:'模型估计', values:person.values.slice(0, 2).map(item => item[0]!.toFixed(2)) },
  { label:'诊室实测', values:clinic[person.id]![0] },
  { label:'家庭均值', values:home[0]! },
]
const steps = [
  {
    title:'核对暴露记录', sheet:'全血金属检测',
    description:'对照岗位和工序，核对检测项目、样本与单位，再查阅铅镉复合暴露的研究依据。',
    action:'查看铅镉暴露图谱', to:'/causal?metals=Pb,Cd',
  },
  {
    title:'对照估计与实测', sheet:'基线血压对照',
    description:'将模型估计与诊室、家庭血压分列呈现。随访安排以规范测量和医师评估为依据。',
    action:'查阅个人专项档案', to:'/assessment?id=' + person.id,
  },
  {
    title:'制定干预方案', sheet:'个人干预安排',
    description:'结合早班漏服记录和岗位接触情况，逐项明确干预理由、执行时间和复查要求。',
    action:'查看完整干预方案', to:'/plan/hypertension?week=0',
  },
]
const active = ref(0)
const current = computed(() => steps[active.value]!)
const uid = 'journey-' + useId().replace(/[^a-z0-9-]/gi, '')
function navigate(e: KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  const n = steps.length
  const keys: Record<string, number> = { ArrowDown:(active.value + 1) % n, ArrowUp:(active.value + n - 1) % n, Home:0, End:n - 1 }
  const next = keys[e.key]
  if (next === undefined) return
  e.preventDefault()
  active.value = next
  const tabs = (e.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role=tab]')
  tabs[next]?.focus({ preventScroll:true })
}
function tilt(e: PointerEvent) {
  if (e.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const surface = e.currentTarget as HTMLElement
  const rect = surface.getBoundingClientRect()
  surface.style.setProperty('--dx', String((e.clientX - rect.left) / rect.width - .5))
  surface.style.setProperty('--dy', String((e.clientY - rect.top) / rect.height - .5))
}
function reset(e: PointerEvent) {
  const surface = e.currentTarget as HTMLElement
  surface.style.removeProperty('--dx')
  surface.style.removeProperty('--dy')
}
</script>

<template>
  <div class="case-journey">
    <h2>从检测记录，<br>到个人干预方案。</h2>
    <div class="stages" role="tablist" aria-label="个人干预方案流程" aria-orientation="vertical" @keydown="navigate">
      <button v-for="(step,i) in steps" :key="step.title" type="button" role="tab" :id="uid+'-tab-'+i"
        :aria-selected="active===i" :aria-controls="uid" :tabindex="active===i?0:-1" @click="active=i">
        <span class="line"><span>{{step.title}}</span>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 12h14"/><path class="plus" d="M12 5v14"/></svg>
        </span>
        <span class="detail" :aria-hidden="active!==i"><span>{{step.description}}</span></span>
      </button>
    </div>
    <div class="specimen" role="tabpanel" :id="uid" :aria-labelledby="uid+'-tab-'+active"
      @pointermove="tilt" @pointerleave="reset" @pointercancel="reset">
      <svg aria-hidden="true" class="vial" viewBox="0 0 98 420" fill="none">
        <defs>
          <linearGradient :id="uid+'-glass'">
            <stop stop-color="#6f9cca"/><stop offset=".06" stop-color="#e7f9ff"/><stop offset=".16" stop-color="#88b4f0"/>
            <stop offset=".27" stop-color="white"/><stop offset=".49" stop-color="#e9f7ff"/><stop offset=".79" stop-color="#bddef9"/>
            <stop offset=".91" stop-color="white"/><stop offset="1" stop-color="#639ac7"/>
          </linearGradient>
          <linearGradient :id="uid+'-cap'">
            <stop stop-color="#174cba"/><stop offset=".14" stop-color="#327bf4"/><stop offset=".31" stop-color="#7bbcff"/>
            <stop offset=".57" stop-color="#3b83fa"/><stop offset=".87" stop-color="#164dbe"/><stop offset="1" stop-color="#346ace"/>
          </linearGradient>
          <linearGradient :id="uid+'-sample'">
            <stop stop-color="#7c1237"/><stop offset=".23" stop-color="#cd3554"/>
            <stop offset=".43" stop-color="#e85568"/><stop offset=".84" stop-color="#981532"/>
            <stop offset="1" stop-color="#601638"/>
          </linearGradient>
          <linearGradient :id="uid+'-label'">
            <stop stop-color="#b1c7e0"/><stop offset=".17" stop-color="#eef8fe"/><stop offset=".42" stop-color="white"/>
            <stop offset=".85" stop-color="#deebf6"/><stop offset="1" stop-color="#9ab5d5"/>
          </linearGradient>
        </defs>
        <path d="M12 62H86V376a37 37 0 0 1-74 0Z" :fill="'url(#'+uid+'-glass)'" stroke="#f1fbff" stroke-width="2"/>
        <path d="M18 119Q49 125 80 119V376a31 31 0 0 1-62 0Z" :fill="'url(#'+uid+'-sample)'" opacity=".95"/>
        <ellipse cx="49" cy="119" rx="31" ry="2.7" fill="#ff8998"/>
        <path d="M24 84v287q0 21 16 26M75 86v289" stroke="white" opacity=".62" stroke-width="4" stroke-linecap="round"/>
        <path d="M12 164Q49 167 86 164V337Q49 340 12 337Z" :fill="'url(#'+uid+'-label)'"/>
        <path d="M31 188h36v94H31Z" fill="#1d3c6c" opacity=".85" style="mask:repeating-linear-gradient(transparent 0 2px,#000 2px 4px,transparent 4px 6px,#000 6px 7px,transparent 7px 9px,#000 9px 13px,transparent 13px 14px,#000 14px 15px)"/>
        <text x="49" y="309" text-anchor="middle" fill="#29486a" font-family="Segoe UI,sans-serif" font-size="13" font-weight="600">{{person.id}}</text>
        <rect x="11" y="56" width="76" height="22" rx="5" fill="#1c4f99" opacity=".26"/>
        <rect x="5" y="6" width="88" height="67" rx="9" :fill="'url(#'+uid+'-cap)'"/>
        <path d="M9 15H89M9 64H89" stroke="#a6e1ff" stroke-width="2" opacity=".6"/>
        <path d="M11 39H89" stroke="#133b8d" stroke-width="44" stroke-dasharray="2 4" opacity=".29"/>
        <path d="M13 39H88" stroke="white" stroke-width="44" stroke-dasharray="1 5" opacity=".32"/>
      </svg>
      <article class="sheet">
        <div class="paper-head">
          <span>合成档案</span><b>{{person.id}}</b>
        </div>
        <div :key="active" class="report">
          <h3>{{current.sheet}}</h3>
          <template v-if="active===0">
            <p>{{station}}工序</p>
            <dl>
              <div v-for="(test,i) in tests" :key="test.symbol">
                <dt><span class="symbol">{{test.symbol}}</span>{{test.name}}</dt>
                <dd>{{person.metals[i]?.toFixed(i===0?0:2)}} <small>μg/L</small></dd>
              </div>
            </dl>
          </template>
          <template v-else-if="active===1">
            <p>收缩压 / 舒张压 · mmHg</p>
            <dl>
              <div v-for="row in pressures" :key="row.label">
                <dt>{{row.label}}</dt>
                <dd>{{row.values[0]}} <small>/</small> {{row.values[1]}}</dd>
              </div>
            </dl>
          </template>
          <template v-else>
            <p>高血压专项 · {{individualMeasures.length}} 项措施</p>
            <dl class="plan">
              <div v-for="item in individualMeasures" :key="item.name">
                <dt>{{item.name}}</dt><dd>{{item.timing}}</dd>
              </div>
            </dl>
          </template>
        </div>
        <NuxtLink :to="current.to">{{current.action}}
          <svg width="18" height="18" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>
        </NuxtLink>
      </article>
    </div>
  </div>
</template>

<style scoped>
.case-journey{display:grid;grid-template-columns:1.3fr 1fr;grid-template-rows:auto auto;column-gap:8%;align-items:center;text-align:left;color:#141d2f}
h2{grid-column:2;align-self:end;margin:0 0 38px;letter-spacing:-.045em;font-size:clamp(32px,3.15vw,50px);line-height:1.27;font-weight:680}
.stages{grid-column:2;align-self:start;max-width:430px}
button{color:inherit;cursor:pointer;display:block;width:100%;background:none;font:inherit;text-align:left;border:0;border-top:1px solid #dce5ef;padding:22px 0;scroll-margin-block:110px}
button:last-child{border-bottom:1px solid #dce5ef}
.line{display:flex;align-items:center;justify-content:space-between;font-size:clamp(18px,1.44vw,22px);line-height:1.45;font-weight:600;letter-spacing:-.02em}
.line svg{color:#8091a9;margin-right:3px}
button:is(:hover,[aria-selected=true]) .line,button:is(:hover,[aria-selected=true]) svg{color:#165fea}
button[aria-selected=true] .plus{opacity:0}
.detail{display:grid;grid-template-rows:0fr;opacity:0;color:#58687f;font-size:clamp(15px,1.1vw,17px);line-height:1.8;padding-right:20px;font-weight:435}
.detail span{overflow:hidden;min-height:0}
button[aria-selected=true] .detail{opacity:1;grid-template-rows:1fr;margin-top:10px}
.specimen{grid-area:1/1/3/2;position:relative;isolation:isolate;display:grid;place-items:center;overflow:hidden;min-height:clamp(530px,43vw,628px);border-radius:36px;
  background:radial-gradient(ellipse at 81% 14%,#fff9,transparent 54%),linear-gradient(138deg,#ecf6ff 2%,#c6e1ff 55%,#e1f7ff)}
.specimen::before{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(121deg,transparent 15%,#fff7 34%,#ffffff12 36%,transparent 55%,#fff4 86%,transparent 87%);filter:blur(12px)}
.vial{position:absolute;left:11%;width:14.5%;height:auto;max-height:74%;transform:rotate(11deg);filter:drop-shadow(7px 11px 7px #154b902c) drop-shadow(17px 22px 18px #1e509e2d)}
.sheet{position:relative;margin-left:22%;width:61%;max-width:395px;box-sizing:border-box;background:linear-gradient(122deg,#fffe,#fff);border:1px solid white;border-radius:19px;padding:clamp(24px,2.5vw,40px);box-shadow:0 3px 7px #1c467409,0 35px 52px -24px #16467a45;font-size:clamp(14px,1.04vw,16px);line-height:1.45;letter-spacing:-.005em}
.paper-head,dl div,dt,.sheet a{display:flex;align-items:center}
.paper-head,dl div{justify-content:space-between;gap:10px}
.paper-head{color:#55708a;font-size:14px;font-weight:500;border-bottom:1px solid #dce7f0;padding-bottom:19px}
.paper-head b{font:600 15px/1.4 'Segoe UI',sans-serif;letter-spacing:.04em;color:#215ebd}
h3{margin:24px 0 5px;font-size:clamp(22px,1.75vw,28px);font-weight:650;letter-spacing:-.036em}
p{color:#55708a;font-size:14px;margin:0}
dl{display:grid;grid-template-rows:repeat(3,1fr);height:clamp(171px,13.5vw,204px);margin:16px 0 22px}
dl div{border-bottom:1px solid #e7eef6}
dt{color:#32465f;gap:12px}
.symbol{width:1.65em;color:#1f66d6;font:600 17px/1.35 'Segoe UI',sans-serif}
dl div:nth-child(2) .symbol{color:#007b83}
dd{margin:0;font:600 clamp(17px,1.42vw,23px)/1.42 'Segoe UI',sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
dd small{font-size:14px;font-weight:450;color:#55708a}
.plan{grid-template-rows:repeat(5,1fr)}
.plan dd{color:#255caa;font-family:inherit;font-weight:500;font-size:.94em}
.sheet a{gap:8px;width:max-content;color:#155dcb;font-size:15px;line-height:1.6;font-weight:570;text-decoration:none;padding-block:4px}
.sheet a:is(:hover,:focus-visible){color:#06449b}
:is(button,a):focus-visible{outline:2px solid #165fea;outline-offset:4px;border-radius:6px}
@media(prefers-reduced-motion:no-preference){
  .vial,.sheet{transition:transform .58s cubic-bezier(.2,.78,.18,1)}
  .vial{transform:translate(calc(var(--dx,0) * 17px),calc(var(--dy,0) * 17px)) rotate(calc(11deg + var(--dx,0) * 6deg))}
  .sheet{transform:perspective(1200px) rotateY(calc(var(--dx,0) * -5deg)) rotateX(calc(var(--dy,0) * 5deg))}
  .detail{transition:grid-template-rows .34s cubic-bezier(.22,.75,.19,1),opacity .25s,margin .34s}
  .line,.plus,.line svg,.sheet a svg{transition:color .2s,transform .28s,opacity .22s}
  button[aria-selected=true] svg{transform:rotate(180deg)}
  .report{animation:page-in .38s cubic-bezier(.2,.78,.18,1)}
  .sheet a:is(:hover,:focus-visible) svg{transform:translateX(4px)}
  @keyframes page-in{from{opacity:.18;transform:translateY(10px)}}
}
@media (max-width:1100px){
  .case-journey{column-gap:5%;grid-template-columns:1.37fr 1fr}
  .sheet{padding:23px;width:66%;margin-left:24%}.vial{left:8%}
  .detail{padding-right:6px}.specimen{border-radius:28px}
}
@media (max-width:900px){
  .case-journey{grid-template-columns:1.13fr 1fr}
  .vial{display:none}.sheet{margin-left:0;width:90%;max-width:350px}.specimen{min-height:495px}
  h2{margin-bottom:25px}button{padding-block:16px}.detail{font-size:14px}
}
@media (max-width:720px){
  .case-journey{display:flex;flex-direction:column;align-items:stretch}
  h2{align-self:start;font-size:clamp(25px,5.8vw,32px);text-wrap:balance;margin-bottom:16px}h2 br{display:none}
  .stages{max-width:none;margin-bottom:22px}.detail{font-size:14px}.line{font-size:17px}
  .specimen{min-height:402px;scroll-margin-top:75px;border-radius:24px}
  .sheet{padding:18px 21px;max-width:326px;border-radius:14px}.paper-head{padding-bottom:12px}
  h3{font-size:21px;margin-top:15px}dl{height:154px;margin:10px 0 13px}
  .sheet a,.paper-head,p{font-size:13px}.symbol{font-size:15px}
}
@media(min-width:490px) and (max-width:720px){
  .vial{display:block;left:9%}.sheet{margin-left:22%;width:65%}
}
@media(max-width:365px){.sheet{padding:16px}.sheet dd{font-size:15px}.plan dd{font-size:13px}}
</style>
