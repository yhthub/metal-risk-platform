<script setup lang="ts">
import {Close,ArrowRight} from '@element-plus/icons-vue'
import {pressure,outcomeText,type ArchivePerson} from '~/utils/clinicalArchive'
import {pairedSummary} from '~/utils/hypertensionFollowup'

const props=defineProps<{rows:ArchivePerson[]}>()
const paired=pairedSummary()
const panel=ref<HTMLDialogElement>()
const scope=ref<'pair'|'end'>('pair')
const grades=['controlled','uncontrolled','missing'] as const
type Category=typeof grades[number]
const category=ref<Category>()
const items=computed(()=>scope.value==='pair'?props.rows.filter(r=>r.status==='known'&&r.start&&r.end):props.rows)
const displayed=computed(()=>category.value?items.value.filter(row=>row.grade===category.value):items.value)
const count=(key:Category)=>items.value.filter(a=>a.grade===key).length
const format=(n:number)=>(n>0?'+':'')+n.toFixed(1).replace('-','−')
const title='review-'+useId()
const setScope=(mode:'pair'|'end',filter?:Category)=>{
  scope.value=mode
  category.value=mode==='end'?filter:undefined
}
const show=(mode:'pair'|'end',filter?:Category)=>{
  setScope(mode,filter)
  panel.value?.showModal()
  resetScroll()
}
function switchScope(e:KeyboardEvent){
  const mode=e.key==='ArrowLeft'?'pair':'end'
  setScope(mode)
  const group=e.currentTarget as HTMLElement
  group.querySelectorAll('button')[mode==='pair'?0:1]?.focus()
}
const close=()=>panel.value?.close()
const scroll=ref<HTMLElement>()
watch([scope,category],resetScroll,{flush:'post'})
function resetScroll(){scroll.value?.scrollTo(0,0)}
onDeactivated(close)
defineExpose({show})
</script>
<template>
  <dialog ref="panel" :aria-labelledby="title" @click.self="close">
    <section class="sheet">
      <header>
        <div>
          <small>G01 · 高血压专项 · 合成档案</small>
          <h2 :id="title">第 12 周复评明细</h2>
        </div>
        <button type="button" class="close" aria-label="关闭明细" autofocus @click="close"><el-icon><Close/></el-icon></button>
      </header>
      <div class="switch" role="group" aria-label="统计范围" :class="{end:scope==='end'}" @keydown.left.prevent="switchScope" @keydown.right.prevent="switchScope">
        <button type="button" :aria-pressed="scope==='pair'" @click="setScope('pair')">配对随访　{{paired.n}} 人</button>
        <button type="button" :aria-pressed="scope==='end'" @click="setScope('end')">期末确诊　{{rows.length}} 人</button>
      </div>
      <div ref="scroll" class="scroll">
        <div class="summary" aria-live="polite" :key="scope">
          <template v-if="scope==='pair'">
            <h3>配对达标人数由 {{paired.start}} 人增至 {{paired.end}} 人</h3>
            <p>仅计入基线和第 12 周均有记录的既往确诊者。诊室收缩压平均变化 {{format(paired.sbp)}} mmHg，舒张压平均变化 {{format(paired.dbp)}} mmHg。</p>
          </template>
          <template v-else>
            <h3>达标 {{count('controlled')}} 人，未达标 {{count('uncontrolled')}} 人，缺测 {{count('missing')}} 人</h3>
            <p>含既往确诊者和本期新确诊者。缺测单独列示，不用此前的测量值替代。新确诊者的首次数值取自筛查记录。</p>
          </template>
        </div>
        <div class="head"><h3>诊室血压</h3><span>mmHg</span></div>
        <div v-if="scope==='end'" class="filters" role="group" aria-label="按目标评价筛选">
          <button type="button" :aria-pressed="!category" @click="category=undefined">全部 {{items.length}}</button>
          <button v-for="key in grades" :key="key" type="button" :aria-pressed="category===key"
            @click="category=key">{{outcomeText[key]}} {{count(key)}}</button>
          <span class="v-hidden" role="status">{{category?outcomeText[category]:'全部'}}，共 {{displayed.length}} 人</span>
        </div>
        <div class="cols heading"><span>编号</span><span>{{scope==='pair'?'基线':'首次'}}</span><span>第 12 周</span><span>目标评价</span></div>
        <NuxtLink v-for="r in displayed" :key="scope+'-'+r.id" class="cols subject" :to="'/assessment?id='+r.id" @click="close">
          <b>{{r.id}}<small v-if="r.status==='recent'">本期确诊</small></b>
          <span>{{pressure(r.start)}}</span>
          <span>{{pressure(r.end)}}</span>
          <span class="grade" :class="r.grade">{{outcomeText[r.grade]}}</span>
          <el-icon><ArrowRight/></el-icon>
        </NuxtLink>
        <p class="note">点选编号可查阅个人档案。达标状态沿用本专项的复评口径，模拟变化不能证明真实干预效果。</p>
      </div>
      <footer>
        <NuxtLink to="/assessment?scope=group" @click="close">浏览全部档案</NuxtLink>
        <NuxtLink class="ui-btn primary" to="/plan/hypertension?scope=group" @click="close">群体干预方案 <el-icon><ArrowRight/></el-icon></NuxtLink>
      </footer>
    </section>
  </dialog>
