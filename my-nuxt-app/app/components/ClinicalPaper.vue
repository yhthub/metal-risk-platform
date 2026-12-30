<script setup lang="ts">
defineProps<{variant:'table'|'person'|'team'}>()
const id='folio-'+useId()
</script>
<template>
  <svg class="paper" :class="variant" viewBox="0 0 164 148" aria-hidden="true" fill="none">
    <defs>
      <linearGradient :id="id" x1="0" x2=".6" y1="0" y2="1">
        <stop stop-color="#fff"/><stop offset="1" stop-color="currentColor" stop-opacity=".15"/>
      </linearGradient>
      <linearGradient :id="id+'back'" x1=".3" x2=".7" y1="0" y2="1">
        <stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="currentColor"/>
      </linearGradient>
      <linearGradient :id="id+'seal'" x1="0" y1="0" x2=".8" y2="1">
        <stop stop-color="#97deff"/><stop offset="1" stop-color="currentColor"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-13 78 74)">
      <rect x="22" y="19" width="87" height="106" rx="11" fill="currentColor" opacity=".4"/>
      <rect x="22" y="19" width="87" height="106" rx="11" :fill="'url(#'+id+'back)'"/>
    </g>
    <g transform="rotate(8 82 74)">
      <rect x="41" y="16" width="88" height="110" rx="9" fill="#fff"/>
      <rect x="41" y="16" width="88" height="110" rx="9" :fill="'url(#'+id+')'" stroke="white" stroke-width="1.6"/>
      <path d="M54 33h29" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M54 44h60" opacity=".38" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      <template v-if="variant==='table'">
        <rect x="54" y="55" width="61" height="47" rx="4" fill="white"/>
        <path d="M54 60h61" stroke="currentColor" stroke-width="9" opacity=".62"/>
        <path d="M54 76h61M54 89h61M54 102h61M72 64v38M96 64v38" stroke="currentColor" opacity=".32" stroke-width="1.6"/>
      </template>
      <template v-else>
        <rect x="53" y="53" width="63" height="34" rx="4" fill="#fff" opacity=".9"/>
        <path v-if="variant==='person'" d="m56 78 15-12 14 5 12-8 15-4" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        <g v-else stroke="currentColor" stroke-linecap="round" stroke-width="6">
          <path d="M62 80v-9m15 9V67m15 13V61m15 19V69"/>
        </g>
        <path d="M54 96h54M54 104h39M54 112h27" stroke="currentColor" opacity=".35" stroke-width="2.5" stroke-linecap="round"/>
      </template>
    </g>
    <circle cx="122" cy="107" r="21.5" :fill="'url(#'+id+'seal)'" stroke="#ffffffcc" stroke-width="1.5"/>
    <path d="m113 107 6.5 6.2 12-13" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>
</template>
<style scoped>
.paper{display:block;width:122px;max-width:100%;height:auto;color:#2a68ed;filter:drop-shadow(0 11px 9px #2754af1a)}
.paper.team{color:#009786;filter:drop-shadow(0 11px 10px #0b8c7e21)}
.paper.table{color:#196ef7}
</style>
