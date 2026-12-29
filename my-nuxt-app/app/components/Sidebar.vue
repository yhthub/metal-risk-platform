<template>
  <div v-if="isMobile" class="mobile-navigation-bar">
    <button ref="mobileTrigger" type="button" class="navigation-toggle" aria-label="打开导航菜单"
      :aria-expanded="mobileOpen" :aria-controls="navigationId" @click="openMobile">
      <el-icon><Menu /></el-icon>
    </button>
    <NuxtLink to="/" class="mobile-brand" :title="PRODUCT_NAME">{{ PRODUCT_SHORT_NAME }} <span>面向职业金属复合暴露</span></NuxtLink>
  </div>
  <div v-if="isMobile && mobileOpen" class="navigation-backdrop" aria-hidden="true" @click="closeMobile()" />
  <aside :id="navigationId" ref="sidebarElement" class="sidebar" :class="{ 'is-collapsed': compact, 'is-mobile': isMobile, 'is-open': mobileOpen }"
    :role="isMobile ? 'dialog' : 'complementary'" :aria-modal="isMobile && mobileOpen ? true : undefined"
    :aria-hidden="isMobile && !mobileOpen ? true : undefined" :inert="isMobile && !mobileOpen"
    aria-label="系统导航" tabindex="-1">
    <div class="brand-logo">
      <NuxtLink v-if="!compact" to="/" class="brand-home" :title="PRODUCT_NAME" aria-label="返回系统首页" @click="closeMobile(false)">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">
            <path d="M12 2 2 7l10 5 10-5-10-5ZM2 12l10 5 10-5M2 17l10 5 10-5" />
          </svg>
        </span>
        <span class="brand-text"><strong>{{ PRODUCT_SHORT_NAME }}</strong><small>面向职业金属复合暴露</small></span>
      </NuxtLink>
      <button ref="collapseTrigger" type="button" class="navigation-toggle sidebar-toggle"
        :aria-label="isMobile ? '关闭导航菜单' : compact ? '展开侧边栏' : '收起侧边栏'"
        :title="isMobile ? '关闭导航菜单' : compact ? '展开侧边栏' : '收起侧边栏'"
        :aria-expanded="isMobile ? mobileOpen : !compact" :aria-controls="navigationId"
        @click="isMobile ? closeMobile() : toggleDesktop()">
        <el-icon><Close v-if="isMobile" /><Expand v-else-if="compact" /><Fold v-else /></el-icon>
      </button>
    </div>

    <div class="menu-container">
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
import { Menu, Close, Fold, Expand } from '@element-plus/icons-vue'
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

