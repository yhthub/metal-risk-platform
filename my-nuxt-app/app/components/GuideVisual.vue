<script setup lang="ts">
defineProps<{ kind: 'analysis' | 'cleaning' | 'library' }>()
const id = 'guide-' + useId()
const paint = (key:string) => 'url(#' + id + key + ')'
</script>

<template>
  <div class="guide-art" :class="kind" aria-hidden="true">
    <svg viewBox="0 0 232 164" fill="none">
      <defs>
        <linearGradient :id="id+'core'" x1=".2" y1="0" x2=".7" y2="1">
          <stop stop-color="var(--light)"/><stop offset=".6" stop-color="var(--base)"/><stop offset="1" stop-color="var(--deep)"/>
        </linearGradient>
        <linearGradient :id="id+'glass'" x1="0" y1="0" x2=".85" y2="1">
          <stop stop-color="white"/><stop offset=".52" stop-color="var(--veil)"/><stop offset="1" stop-color="var(--light)" stop-opacity=".76"/>
        </linearGradient>
        <linearGradient :id="id+'edge'" x1=".3" y1="0" x2="1" y2=".94">
          <stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity=".35"/>
        </linearGradient>
        <radialGradient :id="id+'orb'" cx=".29" cy=".21" r=".82">
          <stop stop-color="white"/><stop offset=".3" stop-color="var(--light)"/><stop offset=".82" stop-color="var(--base)"/><stop offset="1" stop-color="var(--deep)"/>
        </radialGradient>
      </defs>
      <g v-if="kind==='analysis'" class="artwork">
        <g transform="translate(115,106) scale(1 .4) rotate(45)">
          <rect x="-58" y="-53" width="116" height="116" rx="20" :fill="paint('core')"/>
          <rect x="-67" y="-62" width="116" height="116" rx="20" :fill="paint('glass')" stroke="white" stroke-width="2.5"/>
        </g>
        <g v-for="(v,i) in [36,59,84]" :key="i" :transform="'translate('+(70+i*34)+','+(113-v)+')'">
          <g class="bar" :style="{'--delay':i*65+'ms'}">
            <rect width="22" :height="v" rx="7" :fill="paint('core')" :opacity=".62+i*.19"/>
            <rect x=".6" y=".7" width="20.8" :height="v-1" rx="6.4" :stroke="paint('edge')" stroke-width="1.4"/>
            <rect x="2" y="2" width="18" height="7" rx="3.5" fill="white" opacity=".3"/>
          </g>
        </g>
        <g class="front">
          <path class="trace" pathLength="1" d="M56 94 88 75 117 84 169 42" stroke="#fafcff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle v-for="([x,y],i) in [[56,94],[88,75],[117,84],[169,42]]" :key="i" :cx="x" :cy="y" :r="i===3?8:5.5" fill="#3cb9f8" stroke="white" stroke-width="3"/>
        </g>
      </g>
      <g v-else-if="kind==='cleaning'" class="artwork">
        <rect x="60" y="29" width="89" height="106" rx="15" :fill="paint('core')" transform="rotate(-13 106 84)"/>
        <g transform="rotate(7 124 76)">
          <rect x="80" y="20" width="87" height="109" rx="14" :fill="paint('glass')" :stroke="paint('edge')" stroke-width="2"/>
          <rect x="92" y="34" width="34" height="5" rx="2.5" fill="var(--base)"/>
          <rect x="92" y="49" width="63" height="65" rx="6" fill="white" fill-opacity=".88"/>
          <path d="M92 61v-6q0-6 6-6h51q6 0 6 6v6Z" :fill="paint('core')"/>
          <path d="M92 74h63M92 87h63M92 100h63M112 61v53M134 61v53" stroke="var(--light)" stroke-width="1.4"/>
        </g>
        <g class="front">
          <circle cx="164" cy="108" r="23" :fill="paint('core')" :stroke="paint('edge')" stroke-width="2"/>
          <path class="trace" pathLength="1" d="m154 108 7 7 13-15" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
      </g>
      <g v-else class="artwork">
        <g transform="rotate(-9 103 74)">
          <path d="M75 32h58q24 0 24 24v28q0 24-24 24H98l-22 14q-6 4-6-2v-13Q51 104 51 84V56q0-24 24-24Z" :fill="paint('core')" :stroke="paint('edge')" stroke-width="1.6"/>
          <path d="M73 69h13l6-13 9 27 8-19 5 5h15" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <g class="front">
          <path d="M131 77h36q18 0 18 18v14q0 13-12 17v11q0 5-5 2l-19-12h-18q-18 0-18-18V95q0-18 18-18Z" :fill="paint('glass')" :stroke="paint('edge')" stroke-width="1.8"/>
          <circle v-for="n in 3" :key="n" :cx="121+n*14" cy="102" r="4" :fill="paint('core')" :style="{'--delay':n*85+'ms'}"/>
          <path class="spark" d="M169 19q2 15 16 17-14 1-16 17-2-16-16-17 14-2 16-17Z" :fill="paint('orb')"/>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.guide-art { --base:#3372fb; --deep:#1550d8; --veil:#ddedff; --light:#89d4ff; }
.cleaning { --base:#0db7a1; --deep:#008374; --veil:#dbfbf3; --light:#82e3d9; }
.library { --base:#556cf5; --deep:#3c42d3; --veil:#eaeeff; --light:#9bb6ff; }
svg { width:100%;height:100%;display:block;overflow:visible; }
.artwork { filter:drop-shadow(0 10px 10px color-mix(in srgb,var(--deep) 14%,transparent)); }
.front { filter:drop-shadow(0 5px 4px color-mix(in srgb,var(--deep) 22%,transparent)); }
@media(prefers-reduced-motion:no-preference){
 .artwork,.front,.bar,.spark{transition:transform .46s cubic-bezier(.2,.75,.25,1);transform-box:fill-box;transform-origin:center}
 .bar{transform-origin:center bottom}
 a:is(:hover,:focus-visible) .artwork{transform:translateY(-3px)}
 a:is(:hover,:focus-visible) .bar{transform:scaleY(1.12);transition-delay:var(--delay)}
 a:is(:hover,:focus-visible) .analysis .front{transform:translateY(-5px)}
 a:is(:hover,:focus-visible) .cleaning .front{transform:translate(4px,-3px) scale(1.09)}
 a:is(:hover,:focus-visible) .trace{stroke-dasharray:1;animation:trace .48s .08s cubic-bezier(.26,.67,.29,1) backwards}
 a:is(:hover,:focus-visible) .library .front{transform:translate(4px,4px)}
 a:is(:hover,:focus-visible) .library circle{animation:reply .45s var(--delay) ease-in-out}
 a:is(:hover,:focus-visible) .spark{transform:translateY(-5px) rotate(45deg)}
}
@keyframes trace{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes reply{50%{transform:translateY(-6px)}}
</style>
