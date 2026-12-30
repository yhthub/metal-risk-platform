<script setup lang="ts">
defineProps<{workspace?:boolean}>()
const clinical = String(useRuntimeConfig().public.clinicalPreview) === 'true'
const route = useRoute()
const uid = 'portal-nav-' + useId()
type Section = { text: string; to: string; links: [string, string][] }
const sections: Section[] = [
  { text:'数据接入', to:'/datainput', links:[
    ['单人数据录入','/datainput?mode=individual'],
    ['群体数据导入','/datainput?mode=batch'],
    ['清洗与格式转换','/data-cleaning']
  ] },
  { text:'风险分析', to:'/risk?mode=individual', links:[
    ['单人风险分析','/risk?mode=individual'],
    ['群体风险分析','/risk?mode=batch']
  ] },
  { text:'方案推荐', to:'/plan', links:[
    ['干预方案推荐','/plan'],
    ['个人高血压方案','/plan/hypertension'],
    ['群体高血压方案','/plan/hypertension?scope=group'],
    ['岗位案例总览','/plan?view=coverage']
  ] }
]
if(clinical){
  sections.push(
    { text:'随访管理', to:'/workbench', links:[
      ['随访工作台','/workbench'],
      ['个人专项档案','/assessment?id=P-017'],
      ['群体专项档案','/assessment?scope=group']
    ] },
    { text:'报告中心', to:'/reports', links:[
      ['专业复核','/reports'],
      ['本人随访单','/reports?view=participant&id=P-017'],
      ['单位反馈单','/reports?view=workplace']
    ] }
  )
}
sections.push({ text:'知识服务', to:'/agent', links:[
  ['医学知识问答','/agent'],[clinical?'职业暴露图谱':'因果知识推理','/causal']
] })

const menu=ref<HTMLElement>()
const active=ref(-1)
const current=computed(()=>sections.findIndex(s=>s.links.some(([,to])=>{
  const base=to.split('?')[0]!
  return base===route.path || route.path.startsWith(base+'/')
})))
const compactTrigger=ref<HTMLButtonElement>()
const directory=computed(()=>active.value===sections.length)
let closing:ReturnType<typeof setTimeout>|undefined
function show(i:number){
  clearTimeout(closing)
  active.value=i
}
function close(){show(-1)}
function leave(){
  if(directory.value)return
  // Allow a diagonal pointer path from a short heading to the wider list.
  const focus=document.activeElement
  if(focus?.matches(':focus-visible')&&menu.value?.contains(focus))return
  closing=setTimeout(close,130)
}
function blur(event:FocusEvent){
  if(!menu.value?.contains(event.relatedTarget as Node | null))close()
}
function outside(event:PointerEvent){
  if(active.value>=0&&!menu.value?.contains(event.target as Node))close()
}
function escape(event:KeyboardEvent){
  if(event.key!=='Escape'||active.value<0)return
  if(directory.value) compactTrigger.value?.focus({preventScroll:true})
  else if(menu.value?.contains(document.activeElement))
    menu.value.querySelector<HTMLAnchorElement>('.expanded > a')?.focus({preventScroll:true})
  close()
}
async function navigate(event:KeyboardEvent,i:number){
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return
  const key=event.key
  if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(key))return
  event.preventDefault()
  const item=event.currentTarget as HTMLElement
  if(key==='ArrowLeft'||key==='ArrowRight'){
    const n=sections.length
    const index=(i+(key==='ArrowRight'?1:-1)+n)%n
    menu.value?.querySelectorAll<HTMLAnchorElement>('.nav-item > a')[index]?.focus()
    return
  }
  show(i)
  await nextTick()
  const links=Array.from(item.querySelectorAll('a'))
  const n=links.length
  const index=links.indexOf(event.target as HTMLAnchorElement)
  const next=key==='Home'?1:key==='End'?n-1:(index+(key==='ArrowDown'?1:-1)+n)%n
  links[next]?.focus()
}

// Nuxt keeps visited pages alive. Only the visible menu owns the document listeners.
function listen(){
  document.addEventListener('keydown',escape)
  document.addEventListener('pointerdown',outside)
}
function unlisten(){
  close()
  document.removeEventListener('keydown',escape)
  document.removeEventListener('pointerdown',outside)
}
onActivated(listen)
onDeactivated(unlisten)
onBeforeUnmount(unlisten)
watch(()=>route.fullPath,close)
</script>