</template>
<style scoped>
dialog{max-width:100vw;width:535px;height:100%;height:100dvh;max-height:none;margin:0 0 0 auto;border:0;padding:0;color:var(--ink);overflow:hidden;box-shadow:-12px 0 70px -20px #00214d25}
dialog::backdrop{background:#0d234637;backdrop-filter:blur(5px)}
.sheet{--gutter:30px;display:flex;flex-direction:column;height:100%;background:white}
header,.head,footer,.switch,.close{display:flex;align-items:center;justify-content:space-between}
header{padding:28px var(--gutter) 19px}
header small,.head span,.note{font-size:13px;color:#687790}
header h2{margin:6px 0 0;font-size:24px;letter-spacing:-.04em;color:var(--ink)}
.close{width:36px;height:36px;background:#eff2f7;justify-content:center;font-size:19px;border-radius:50%;color:#57627a}
.close:hover{background:#e9eef5;color:#0d3579}
.switch{margin:0 var(--gutter) 15px;padding:4px;background:#f0f3f8;border-radius:13px;color:#5a6377}
.switch button{width:50%;font-size:14px;font-weight:580;border-radius:10px;padding:8px 0}
.switch{position:relative;isolation:isolate}
.switch::before{content:'';position:absolute;inset:4px auto 4px 4px;width:calc(50% - 4px);z-index:-1;background:white;border-radius:10px;box-shadow:0 1px 5px #1d37711c}
.switch.end::before{transform:translateX(100%)}
.switch button[aria-pressed=true]{color:var(--blue)}
.filters{display:flex;gap:6px;margin:0 0 15px;flex-wrap:wrap}
.filters button{border-radius:20px;padding:4px 12px;font-size:13px;line-height:1.65;color:#686877;background:#f6f6f9}
.filters button:hover{background:#ebebf5;color:#383850}
.filters button[aria-pressed=true]{background:#36354a;color:white}
.subject:focus-visible{outline-offset:-3px;scroll-margin-block:45px 7px}
.scroll{overflow:auto;overscroll-behavior:contain;min-height:0;flex:1;padding:0 var(--gutter) 22px}
.summary{background:linear-gradient(115deg,#eaf2ff,#f4f9ff);padding:18px;border-radius:16px}
h3{font-size:16px;font-weight:660}
.summary p{font-size:14px;color:#415570;line-height:1.75;margin-top:5px}
.head{justify-content:flex-start;gap:9px;margin:23px 0 11px}
.cols{display:grid;grid-template-columns:1.1fr 1fr 1fr 1fr 16px;align-items:center;gap:4px;font-size:14px;padding:12px 9px;color:var(--ink);font-variant-numeric:tabular-nums}
.heading{font-size:13px;font-weight:540;background:#f4f6fa;border-radius:8px;color:#535e72;position:sticky;top:0;z-index:1}
.subject{border-bottom:1px solid #edf0f6;min-height:53px}
.subject b{font-weight:600;color:#1b52b7}
.subject:hover{background:#f6faff}
.subject small{display:block;font-size:11px;font-weight:400;color:#626e89}
.subject .el-icon{color:#71839e}
.grade{padding:2px 8px;width:max-content;border-radius:7px;font-size:12px;background:#edf0f5;color:#52617a}
.controlled{color:#007466;background:#e5f7f3}
.uncontrolled{color:#9c530c;background:#fff2df}
.note{margin-top:18px;line-height:1.7}
footer{padding:15px var(--gutter) max(15px,env(safe-area-inset-bottom));font-size:14px;border-top:1px solid var(--line);gap:8px}
@media(max-width:510px){
  .sheet{--gutter:16px}
  header{padding-top:18px}header h2{font-size:21px}
  .cols{font-size:13px;padding-inline:4px;gap:2px}
  .heading{font-size:12px}
  .grade{font-size:12px;padding-inline:5px}
  .summary{padding:14px}.summary p{font-size:13px}
  .filters button{padding:5px 8px;font-size:12px}
}
@media(prefers-reduced-motion:no-preference){
  .switch::before{transition:transform .29s cubic-bezier(.2,.8,.2,1)}
  .summary{animation:reveal .24s ease-out}
  .close,.subject .el-icon{transition:transform .2s,background-color .2s}
  .subject:is(:hover,:focus-visible) .el-icon{transform:translateX(3px);color:var(--blue)}
  .close:active,.filters button:active{transform:scale(.95)}
  @keyframes reveal{from{opacity:.6;transform:translateY(4px)}}
  dialog[open]{animation:slide .31s cubic-bezier(.2,.78,.1,1)}
  dialog[open]::backdrop{animation:fade .21s ease}
  @keyframes slide{from{transform:translateX(27%);opacity:.15}}
  @keyframes fade{from{opacity:0}}
  @supports (transition-behavior:allow-discrete) and (overlay:auto){
    dialog:not([open]){opacity:0;transform:translateX(18%);transition:opacity .18s,transform .18s ease-in,display .18s allow-discrete,overlay .18s allow-discrete;pointer-events:none}
    dialog:not([open])::backdrop{opacity:0;transition:opacity .18s,display .18s allow-discrete,overlay .18s allow-discrete;pointer-events:none}
  }
}
@media print{dialog{display:none}}
</style>
