<template>
  <div v-if="isMobile" class="mobile-navigation-bar">
    <button ref="mobileTrigger" type="button" class="navigation-toggle" aria-label="打开导航菜单"
      :aria-expanded="mobileOpen" :aria-controls="navigationId" @click="openMobile">
      <svg v-if="clinical" aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M3 12h13M3 18h18"/></svg><el-icon v-else><Menu /></el-icon>
    </button>
    <NuxtLink to="/" class="mobile-brand" :title="PRODUCT_NAME">{{ PRODUCT_SHORT_NAME }} <span>面向职业金属复合暴露</span></NuxtLink>
  </div>
  <div v-if="isMobile && mobileOpen" class="navigation-backdrop" aria-hidden="true" @click="closeMobile()" />
  <aside :id="navigationId" ref="sidebarElement" class="sidebar" :class="{ 'is-clinical': clinical, 'is-collapsed': compact, 'is-mobile': isMobile, 'is-open': mobileOpen }"
    :role="isMobile ? 'dialog' : 'complementary'" :aria-modal="isMobile && mobileOpen ? true : undefined"
    :aria-hidden="isMobile && !mobileOpen ? true : undefined" :inert="isMobile && !mobileOpen"
    aria-label="系统导航" tabindex="-1">
    <div class="brand-logo">
      <CareMark v-if="clinical" class="clinic-mark"/>
      <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
      </svg>
      <div class="brand-text" :title="PRODUCT_NAME">
        <span class="brand-title">{{ PRODUCT_SHORT_NAME }}</span>
        <span class="brand-subtitle">面向职业金属复合暴露</span>
      </div>
      <button ref="collapseTrigger" type="button" class="navigation-toggle sidebar-toggle"
        :aria-label="isMobile ? '关闭导航菜单' : compact ? '展开侧边栏' : '收起侧边栏'"
        :title="isMobile ? '关闭导航菜单' : compact ? '展开侧边栏' : '收起侧边栏'"
        :aria-expanded="isMobile ? mobileOpen : !compact" :aria-controls="navigationId"
        @click="isMobile ? closeMobile() : toggleDesktop()">
        <svg v-if="clinical&&!isMobile" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round">
          <rect x="2.8" y="4" width="18.4" height="16" rx="3"/><path d="M9 4v16"/>
          <path :d="compact?'M14 9.5l2.5 2.5-2.5 2.5':'M16.5 9.5 14 12l2.5 2.5'"/>
        </svg><el-icon v-else><Close v-if="isMobile" /><Expand v-else-if="compact" /><Fold v-else /></el-icon>
      </button>
    </div>

    <nav v-if="clinical" class="clinic-menu" aria-label="主导航">
      <button type="button" class="find-tools" title="查找功能" aria-label="查找功能" @click="openFinder">
        <el-icon><Search/></el-icon><template v-if="!compact">查找功能 <kbd v-if="!isMobile">{{shortcut}} K</kbd></template>
      </button>
      <div v-for="group in sections" :key="group.title">
        <p v-if="!compact">{{ group.title }}</p>
        <NuxtLink v-for="item in group.items" :key="item.to" :to="item.to"
          :aria-label="item.text" :title="compact ? item.text : undefined" :aria-current="item.current ? 'page' : undefined"
          :class="{selected:item.current}" @click="closeMobile(false)">
          <SidebarIcon :name="item.icon" /><span v-if="!compact">{{ item.text }}</span>
        </NuxtLink>
      </div>
      <NuxtLink class="back-to-home" to="/" title="系统首页" aria-label="系统首页" @click="closeMobile(false)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 10 12 3l9 7v10H15v-6H9v6H3Z"/></svg>
        <span v-if="!compact">系统首页</span>
      </NuxtLink>
      <EditionSwitch v-if="cloud" sidebar :compact="compact" />
      <button class="end-session" type="button" aria-label="结束试用" title="结束试用" @click="exitSession">
        <el-icon><SwitchButton/></el-icon><span v-if="!compact">结束试用</span>
      </button>
    </nav>
    <div v-else class="menu-container">
      <el-menu ref="menu" :default-active="props.defaultActive" class="custom-el-menu" :unique-opened="true" :collapse="compact" :collapse-transition="false">
        <div v-if="!compact" class="menu-group-title">数据管理</div>
        <el-sub-menu index="1" aria-label="数据接入">
          <template #title><SidebarIcon name="intake" /><span>数据接入</span></template>
          <el-menu-item index="1-1" @click="goTo('/datainput')">单人录入与群体导入</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="2" aria-label="数据整理">
          <template #title><SidebarIcon name="organize" /><span>数据整理</span></template>
          <el-menu-item index="2-1" @click="goTo('/data-cleaning')">数据清洗与格式转换</el-menu-item>
        </el-sub-menu>

        <div v-if="!compact" class="menu-group-title">分析与干预</div>
        <el-sub-menu index="3" aria-label="风险分析">
          <template #title><SidebarIcon name="risk" /><span>风险分析</span></template>
          <el-menu-item index="3-1" @click="goTo('/risk?mode=individual')">单人风险分析</el-menu-item>
          <el-menu-item index="3-2" @click="goTo('/risk?mode=batch')">群体风险分析</el-menu-item>
        </el-sub-menu>
        
        <el-menu-item index="4" aria-label="因果知识推理" @click="goTo('/causal')">
          <SidebarIcon name="causal" /><template #title>因果知识推理</template>
        </el-menu-item>
        
        <el-menu-item index="5" aria-label="方案推荐" @click="goTo('/plan')">
          <SidebarIcon name="plan" /><template #title>方案推荐</template>
        </el-menu-item>
        
        <div v-if="!compact" class="menu-group-title">知识服务</div>
        <el-menu-item index="6" aria-label="医学知识问答" @click="goTo('/agent')">
          <SidebarIcon name="qa" /><template #title>医学知识问答</template>
        </el-menu-item>
      </el-menu>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, nextTick, onActivated, onDeactivated, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { PRODUCT_NAME, PRODUCT_SHORT_NAME } from '~/utils/product'