<template>
  <nav ref="menu" class="portal-menu" :class="{workspace}" aria-label="主要功能" :style="{'--count':sections.length}"
       @pointerleave="leave" @focusout="blur">
    <template v-if="workspace">
      <button ref="compactTrigger" type="button" class="section-switch" :aria-expanded="directory" :aria-controls="uid+'-directory'"
        @click="show(directory?-1:sections.length)">
        <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <rect v-for="n in 4" :key="n" :x="n%2?1.5:10.5" :y="n<3?1.5:10.5" width="6" height="6" rx="1.5"/>
        </svg>
        {{ sections[current]?.text || '主要功能' }}
        <svg class="menu-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 4 4 4 4-4"/></svg>
      </button>
      <div v-if="directory" :id="uid+'-directory'" class="switch-panel">
        <section v-for="(section,i) in sections" :key="section.to">
          <NuxtLink :class="{selected:current===i}" :to="section.to" @click="close">{{section.text}}</NuxtLink>
          <NuxtLink v-for="[label,to] in section.links" :key="to" :to="to" @click="close">{{label}}</NuxtLink>
        </section>
      </div>
    </template>
    <div v-for="(section,i) in sections" :key="section.to" class="nav-item"
         :class="{expanded:active===i, current:active<0&&current===i}"
         @pointerenter="e=>{if(e.pointerType!=='touch')show(i)}"
         @focusin="show(i)" @keydown="navigate($event,i)">
      <NuxtLink class="heading-link" :to="section.to" :aria-expanded="active===i"
                :aria-controls="uid+'-'+i" @click="close">{{section.text}}
        <svg v-if="workspace" class="menu-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 4 4 4 4-4"/></svg>
      </NuxtLink>
      <div :id="uid+'-'+i" class="dropdown" :inert="active!==i">
        <NuxtLink v-for="[text,to] in section.links" :key="to" :to="to"
                  :aria-current-value="route.fullPath.split('#')[0]===to?'page':'false'" @click="close">{{text}}</NuxtLink>
      </div>
    </div>
    <i class="ink" :class="{open:active>=0,marked:current>=0}" aria-hidden="true"
       :style="{'--index':Math.max(0,active>=0?active:current)}"/>
  </nav>
</template>

