<script setup lang="ts">
import { elementNames } from '~/utils/knowledgeTypes'
import type { Beam } from '~/utils/metalDrift'

const emit=defineEmits<{cut:[key:string];hold:[key:string];release:[]}>()
const links=shallowRef<Beam[]>([])
function place(edges:Beam[]) { links.value=edges }
function position({a,b,length}:Beam) {
  const turn=Math.atan2(b.y-a.y,b.x-a.x)
  return {
    width:Math.max(26,length-54)+'px',
    transform:'translate3d('+(a.x+b.x)/2+'px,'+(a.y+b.y)/2+'px,0) translate(-50%,-50%) rotate('+turn+'rad)'
  }
}
defineExpose({place})
</script>
<template>
  <button v-for="edge in links" :key="edge.key" type="button" class="beam"
    :aria-label="'演示干预，分开'+elementNames[edge.a.token]+'和'+elementNames[edge.b.token]"
    :data-pair="edge.key" :style="position(edge)" title="点击光束，演示阻断与分流"
    @pointerenter="emit('hold',edge.key)" @focus="emit('hold',edge.key)" @pointerleave="emit('release')" @blur="emit('release')"
    @click.stop="emit('cut',edge.key)" @pointermove.stop />
</template>
<style scoped>
.beam{position:absolute;left:0;top:0;height:38px;display:grid;place-items:center;padding:0;border:0;background:transparent;cursor:pointer;border-radius:22px}
.beam::after{content:'';width:29px;aspect-ratio:1;border:1px solid #ffae40;border-radius:50%;opacity:0;box-shadow:0 0 12px #ffb34b88,inset 0 0 12px #ffa24559;scale:.8}
.beam:is(:hover,:focus-visible)::after{opacity:1;scale:1.1}
.beam:focus-visible{outline:2px solid #df861e;outline-offset:1px}
@media(prefers-reduced-motion:no-preference){.beam::after{transition:opacity .18s,scale .22s}}
</style>