import { Menu, Close, Fold, Expand, SwitchButton, Search } from '@element-plus/icons-vue'
import type { MenuInstance } from 'element-plus'

// 定义 props 接收父组件（各个页面）传来的激活项 index
const props = defineProps({
  defaultActive: {
    type: String,
    required: true,
    default: '1-1'
  }
})

const router = useRouter()
const route = useRoute()
const clinical = String(useRuntimeConfig().public.clinicalPreview) === 'true'
const cloud = String(useRuntimeConfig().public.cloudEdition) === 'true'
const sections = computed(() => [
  {title:'职业健康管理',items:[
    {text:'随访工作台',to:'/workbench',icon:'desk',current:route.path==='/workbench'},
    {text:'专项档案',to:'/assessment?scope=group',icon:'file',current:route.path==='/assessment'},
    {text:'报告中心',to:'/reports',icon:'library',current:route.path==='/reports'},
  ]},
  {title:'分析与干预',items:[
    {text:'数据接入',to:'/datainput',icon:'intake',current:route.path==='/datainput'},
    {text:'数据整理',to:'/data-cleaning',icon:'organize',current:route.path==='/data-cleaning'},
    {text:'风险分析',to:'/risk',icon:'risk',current:route.path.startsWith('/risk')},
    {text:'方案推荐',to:'/plan',icon:'plan',current:route.path.startsWith('/plan')},
  ]},
  {title:'知识服务',items:[
    {text:'职业暴露图谱',to:'/causal',icon:'causal',current:route.path==='/causal'},
    {text:'医学知识问答',to:'/agent',icon:'qa',current:route.path==='/agent'},
  ]},
] as const)
const navigationId = `system-navigation-${useId()}`
const collapsed = useState<boolean>('navigation:collapsed', () => false)
const isMobile = ref(import.meta.client && window.matchMedia('(max-width: 1024px)').matches)
const mobileOpen = ref(false)
const compact = computed(() => !isMobile.value && collapsed.value)
const menu = ref<MenuInstance | null>(null)
const sidebarElement = ref<HTMLElement | null>(null)
const mobileTrigger = ref<HTMLButtonElement | null>(null)
const collapseTrigger = ref<HTMLButtonElement | null>(null)
let media: MediaQueryList | undefined
let active = false
let inertContent: HTMLElement | null = null
let previouslyInert = false