<style scoped>
.portal-menu{
  --panel:clamp(164px,11.4vw,188px);--accent:#225bb3;
  position:relative;display:grid;grid-template-columns:repeat(var(--count),minmax(0,1fr));
  height:100%;min-width:0;flex:1;max-width:calc(var(--count)*142px);
  line-height:1.5;white-space:nowrap
}
.nav-item{position:relative;display:flex;align-items:stretch;justify-content:center}
.portal-menu a{display:flex;align-items:center;justify-content:center;color:#191f2a;text-decoration:none}
.portal-menu a:focus-visible{outline:2px solid var(--accent);outline-offset:-4px}
.heading-link{width:100%;font-size:clamp(16px,1.22vw,19px);font-weight:500;letter-spacing:.035em}
.current>.heading-link,.expanded>.heading-link{color:#164d99}
.portal-menu .ink{
  position:absolute;z-index:2;bottom:0;left:calc((var(--index) + .5)*100% / var(--count));
  transform:translateX(-50%);width:32px;height:3px;pointer-events:none;background:var(--accent);opacity:0
}
.ink.marked,.ink.open{opacity:1}
.ink.open{width:var(--panel)}
.dropdown{
  position:absolute;z-index:1;top:100%;left:50%;width:var(--panel);padding:10px 0 12px;
  transform:translate(-50%,-5px);opacity:0;visibility:hidden;pointer-events:none;
  background:rgba(255,255,255,.89);backdrop-filter:blur(18px) saturate(1.14);
  box-shadow:0 15px 30px -12px #13274629,0 1px 5px #13274608;
  border-radius:0 0 3px 3px
}
.expanded>.dropdown{visibility:visible;opacity:1;transform:translate(-50%,0);pointer-events:auto}
.dropdown a{
  min-height:45px;padding:9px 10px;color:#333d4e;
  font-size:clamp(15px,1.05vw,16px);font-weight:430;letter-spacing:.02em
}
.dropdown a:is(:hover,:focus-visible,[aria-current=page]){
  color:#134f9f;background:rgba(219,233,252,.58)
}
@media(prefers-reduced-motion:no-preference){
  .heading-link,.dropdown a{transition:background .16s,color .16s}
  .ink{transition:opacity .12s,width .2s ease}
  .ink.open,.ink.marked{transition:opacity .12s,left .21s cubic-bezier(.22,.78,.21,1),width .2s ease}
  .portal-menu:not(:has(.expanded)) .ink:not(.marked){left:50%;transition:opacity .12s,left 0s .13s,width .12s}
  .dropdown{transition:opacity .13s,visibility .13s,transform .17s ease}
  .expanded>.dropdown{transition:opacity .19s,transform .23s cubic-bezier(.22,.78,.21,1)}
}
@media(max-width:1200px){.heading-link{font-size:15px;letter-spacing:0}.portal-menu{--panel:156px}}
.portal-menu.workspace{
  --panel:184px;--accent:#155abf;
  align-items:center;max-width:760px;isolation:isolate;
}
.workspace .nav-item{height:100%;align-items:center}
.workspace .heading-link{
  height:40px;gap:7px;color:#374860;font-size:clamp(15px,1vw,16px);
  font-weight:520;letter-spacing:.01em;border-radius:13px;
}
.workspace .current>.heading-link,.workspace .expanded>.heading-link{color:var(--accent);font-weight:620}
.workspace .ink{
  z-index:-1;bottom:50%;transform:translate(-50%,50%);
  height:40px;width:calc(100% / var(--count) - 6px);
  background:#e1eeff;box-shadow:inset 0 0 0 1px #d0e4fd91;border-radius:13px
}
.workspace .menu-caret{width:11px;height:11px;color:currentColor;opacity:.64}
.workspace .expanded .menu-caret,.section-switch[aria-expanded=true] .menu-caret{transform:rotate(180deg)}
.workspace .dropdown,.workspace .switch-panel{
  top:calc(100% - 9px);border:1px solid #e1e9f5;padding:7px;
  background:#fffffff7;border-radius:17px;
  box-shadow:0 16px 36px -12px #16386229,0 1px 8px #1b447108;
}
.workspace .dropdown a,.workspace .switch-panel a{
  display:flex;align-items:center;justify-content:flex-start;
  min-height:39px;font-size:14px;font-weight:500;letter-spacing:0;
  color:#364962;border-radius:10px;padding:8px 12px;
}
.workspace .dropdown a:is(:hover,:focus-visible,[aria-current=page]),.workspace .switch-panel a:is(:hover,:focus-visible){
  color:var(--accent);background:#edf5ff
}
.workspace .dropdown a::after{
  content:"";width:6px;height:6px;border-right:1.5px solid currentColor;border-top:1.5px solid currentColor;
  transform:rotate(45deg);margin-left:auto;opacity:0
}
.workspace .dropdown a:is(:hover,:focus-visible)::after{opacity:1}
.section-switch,.switch-panel{display:none}
@container workspace-links (max-width:620px){
  .workspace .heading-link{font-size:14px;gap:4px;letter-spacing:0}
  .workspace .ink{height:38px;width:calc(100% / var(--count) - 2px)}
}
@container workspace-links (max-width:525px){
  .workspace .heading-link .menu-caret{display:none}
}
@container workspace-links (max-width:468px){
  .portal-menu.workspace{display:flex;justify-content:center}
  .workspace .nav-item,.workspace .ink{display:none}
  .section-switch{
    display:flex;align-items:center;justify-content:center;gap:9px;
    height:38px;border:1px solid #d4e6fb;background:#e5f1ff;border-radius:12px;
    color:var(--accent);font:inherit;font-weight:600;padding-inline:14px
  }
  .switch-panel{
    position:absolute;z-index:2;display:grid;grid-template-columns:repeat(3,1fr);
    width:492px;max-height:calc(100dvh - 100px);overflow:auto;
    gap:15px 5px;text-align:left;
  }
  .workspace .switch-panel a{font-size:13px;min-height:34px;padding:6px 10px}
  .workspace .switch-panel a:first-child{font-size:14px;font-weight:650;color:#1c2e49}
  .workspace .switch-panel a.selected{color:var(--accent);background:#edf5ff}
}
@media(prefers-reduced-motion:no-preference){
  .workspace .menu-caret{transition:transform .22s ease}
  .workspace .dropdown a::after{transition:opacity .18s}
}
@media(max-width:992px),print{.portal-menu{display:none}}
</style>
