<script setup lang="ts">
import records from '~/data/g01Archive.json'
import { buildRegistry, outcomeText, stations, statusText, type ArchivePerson } from '~/utils/clinicalArchive'
import { clinic } from '~/utils/hypertensionFollowup'

const registry=buildRegistry(records,clinic)
const rings=Object.entries(stations).map(([key,title],i)=>{
  const members=registry.filter(p=>p.job===key)
  const radius=45-11*i
  return {key,title,radius,color:['#75b9ff','#5ce6df','#ffd4a6'][i],members,
    dots:members.map((row,j)=>{
      const angle=2*Math.PI*(j+(i===1 ? .5:0))/members.length
      return {row,x:50+radius*Math.sin(angle),y:50-radius*Math.cos(angle)}
    })}
})
const chosen=ref('')
const groups=computed(()=>rings.filter(r=>!chosen.value||r.key===chosen.value))
const options=computed(()=>groups.value.flatMap(r=>r.members))
const hover=ref<ArchivePerson>()
const focus=ref<ArchivePerson>()
const active=computed(()=>hover.value??focus.value)
const stopped=ref(registry[0]!.id)
const constellation=ref<HTMLElement>()
const entered=ref(false)
let reveal:IntersectionObserver
onMounted(()=>{
  reveal=new IntersectionObserver(([entry])=>{
    if(entry?.isIntersecting){entered.value=true;reveal.disconnect()}
  },{threshold:.25})
  reveal.observe(constellation.value!)
})
onBeforeUnmount(()=>reveal?.disconnect())
function choose(key:string){
  chosen.value=key===chosen.value?'':key
  stopped.value=options.value[0]!.id
  hover.value=undefined
  focus.value=undefined
}
function inspect(person:ArchivePerson){
  focus.value=person
  stopped.value=person.id
}
function step(e:KeyboardEvent){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
  const delta=({ArrowRight:1,ArrowDown:1,ArrowUp:-1,ArrowLeft:-1} as Record<string,number>)[e.key]
  if(!delta)return
  e.preventDefault()
  const list=options.value
  const i=list.findIndex(p=>p.id===stopped.value)
  hover.value=undefined
  const next=list[(i+delta+list.length)%list.length]!
  constellation.value?.querySelector<HTMLElement>('[data-code="'+next.id+'"]')?.focus({preventScroll:true})
}
function description(person:ArchivePerson){
  if(person.grade==='outside'||person.grade==='waiting')return statusText[person.status]
  return '期末'+outcomeText[person.grade]
}
</script>

