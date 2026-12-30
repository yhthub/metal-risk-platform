<script setup lang="ts">
defineProps<{ sidebar?: boolean; compact?: boolean }>()
const route = useRoute()
// The two editions have separate bundles and state. Only carry the common
// page and the intake mode across, never a file ID, a search or a case ID.
const target = computed(() => {
  const path = route.path
  const page = ['/datainput','/data-cleaning','/risk','/plan','/causal','/agent'].includes(path)
    ? path : path.startsWith('/plan/') ? '/plan' : '/'
  const mode = route.query.mode
  const query = ['/datainput','/risk'].includes(page) && (mode==='individual' || mode==='batch')
    ? '?mode='+mode : ''
  return page==='/' ? '/zhiwei/?edition=classic' : '/zhiwei'+page+query
})
</script>
<template>
  <a class="edition-switch" :class="{rail:sidebar}" :href="target" aria-label="切换到经典版"
     title="切换到经典版，当前页面的临时进度不会转移" referrerpolicy="no-referrer">
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 8h17l-4-4M21 16H4l4 4"/>
    </svg>
    <span v-if="!compact"><span class="verb">切换</span>经典版</span>
  </a>
</template>
<style scoped>
.edition-switch:not(.rail){
  flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;
  box-sizing:border-box;height:36px;border:1px solid #d4e3f7;border-radius:30px;
  padding:0 13px;margin-right:5px;color:#194e9e;background:#f3f8ff;
  font-size:14px;line-height:1.3;font-weight:540;text-decoration:none;white-space:nowrap;
  transition:background-color .16s,border-color .16s
}
.edition-switch:not(.rail):hover{background:#e7f1ff;border-color:#a8c9f8}
.edition-switch:focus-visible{outline:2px solid #2163bb;outline-offset:2px}
.edition-switch.rail svg{width:20px;height:20px;color:#265ca3}
@media(max-width:1200px){.edition-switch:not(.rail){padding-inline:10px;font-size:13px}}
@media(max-width:600px){
  .edition-switch:not(.rail){font-size:12px;padding-inline:7px;gap:3px;margin-right:0}
  .edition-switch:not(.rail) .verb{display:none}
  .edition-switch:not(.rail) svg{width:15px}
}
@media print{.edition-switch{display:none!important}}
</style>
