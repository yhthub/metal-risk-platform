<script setup lang="ts">
const root='ribbon-'+useId().replace(/[^\w-]/g,'')
const refPaint=(n:string)=>'url(#'+root+n+')'
// A continuous folded ribbon. Its contour is decorative and independent of the measurements.
const threads=Array.from({length:64},(_,i)=>{
  const t=i/63,u=1-t
  const start=130+22*Math.sin(Math.PI*t)
  return 'M'+start+' '+(172-37*t)+
    ' C'+(96+23*t)+' '+(162-30*t)+' '+(33+37*t)+' '+(119+2*t)+' '+(36+31*t)+' '+(68+16*t)+
    ' C'+(39+30*t)+' '+(17+53*t)+' '+(91+15*t)+' '+(11+48*t)+' '+(121+1*t)+' '+(54+32*t)+
    ' C'+(153-4*t)+' '+(90+31*t)+' '+(162+14*t)+' '+(135-5*t)+' '+(130+21*t)+' '+(149-46*t)+
    ' C'+(92+8*t)+' '+(163-57*t)+' '+(90+12*t)+' '+(94-10*t)+' '+(120+14*t)+' '+(55+15*t)+
    ' C'+(160+2*t)+' '+(3+40*t)+' '+(211-25*t)+' '+(14+32*t)+' '+(220-19*t)+' '+(57+21*t)+
    ' C'+(234-20*t)+' '+(114-12*t)+' '+(172+4*u)+' '+(154-24*t)+' '+start+' '+(172-37*t)+' Z'
})
</script>
<template>
  <svg viewBox="0 0 260 200" aria-hidden="true" class="pulse-ribbon" fill="none">
    <defs>
      <linearGradient :id="root+'tone'" x1="0" y1=".4" x2="1" y2=".65">
        <stop stop-color="#ff9f7b"/><stop offset=".25" stop-color="#ff446c"/>
        <stop offset=".49" stop-color="#ed3985"/><stop offset=".74" stop-color="#ad69dd"/><stop offset="1" stop-color="#6f69ee"/>
      </linearGradient>
      <linearGradient :id="root+'silk'" x1=".25" y1="0" x2=".8" y2="1">
        <stop stop-color="#ffb180"/><stop offset=".32" stop-color="#ff627e"/>
        <stop offset=".65" stop-color="#dc4d98"/><stop offset="1" stop-color="#8352c9"/>
      </linearGradient>
      <filter :id="root+'blur'" x="-50%" width="200%" y="-50%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
    </defs>
    <g transform="rotate(-10 130 100)">
      <path :d="threads[34]" :stroke="refPaint('tone')" stroke-width="30" opacity=".42" :filter="refPaint('blur')"/>
      <path :d="threads[0]" :fill="refPaint('tone')" fill-opacity=".08" fill-rule="evenodd"/>
      <path v-for="(line,n) in threads" :key="n" :d="line" :stroke="n%3?refPaint('tone'):refPaint('silk')"
        :stroke-width="n===0?1.6:.86" :opacity=".23+.54*Math.pow(Math.sin(n/19+1),2)"/>
      <path v-for="n in [2,21,61]" :key="'light'+n" :d="threads[n]" stroke="white" stroke-width="1.25" opacity=".72"/>
    </g>
  </svg>
</template>
<style scoped>
.pulse-ribbon{display:block;overflow:visible;pointer-events:none}
</style>
