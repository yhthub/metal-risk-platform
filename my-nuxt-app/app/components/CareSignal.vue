<script setup lang="ts">
import { clinic } from '~/utils/hypertensionFollowup'
defineProps<{code:string}>()
</script>
<template>
  <figure v-if="clinic[code]" class="signal">
    <figcaption>
      <b>诊室血压</b><small>mmHg</small>
      <span class="legend"><i/>收缩压<i/>舒张压</span>
    </figcaption>
    <PressurePlot compact :visits="clinic[code]!" :key="code"/>
  </figure>
</template>
<style scoped>
.signal{margin:0;background:#fcfcfd;border:1px solid #eeeef2;border-radius:18px;padding:17px 19px 13px;line-height:1.5}
figcaption,.legend{display:flex;align-items:center;gap:7px;color:#626372;font-size:12px}
figcaption b{font-size:14px;color:#26252d;letter-spacing:-.015em}
figcaption small{font-size:12px;color:#82828a}
.legend{margin-left:auto}
.legend i{width:8px;height:8px;border-radius:50%;background:#e74567}
.legend i+i{margin-left:7px;background:#635acb}
@media(max-width:410px){.signal{padding:10px 6px}.legend,figcaption{font-size:11px;gap:4px}}
</style>
