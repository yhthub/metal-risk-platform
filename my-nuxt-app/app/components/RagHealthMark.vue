<template>
  <svg viewBox="0 0 68 64" width="68" height="64" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="shade" x1="0" y1="1" x2=".92" y2=".06">
        <stop stop-color="#1d46c7" />
        <stop offset=".52" stop-color="#2768f5" />
        <stop offset="1" stop-color="#70b5ff" />
      </linearGradient>
    </defs>
    <path :fill="'url(#' + shade + ')'" d="M29.9 5.4c.6-2.4 3.9-2.4 4.5 0 4.1 16.1 8.4 20.4 24.5 24.5 2.4.6 2.4 3.9 0 4.5-16.1 4.1-20.4 8.4-24.5 24.5-.6 2.4-3.9 2.4-4.5 0C25.8 42.8 21.5 38.5 5.4 34.4 3 33.8 3 30.5 5.4 29.9 21.5 25.8 25.8 21.5 29.9 5.4Z" />
    <path d="M14 32h10l4-7 6 15 4.5-8H50" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
    <path fill="#649bf9" d="M54.5 3c1.8 6.5 3 7.8 9.5 9.5-6.5 1.8-7.8 3-9.5 9.5-1.8-6.5-3-7.8-9.5-9.5 6.5-1.8 7.8-3 9.5-9.5Z" />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue'
const shade = useId()
</script>