<style scoped>
.sidebar {
  box-sizing: border-box;
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  width: clamp(240px, 18vw, 264px) !important;
  min-width: 0;
  height: 100%;
  min-height: 0;
  background: #fff;
  border-right: 1px solid #dbe3ea;
  box-shadow: none;
  z-index: 10;
}
.brand-logo {
  flex: 0 0 74px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin: 0 14px;
  border-bottom: 1px solid #e4eaf0;
}
.brand-home { display: inline-flex; align-items: center; gap: 10px; min-width: 0; text-decoration: none; color: #19304b; }
.brand-mark {
  display: grid; place-items: center; width: 34px; height: 38px; flex: none;
  color: #226fad; background: #edf5fa; border-radius: 10px;
}
.brand-mark svg { width: 23px; height: 23px; }
.brand-text { display: grid; gap: 3px; }
.brand-text strong { font-size: var(--type-body); line-height: 1.4; font-weight: var(--weight-bold); white-space: nowrap; }
.brand-text small { color: #526b7e; font-size: var(--type-note); line-height: 1.4; }
.brand-home:hover .brand-mark { background: #e1eff9; }
.navigation-toggle {
  width: 36px; height: 36px; padding: 0; flex: none; display: inline-grid; place-items: center;
  border: 1px solid #dae4ec; border-radius: 9px; color: #506a7d; background: #fff; cursor: pointer;
}
.navigation-toggle:hover { background: #eff6fb; color: #185d91; border-color: #bad1e0; }
.navigation-toggle .el-icon { font-size: 19px; }
.menu-container { min-height: 0; flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 6px 0 18px; scrollbar-width: thin; }
.menu-container :deep(.custom-el-menu) { border: 0; --el-menu-hover-bg-color: #f0f5f8; }
.menu-group-title { display: flex; align-items: center; gap: 12px; padding: 24px 20px 7px; font-size: var(--type-note); font-weight: var(--weight-semibold); color: #5a6f80; }
.menu-group-title::after { content: ''; flex: 1; height: 1px; background: #e0e8ee; }
.menu-container :deep(.el-menu-item), .menu-container :deep(.el-sub-menu__title) {
  min-width: 0; margin: 2px 10px; padding-inline: 12px !important;
  border-radius: 9px; height: 46px; line-height: 1.45;
  color: #34495e; font-size: var(--type-body); font-weight: var(--weight-medium);
  transition: color .15s ease, background-color .15s ease;
}
.menu-container :deep(.el-sub-menu__icon-arrow) { right: 12px; }
.menu-container :deep(.el-menu-item:hover), .menu-container :deep(.el-sub-menu__title:hover) { background-color: #f1f6fa; color: #165f93; }
.menu-container :deep(.el-menu-item.is-active), .menu-container :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
  color: #184f79; background: #e9f2f9; font-weight: var(--weight-bold);
  --nav-icon-ink: #f5fbff; --nav-icon-bg: #225e89; --nav-icon-accent: #b8e6e3;
}
.menu-container :deep(.el-sub-menu .el-menu-item) {
  margin: 0 13px 0 35px; padding-inline: 24px 8px !important; border-left: 1px solid #d6e1e9;
  border-radius: 0; min-height: 40px; height: auto; font-size: var(--type-control); color: #51677a;
}
.menu-container :deep(.el-sub-menu .el-menu-item.is-active) { color: #185e90; background: #f2f7fb; border-left: 2px solid #2879ad; }
.menu-container :deep([data-sidebar-icon]) { margin-inline-end: 10px; }
.sidebar.is-collapsed { width: 72px !important; }
.is-collapsed .brand-logo { justify-content: center; }
.is-collapsed :deep(.el-menu--collapse) { width: 72px; }
.is-collapsed :deep(.custom-el-menu > .el-menu-item), .is-collapsed :deep(.el-sub-menu__title) { width: 48px; margin: 6px 12px; padding: 0 !important; justify-content: center; }
.is-collapsed :deep(.el-menu-tooltip__trigger) { padding: 0 !important; justify-content: center; }
.is-collapsed :deep([data-sidebar-icon]) { margin-inline-end: 0; }
.is-collapsed :deep(.el-sub-menu__icon-arrow) { display: none; }
@media (prefers-reduced-motion: reduce) {
  .menu-container :deep(.el-menu-item), .menu-container :deep(.el-sub-menu__title) { transition: none; }
}
.mobile-navigation-bar { position: fixed; z-index: 1800; top: 0; left: 0; right: 0; height: calc(56px + env(safe-area-inset-top)); box-sizing: border-box; padding: env(safe-area-inset-top) 14px 0; display: flex; gap: 12px; align-items: center; background: #fffffffa; border-bottom: 1px solid #e2eaf3; }
.mobile-brand { color: #243e5b; font-size: var(--type-control); font-weight: var(--weight-bold); text-decoration: none; line-height: 1.4; }
.mobile-brand span { display: block; font-size: var(--type-note); color: #5b7087; font-weight: var(--weight-medium); }
.navigation-backdrop { position: fixed; inset: 0; z-index: 2100; background: #12284166; backdrop-filter: blur(2px); touch-action: none; }
@media screen and (max-width: 1024px) {
  .sidebar.is-mobile { display: flex !important; position: fixed; inset: 0 auto 0 0; z-index: 2200; width: min(300px, 86vw) !important; height: 100vh !important; height: 100dvh !important; padding-top: env(safe-area-inset-top); padding-bottom: env(safe-area-inset-bottom); transform: translateX(-100%); visibility: hidden; box-shadow: 10px 0 40px #10274224; }
  .sidebar.is-mobile.is-open { transform: translateX(0); visibility: visible; }
  .sidebar.is-mobile .brand-logo { margin-inline: 16px; }
  .sidebar.is-mobile .navigation-toggle, .mobile-navigation-bar .navigation-toggle { width: 44px; height: 44px; }
}
@media print { .sidebar, .mobile-navigation-bar, .navigation-backdrop { display: none !important; } }
</style>
