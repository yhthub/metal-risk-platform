<template>
  <svg class="sidebar-icon" :data-sidebar-icon="name" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true" focusable="false">
    <g v-if="name === 'desk'">
      <rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18m-12 0v12m3-6h2l1-2 1.4 4 1-2H19"/>
    </g>
    <g v-else-if="name === 'file'">
      <path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M3 10h18m-12 5h6m-3-3v6"/>
    </g>
    <g v-else-if="name === 'library'">
      <rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M8 11h8M8 15h5"/>
    </g>
    <g v-else-if="name === 'intake'">
      <path d="M5 10.5 3.5 15v4a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-4L19 10.5M3.5 15H8l1.5 2h5l1.5-2h4.5"/>
      <path class="accent" d="M12 3.5v9m-3-3 3 3 3-3"/>
    </g>
    <g v-else-if="name === 'organize'">
      <rect x="3.5" y="4" width="17" height="16" rx="1.75"/>
      <path d="M3.5 9h17M9 9v11M12.5 12.5h4.5m-4.5 4h4.5"/>
    </g>
    <g v-else-if="name === 'risk'">
      <path d="M4 4.5v15h16M7.5 15l4-5 3.5 2.5 4-6"/>
      <path d="M16.5 6.5H19V9"/>
    </g>
    <g v-else-if="name === 'causal'">
      <path d="m6 10.5 4.5-4.5m3 0 4.5 4.5m0 3L13.5 18m-3 0L6 13.5"/>
      <circle cx="4.5" cy="12" r="2"/>
      <circle cx="12" cy="4.5" r="2"/>
      <circle cx="12" cy="19.5" r="2"/>
      <circle class="accent" cx="19.5" cy="12" r="2"/>
    </g>
    <g v-else-if="name === 'plan'">
      <rect x="4.5" y="3.5" width="15" height="17" rx="1.75"/>
      <path d="m7.5 8 1 1 2-2m-3 6 1 1 2-2M13 8h3m-3 5h3m-8.5 4h8.5"/>
    </g>
    <g v-else>
      <path d="M6 4.5h12A2.5 2.5 0 0 1 20.5 7v8a2.5 2.5 0 0 1-2.5 2.5h-7.5L6 20v-2.5A2.5 2.5 0 0 1 3.5 15V7A2.5 2.5 0 0 1 6 4.5Z"/>
      <path d="M7.5 9h9m-9 4h6"/>
    </g>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ name: 'desk' | 'file' | 'library' | 'intake' | 'organize' | 'risk' | 'causal' | 'plan' | 'qa' }>()
</script>

<style scoped>
.sidebar-icon {
  box-sizing: border-box;
  display: block;
  flex: none;
  width: 32px;
  height: 32px;
  padding: 4px;
  color: inherit;
}
.accent { stroke: #4e7a7d; }
</style>