const restoreContent = () => {
  if (inertContent) inertContent.inert = previouslyInert
  inertContent = null
}
const closeMobile = (restoreFocus = true) => {
  mobileOpen.value = false
  restoreContent()
  if (restoreFocus) nextTick(() => mobileTrigger.value?.focus())
}
const shortcut=import.meta.client&&/Mac/.test(navigator.platform)?'⌘':'Ctrl'
const finder=inject<()=>void>('openFinder')
function openFinder(){
  if(isMobile.value)closeMobile()
  nextTick(()=>finder?.())
}
const promptEnd=inject<()=>void>('openEndSession')
function exitSession(){
  if(isMobile.value)closeMobile()
  nextTick(()=>promptEnd?.())
}
const openMobile = async () => {
  mobileOpen.value = true
  await nextTick()
  inertContent = sidebarElement.value?.closest('.system-layout')?.querySelector<HTMLElement>('.main-content') ?? null
  if (inertContent) { previouslyInert = inertContent.inert; inertContent.inert = true }
  collapseTrigger.value?.focus()
}
const toggleDesktop = () => { collapsed.value = !collapsed.value }
watch(collapsed, async (value) => {
  if (!active) return
  try { localStorage.setItem('zhiwei-sidebar-collapsed', String(value)) } catch { /* Preferences are optional. */ }
  await nextTick()
  // Existing chart pages resize on this event after the layout has changed.
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')))
})
const syncViewport = () => {
  isMobile.value = media?.matches ?? false
  closeMobile(false)
}
const handleKey = (event: KeyboardEvent) => {
  if(clinical && (event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='k' && !document.querySelector('dialog[open], .el-overlay:not([style*="display: none"]) .el-dialog')){
    event.preventDefault()
    openFinder()
    return
  }
  if (!mobileOpen.value) return
  if (event.key === 'Escape') { event.preventDefault(); closeMobile(); return }
  if (event.key !== 'Tab') return
  const items = Array.from(sidebarElement.value?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [tabindex="0"]') ?? [])
    .filter(el => el.getClientRects().length && !el.closest('[aria-hidden="true"]'))
  const first = items[0], last = items[items.length - 1]
  if (!first) { event.preventDefault(); sidebarElement.value?.focus(); return }
  if (event.shiftKey && (document.activeElement === first || !sidebarElement.value?.contains(document.activeElement))) {
    event.preventDefault(); last?.focus()
  } else if (!event.shiftKey && (document.activeElement === last || !sidebarElement.value?.contains(document.activeElement))) {
    event.preventDefault(); first.focus()
  }
}
const activate = () => {
  if (active) return
  active = true
  try { collapsed.value = localStorage.getItem('zhiwei-sidebar-collapsed') === 'true' } catch { /* Keep session preference. */ }
  media = window.matchMedia('(max-width: 1024px)')
  syncViewport()
  if (typeof media.addEventListener === 'function') media.addEventListener('change', syncViewport)
  else media.addListener(syncViewport)
  document.addEventListener('keydown', handleKey)
}
const deactivate = () => {
  active = false
  closeMobile(false)
  if (typeof media?.removeEventListener === 'function') media.removeEventListener('change', syncViewport)
  else media?.removeListener(syncViewport)
  document.removeEventListener('keydown', handleKey)
}
onMounted(activate)
onActivated(() => {
  activate()
  // A cached page keeps the item that was clicked to leave it.
  menu.value?.updateActiveIndex(props.defaultActive)
})
onDeactivated(deactivate)
onUnmounted(deactivate)

// 统一的路由跳转方法（避免与 Nuxt 自动导入的 navigateTo 冲突）
const goTo = async (path: string) => {
  closeMobile(false)
  await router.push(path)
  await nextTick()
  if (isMobile.value) document.querySelector<HTMLButtonElement>('.mobile-navigation-bar .navigation-toggle')?.focus()
}
</script>

<style lang="scss" scoped>
/* 侧边栏专属局部变量，保证独立组件色彩精确 */
$c-primary: #1f77b4;
$c-primary-light: #EFF6FF;
$border-light: #E2E8F0;

* { box-sizing: border-box; }

.sidebar { 
  width: 280px; 
  background-color: #fff; 
  border-right: 1px solid $border-light; 
  display: flex; 
  flex-direction: column; 
  z-index: 10; 
  flex-shrink: 0; 
  box-shadow: 2px 0 15px rgba(0,0,0,0.03); 
  height: 100%; /* 占满父容器高度 */
}

.brand-logo { 
  height: 70px; 
  display: flex; 
  align-items: center; 
  gap: 14px; 
  padding: 0 24px; 
  border-bottom: 1px solid $border-light; 
  svg { 
    width: 30px; 
    height: 30px; 
    color: #2563EB; 
    flex-shrink: 0; 
  } 
  .brand-text { 
    display: flex; 
    flex-direction: column; 
  } 
  .brand-title {
    font-size: 1.1rem; 
    font-weight: 750;
    color: #111827; 
    letter-spacing: 0;
  } 
  .brand-subtitle {
    font-size: 0.8rem; 
    font-weight: 600; 
    color: #64748B; 
    letter-spacing: 1px; 
    margin-top: 2px;
  } 
}

.menu-container { 
  overflow-y: auto; 
  flex: 1; 
  padding: 16px 0; 
  
  /* 隐藏滚动条让视觉更干净 */
  &::-webkit-scrollbar { width: 0; }
  
  :deep(.custom-el-menu) { 
    border-right: none; 
    
    .menu-group-title { 
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 0.78rem;
      font-weight: 650;
      color: #5b7084;
      padding: 22px 24px 8px;
      &::after { content: ''; flex: 1; height: 1px; background: #dce5ed; }
    } 
    
    .el-menu-item { 
      font-weight: 600; 
      color: #475569; 
      font-size: 1.05rem; 
      margin: 6px 12px; 
      border-radius: 8px; 
      height: 50px; 
      transition: all 0.2s ease;
    } 
    
    .el-menu-item:hover { 
      background-color: #F8FAFC; 
      color: $c-primary; 
    } 
    
    .el-menu-item.is-active { 
      background: #e9eef9;
      color: #243f76;
      box-shadow: inset 4px 0 #3b58a1;
      font-weight: 700;
    } 
    
    /* 修复下拉菜单标题样式 */
    .el-sub-menu__title {
      font-weight: 600; 
      color: #475569; 
      font-size: 1.05rem;
      margin: 0 12px;
      border-radius: 8px;
      height: 50px;
      transition: all 0.2s ease;
      &:hover {
        background-color: #F8FAFC; 
        color: $c-primary;
      }
    }
    .el-sub-menu.is-active > .el-sub-menu__title { color: #273f71; }
  } 
}
</style>

<style scoped>
.sidebar { width: 280px !important; min-width: 0; min-height: 0; }
.sidebar .brand-logo { flex: 0 0 70px; padding: 0 14px; gap: 10px; }
.sidebar .brand-logo { background: linear-gradient(110deg, #f2f6fe, white 83%); }
.sidebar .brand-logo > svg { width: 27px; height: 27px; }
.sidebar .brand-text { min-width: 0; flex: 1; }
.sidebar .brand-title { font-size: 16px; white-space: nowrap; line-height: 1.5; }
.sidebar .brand-subtitle { font-size: 11px; letter-spacing: 0; line-height: 1.5; white-space: normal; }
.navigation-toggle { width: 40px; height: 40px; padding: 0; flex-shrink: 0; display: inline-flex; justify-content: center; align-items: center; border: 1px solid #e0e8f1; border-radius: 10px; color: #4c7195; background: #fff; cursor: pointer; }
.navigation-toggle:hover { background: #eff6ff; border-color: #bed8f3; color: #2563eb; }
.navigation-toggle:focus-visible, .mobile-brand:focus-visible { outline: 2px solid #4295d6; outline-offset: 3px; }
.navigation-toggle .el-icon { font-size: 20px; }
.sidebar .menu-container { min-height: 0; overscroll-behavior: contain; }
.sidebar :deep([data-sidebar-icon]) { margin-inline-end: 10px; }
.sidebar :deep(.el-menu-item.is-active),
.sidebar :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  --nav-icon-ink: #fff;
  --nav-icon-bg: #3f5d96;
}
.sidebar.is-collapsed { width: 72px !important; }
.is-collapsed .brand-logo { justify-content: center; padding: 0; }
.is-collapsed .brand-logo > svg, .is-collapsed .brand-text, .is-collapsed .menu-group-title { display: none; }
.is-collapsed :deep(.el-menu--collapse) { width: 72px; }
.is-collapsed :deep(.custom-el-menu > .el-menu-item), .is-collapsed :deep(.el-sub-menu__title) { width: 48px; margin: 6px 12px; padding: 0 !important; justify-content: center; }
.is-collapsed :deep(.el-menu-tooltip__trigger) { padding: 0 !important; justify-content: center; }
.is-collapsed :deep([data-sidebar-icon]) { margin-inline-end: 0; }
.is-collapsed :deep(.el-sub-menu__icon-arrow) { display: none; }
.mobile-navigation-bar { position: fixed; z-index: 1800; top: 0; left: 0; right: 0; height: calc(56px + env(safe-area-inset-top)); box-sizing: border-box; padding: env(safe-area-inset-top) 14px 0; display: flex; gap: 12px; align-items: center; background: #fffffffa; border-bottom: 1px solid #e2eaf3; }
.mobile-brand { color: #243e5b; font-size: 14px; font-weight: 750; text-decoration: none; line-height: 1.4; }
.mobile-brand span { display: block; font-size: 10px; color: #8294a8; font-weight: 500; }
.navigation-backdrop { position: fixed; inset: 0; z-index: 2100; background: #12284166; backdrop-filter: blur(2px); touch-action: none; }
@media screen and (max-width: 1024px) {
  .sidebar.is-mobile { display: flex !important; position: fixed; inset: 0 auto 0 0; z-index: 2200; width: min(300px, 86vw) !important; height: 100vh !important; height: 100dvh !important; padding-top: env(safe-area-inset-top); padding-bottom: env(safe-area-inset-bottom); transform: translateX(-100%); visibility: hidden; box-shadow: 10px 0 40px #10274224; }
  .sidebar.is-mobile.is-open { transform: translateX(0); visibility: visible; }
  .sidebar.is-mobile .brand-logo { padding-inline: 16px; }
  .sidebar.is-mobile .navigation-toggle { width: 44px; height: 44px; }
}
.is-clinical.sidebar:not(.is-mobile):not(.is-collapsed){width:clamp(226px,16.7vw,256px)!important}
.is-clinical.sidebar{background:#fff;box-shadow:none;border-color:#e8ebf1}
.is-clinical .brand-logo{background:transparent;padding:0 15px 0 21px;gap:10px;height:74px;min-height:64px;border:0;flex-shrink:0}
.is-clinical .brand-logo .clinic-mark{width:30px;height:30px}
.is-clinical .brand-logo .brand-title{color:#171a24;font-size:15px;letter-spacing:-.015em;line-height:1.5;font-weight:680}
.is-clinical .brand-logo .brand-subtitle{color:#747e8f;font-size:11px;line-height:1.45;font-weight:450;margin:1px 0 0}
.is-clinical .navigation-toggle{width:30px;height:34px;background:none;border:0;color:#657082;border-radius:8px}
.is-clinical .navigation-toggle svg{width:19px;height:19px;color:inherit}
.is-clinical .navigation-toggle:hover{background:#eff3f8;color:#252f44}
.clinic-menu{display:flex;flex:1;min-height:0;flex-direction:column;overflow:auto;padding:0 14px 13px;overscroll-behavior:contain}
.clinic-menu p{font-size:12px;font-weight:500;color:#737e91;line-height:1.5;margin:26px 13px 10px}
.clinic-menu a,.end-session,.find-tools{box-sizing:border-box;display:flex;flex:none;align-items:center;gap:13px;padding:0 13px;min-height:43px;margin:2px 0;border:0;border-radius:12px;font:inherit;font-size:14px;font-weight:500;line-height:1.45;text-align:left;text-decoration:none;color:#354053;cursor:pointer;background:none;transition:background-color .15s,color .15s}
.clinic-menu a:hover,.end-session:hover{background:#f4f6fa;color:#141b29}
.clinic-menu a.selected{background:#eaf1ff;color:#154ecf;font-weight:650}
.clinic-menu a.selected :deep([data-sidebar-icon]){stroke-width:1.85}
.clinic-menu :deep([data-sidebar-icon]),.clinic-menu a>svg{width:20px;height:20px;padding:0;margin:0}
.clinic-menu div:last-of-type{padding-bottom:20px}
.clinic-menu .back-to-home{margin-top:auto;border-top:1px solid #eceff4;padding-top:10px;border-radius:0;min-height:51px}
.end-session,.clinic-menu .back-to-home{font-size:14px;color:#555f72;font-weight:480}
.end-session:hover,.end-session:focus-visible{color:#983523;background:#fff4f2}
.end-session .el-icon{font-size:19px}
.find-tools{background:#f4f6f9;color:#636e80;font-size:13px;font-weight:440;min-height:39px;gap:10px;margin:6px 0 0}
.find-tools:hover{background:#eaeef5;color:#222c41}
.find-tools .el-icon{font-size:17px}
.find-tools kbd{margin-left:auto;white-space:nowrap;color:#707a8d;font:500 11px/1.6 "Segoe UI",sans-serif;letter-spacing:.02em;border:1px solid #e6e9ee;background:#fff;border-radius:5px;padding:0 5px}
@media screen and (min-width:1025px){
  .sidebar.is-clinical{border-color:#eaeaf0}
  .sidebar.is-clinical:not(.is-collapsed) .brand-logo{padding-inline:16px 10px;gap:8px}
  .sidebar.is-clinical .brand-subtitle{white-space:nowrap}
  .is-clinical .clinic-menu p{color:#777883;letter-spacing:.015em;font-weight:490;margin-bottom:9px}
  .is-clinical .find-tools{background:#f6f6f8;color:#70727d;border-radius:12px}
  .is-clinical .clinic-menu a{color:#42434c;min-height:44px;font-size:14px;font-weight:480}
  .is-clinical .clinic-menu a.selected{background:#f0f0f6;color:#28283c;font-weight:640}
  .is-clinical .clinic-menu a:hover{background:#f6f6f9;color:#21212d}
  .is-clinical .clinic-menu a.selected :deep(svg){color:#5452a2}
}
.is-clinical.is-collapsed .brand-logo{padding:0;justify-content:center}
.is-collapsed .clinic-menu div{border-bottom:1px solid #e6eaf0;padding-block:8px}
.is-collapsed .clinic-menu a,.is-collapsed .end-session,.is-collapsed .find-tools{justify-content:center;padding-inline:0}
.is-collapsed .clinic-menu .back-to-home{border:0}
.is-collapsed .clinic-menu :deep([data-sidebar-icon]){margin:0}
@media(max-height:850px){.clinic-menu p{margin-top:18px;margin-bottom:7px}.clinic-menu a{min-height:39px}.clinic-menu div:last-of-type{padding-bottom:12px}.is-clinical .brand-logo{height:66px}}
@media(max-width:1024px){.is-clinical .navigation-toggle{width:44px;height:44px}.clinic-menu a{min-height:44px}.is-clinical.is-mobile{box-shadow:10px 0 60px #14274c20}.mobile-navigation-bar:has(+.is-clinical){background:#ffffffed;backdrop-filter:blur(18px)}}
@media print { .sidebar, .mobile-navigation-bar, .navigation-backdrop { display: none !important; } }
</style>
