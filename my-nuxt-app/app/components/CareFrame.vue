<script setup lang="ts">
import { PRODUCT_SHORT_NAME } from '~/utils/product'
const props=defineProps<{title:string}>()
const page=ref<HTMLElement>()
useHead(()=>({title:props.title+' · '+PRODUCT_SHORT_NAME}))
defineExpose({top(){if(page.value)page.value.scrollTop=0}})
</script>
<template>
  <div class="system-layout care-layout">
    <Sidebar default-active="care" />
    <main class="main-content" ref="page">
      <WorkspaceHeader :title="title" mobile>
        <slot name="header"/>
      </WorkspaceHeader>
      <div class="care-body"><slot/></div>
    </main>
  </div>
</template>
<style scoped>
@media screen and (min-width:1025px){
  .main-content{scroll-padding-top:90px}
}
</style>
