<script setup lang="ts">
const id='pulse-'+useId()
</script>
<template>
  <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <defs>
      <linearGradient :id="id" x1=".12" y1="0" x2=".88" y2="1">
        <stop stop-color="#70bfff"/><stop offset=".47" stop-color="#2678ff"/><stop offset="1" stop-color="#1734d5"/>
      </linearGradient>
    </defs>
    <path fill-rule="evenodd" d="M20 1c5 0 7 1.7 7 6.7V13h5.3C37.2 13 39 15 39 20s-1.8 7-6.7 7H27v5.3c0 5-2 6.7-7 6.7s-7-1.7-7-6.7V27H7.7C2.8 27 1 25 1 20s1.8-7 6.7-7H13V7.7C13 2.7 15 1 20 1Z" :fill="'url(#'+id+')'"/>
    <path fill="#a9faff" opacity=".28" d="M13 13h14L13 27H7.7C2.8 27 1 25 1 20s1.8-7 6.7-7z"/>
    <path d="M6 20h7.2l3.25-6.7L21 27l3.9-9.4 1.65 2.4H34" stroke="#fff" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>
</template>
