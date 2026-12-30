<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue'

defineProps<{ title:string; mobile?:boolean }>()
</script>

<template>
  <header class="workspace-header no-print" :class="{mobile}" :aria-label="title">
    <div class="workspace-header-inner">
      <div class="header-start">
        <slot name="start">
          <NuxtLink to="/" class="portal-home" aria-label="系统首页">
            <svg class="home-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3.5 9.3 11 3.2a1.6 1.6 0 0 1 2 0l7.5 6.1v9.1a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>
              <path d="M9 16.4h6"/>
            </svg>
            系统首页
          </NuxtLink>
        </slot>
        <template v-if="mobile">
          <el-icon class="crumb-chevron"><ArrowRight/></el-icon>
          <span aria-current="page">{{ title }}</span>
        </template>
      </div>
      <div class="workspace-links"><SiteNavigation class="desk-menu" workspace/></div>
      <div class="header-tools"><slot/></div>
    </div>
  </header>
</template>

<style scoped>
.workspace-header {
  --desk-ink:#253448;
  --desk-blue:#155abf;
  --desk-edge:#dae5f3;
  box-sizing:border-box;
  flex:none;
  position:sticky;
  top:0;
  z-index:50;
  background:linear-gradient(180deg,#f8fbfff2,#f8fbffbc);
  backdrop-filter:blur(24px) saturate(135%);
  color:var(--desk-ink);
  line-height:1.5;
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif;
}
.workspace-header-inner {
  position:relative;
  width:min(100%,var(--workspace-span,1500px));
  box-sizing:border-box;
  margin-inline:auto;
  padding:0 var(--workspace-inset,clamp(32px,3.5vw,60px));
  min-height:74px;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:clamp(14px,1.8vw,30px);
  white-space:nowrap;
  font-weight:500;
  font-size:14px;
}
.workspace-header-inner::after {
  content:"";
  position:absolute;
  inset:auto 0 0;
  height:1px;
  background:linear-gradient(90deg,transparent,#dae5f0 10% 90%,transparent);
  pointer-events:none;
}
.workspace-links{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;flex:1;min-width:0;height:74px;container:workspace-links / inline-size}
.header-start,.header-tools{display:flex;flex:none;align-items:center;gap:8px}
.header-start :deep(:is(button,a)),.header-tools :deep(:is(button,a)){
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  box-sizing:border-box;min-height:36px;padding:6px 13px;
  color:#40546e;font:inherit;font-size:14px;line-height:1.5;font-weight:510;text-decoration:none;
  white-space:nowrap;cursor:pointer;background:#ffffffcf;border:1px solid var(--desk-edge);border-radius:12px;
  box-shadow:0 1px 2px #13274605;
}
.header-start :deep(:is(a,button)){color:#364961;padding:6px 4px 6px 0;background:none;border-color:transparent;box-shadow:none}
.header-start :deep(:is(a,button):hover){color:var(--desk-blue);text-decoration:none}
.header-start :deep(.el-icon),.header-tools :deep(.el-icon){font-size:16px}
.header-start .home-icon{width:18px;height:18px;color:var(--desk-blue)}
.header-tools :deep(:is(button,a):hover:not(:disabled)){background:white;color:var(--desk-blue);border-color:#adcaee;text-decoration:none;box-shadow:0 2px 7px #1238670a}
.header-tools :deep(.primary){color:white;background:#195fc6;border-color:transparent}
.header-tools :deep(.primary:hover:not(:disabled)){color:white;background:#104fae;border-color:transparent}
.header-tools :deep(button:disabled){cursor:not-allowed;opacity:.5}
.workspace-header :deep(:is(a,button):focus-visible){outline:2px solid #3174cc;outline-offset:2px}
@media screen and (min-width:1025px){
  :global(.system-layout .main-content > .workspace-header + .ep-header){display:none!important}
  .header-start>.crumb-chevron,.header-start>[aria-current=page]{display:none}
  .workspace-header-inner{
    container:workspace-row / inline-size;
    display:grid;
    grid-template-columns:minmax(max-content,1fr) minmax(0,min(760px,63%)) minmax(max-content,1fr)
  }
  .header-tools{justify-self:end}
}
@container workspace-row (max-width:930px){
  .header-tools{gap:5px}
  .header-start :deep(:is(a,button)),.header-tools :deep(:is(a,button)){font-size:13px}
  .header-tools :deep(:is(a,button)){padding-inline:10px}
  .header-tools :deep(.compact-action){width:36px;padding-inline:0}
  .header-tools :deep(.compact-action > span){display:none}
}
@media(prefers-reduced-motion:no-preference){
  .header-start :deep(:is(a,button)),.header-tools :deep(:is(a,button)){transition:color .18s,background .18s,border-color .18s,box-shadow .18s,transform .18s}
  .header-tools :deep(:is(a,button):active:not(:disabled)){transform:scale(.97)}
}
@media(max-width:1024px){
  .workspace-header:not(.mobile),.workspace-links{display:none}
  .workspace-header{position:relative;background:#ffffffeb;backdrop-filter:none}
  .workspace-header-inner{min-height:52px;flex-wrap:wrap;gap:6px 12px;padding:9px 22px}
  .header-start .crumb-chevron{color:#8494ac;font-size:12px}
  .header-start>[aria-current]{font-weight:600}
}
@media(max-width:680px){
  .workspace-header-inner{font-size:13px;padding:9px 14px}
  .header-start,.header-tools{gap:6px}
  .header-start .home-icon{display:none}
  .header-start :deep(:is(a,button)),.header-tools :deep(:is(a,button)){font-size:13px}
  .header-tools :deep(:is(a,button)){padding-inline:9px}
}
@media print{.workspace-header{display:none!important}}
</style>