<template>
  <section class="cohort-sky" aria-label="按工序浏览合成档案">
    <div class="stage">
      <div class="map" :class="{entered}" @pointerenter="entered=false" @focusin="entered=false" ref="constellation" role="group" aria-label="个人档案，使用方向键切换编号，按回车查阅" @keydown="step">
        <div v-for="ring in rings" :key="ring.key" class="orbit" :class="{dim:chosen&&chosen!==ring.key,lit:active?.job===ring.key||chosen===ring.key}"
             :style="{'--color':ring.color,'--r':ring.radius+'%'}" :inert="!!chosen&&chosen!==ring.key">
          <NuxtLink v-for="{row,x,y} in ring.dots" :key="row.id" :data-code="row.id" :tabindex="row.id===stopped?0:-1"
             :style="{left:x+'%',top:y+'%'}" :to="{path:'/assessment',query:{id:row.id}}"
             :aria-label="row.id+'，'+row.station+'，'+description(row)+'，查看个人档案'"
             @focus="inspect(row)" @blur="focus=undefined" @pointerenter="hover=row" @pointerleave="hover=undefined">
            <i/>
          </NuxtLink>
        </div>
        <div class="caption" aria-hidden="true">
          <div v-if="active" :key="active.id" class="picked">
            <small>{{active.station}}</small>
            <strong>{{active.id}}</strong>
            <small>{{description(active)}}</small>
          </div>
          <div v-else :key="chosen">
            <small>{{chosen?groups[0]?.title:'全部工序'}}</small>
            <strong>{{options.length}}</strong>
            <small>份合成档案</small>
          </div>
        </div>
      </div>
      <div class="summary">
        <h2>群体随访，<br>从工序到个人。</h2>
        <p>每个光点对应一份合成档案。选择工序可突出显示相关人员，点击光点可查阅个人记录。</p>
        <div class="choices" role="group" aria-label="按工序筛选">
          <button v-for="(ring,i) in rings" :key="ring.key" :aria-pressed="chosen===ring.key" type="button"
             :style="{'--color':ring.color}" @click="choose(ring.key)">
            <svg viewBox="0 0 30 30" width="27" height="27" aria-hidden="true" fill="none" stroke="currentColor">
              <circle v-for="j in 3" :key="j" cx="15" cy="15" :r="16-j*3.8" :opacity="i===j-1?1:.24" :stroke-width="i===j-1?2:1"/>
            </svg>
            {{ring.title}}<b>{{ring.members.length}} 人</b>
          </button>
        </div>
        <div class="more">
          <NuxtLink to="/assessment?scope=group">查阅群体名册 <span>→</span></NuxtLink>
          <NuxtLink to="/workbench">处理随访任务 <span>→</span></NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cohort-sky{position:relative;isolation:isolate;margin-top:clamp(76px,8vw,130px);color:#f6faff;text-align:left;background:radial-gradient(ellipse 50% 100% at 32% 54%,#103564 0%,#061b38 44%,transparent 84%),#040e21;overflow:hidden}
.stage{width:90%;max-width:1230px;margin:auto;display:grid;grid-template-columns:1.3fr 1fr;align-items:center;gap:8%;padding-block:clamp(72px,6vw,112px)}
.map{position:relative;aspect-ratio:1;width:90%;max-width:550px;margin:auto;isolation:isolate;container-type:inline-size}
.map::before,.map::after,.orbit::before,.orbit::after{content:"";position:absolute;border-radius:50%;pointer-events:none}
.map::before{inset:-8%;border:1px dashed #89bfff22;box-shadow:0 0 100px #2a7aff0e,inset 0 0 90px #1974ea10}
.map::after{inset:-20%;border:1px solid #a0cef90b;box-shadow:0 0 0 65px #2379ba06,0 0 0 145px #2379ba05}
.orbit{position:absolute;inset:0;color:var(--color);pointer-events:none}
.orbit::before{inset:calc(50% - var(--r));border:1px solid currentColor;opacity:.32}
.orbit::after{inset:calc(50% - var(--r) - 3.1%);border:1px dashed currentColor;opacity:.12}
.orbit.lit::before{opacity:.8;box-shadow:0 0 20px #7ccaff29,inset 0 0 23px #7ccaff24}
.orbit.dim{opacity:.18}
.orbit a{position:absolute;display:grid;place-items:center;transform:translate(-50%,-50%);width:clamp(26px,9%,49px);aspect-ratio:1;border-radius:50%;pointer-events:auto;color:var(--color)}
.orbit.dim a{pointer-events:none}
.orbit i{width:29%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fff 8%,currentColor 69%);box-shadow:0 0 8px currentColor,0 0 22px currentColor,0 0 38px currentColor}
.orbit a:is(:hover,:focus-visible) i{transform:scale(1.4)}
.orbit a:is(:hover,:focus-visible){outline:1px solid currentColor;outline-offset:-4px}
.caption,.caption>div{display:flex;align-items:center;justify-content:center;flex-direction:column}
.caption{position:absolute;inset:30%;text-align:center;pointer-events:none}
.caption strong{font:550 clamp(36px,13cqw,74px)/1.2 'Segoe UI',sans-serif;letter-spacing:-.045em;color:#fff}
.caption .picked strong{font-size:clamp(24px,8cqw,44px);margin:.18em 0}
.caption small{font-size:clamp(12px,3cqw,16px);line-height:1.55;color:#c3dafa}
h2{font-weight:680;line-height:1.28;font-size:clamp(32px,3.15vw,50px);color:#f4f8ff;letter-spacing:-.04em;margin:0}
p{font-size:clamp(15px,1.14vw,17px);line-height:1.85;color:#b9cce3;max-width:23em;margin:22px 0 28px}
.choices{max-width:398px}
button{display:flex;align-items:center;gap:14px;color:#deecff;width:100%;padding:14px 8px 14px 0;border-top:1px solid #ffffff24;cursor:pointer;font-size:16px;font-weight:500;background:transparent}
button:last-child{border-bottom:1px solid #ffffff24}
button b{margin-left:auto;font-weight:500;font-variant-numeric:tabular-nums}
button svg,button:is(:hover,[aria-pressed=true]){color:var(--color)}
button[aria-pressed=true]{background:linear-gradient(to right,#acd9ff16,transparent);padding-left:10px}
.more{display:flex;gap:24px;flex-wrap:wrap;margin-top:30px}
.more a{font-weight:520;font-size:16px;color:#a4d5ff}
.more span{display:inline-block}
.more a:hover span{transform:translateX(5px)}
button:focus-visible,.more a:focus-visible{outline:2px solid #accfff;outline-offset:4px}
@media(prefers-reduced-motion:no-preference){
  .orbit,.orbit::before,.orbit i,.more span,button{transition:color .22s,padding .3s,opacity .35s,transform .33s cubic-bezier(.16,.8,.3,1.15),box-shadow .3s}
  .entered .orbit{animation:align-ring 1.15s cubic-bezier(.17,.75,.2,1) backwards}
  .entered .orbit:nth-child(2){animation-delay:.09s;--shift:-13deg}
  .entered .orbit:nth-child(3){animation-delay:.18s}
  @keyframes align-ring{from{transform:rotate(var(--shift,10deg)) scale(.94)}}
  .caption>div{animation:focus-in .24s ease-out}
  @keyframes focus-in{from{opacity:.4;transform:scale(.96)}}
}
@media(max-width:960px){.stage{gap:5%;grid-template-columns:1.1fr 1fr}.map{width:100%}.more{gap:16px}.more a,button{font-size:14px}}
@media(max-width:720px){
 .cohort-sky{margin-top:58px}.stage{display:flex;flex-direction:column-reverse;padding:48px 0;gap:38px}
 .summary{width:94%}.map{max-width:420px;width:94%}h2{font-size:clamp(23px,5.8vw,32px)}h2 br{display:none}
 p{margin:14px 0 18px;max-width:none}.more{margin-top:20px}.choices{max-width:none}button{padding-block:9px}
}
</style>
