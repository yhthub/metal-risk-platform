<script setup lang="ts">
import { elementNames } from '~/utils/knowledgeTypes'

defineProps<{ symbols: string[] }>()
const numbers: Record<string, number> = { Pb: 82, Cd: 48, Hg: 80, As: 33, Cr: 24, Ni: 28, Mn: 25, Se: 34 }

// Project a gently folded shell of points onto the plane. Batch by depth so
// the halo needs only four SVG paths and no per-frame JavaScript.
const shells = ['', '', '', '']
for (let j = 0; j < 28; j++) {
  const latitude = (j / 27 - .5) * Math.PI
  const k = Math.ceil(96 * Math.cos(latitude))
  for (let i = 0; i < k; i++) {
    const a = (i + (j % 2) / 2) * Math.PI * 2 / k
    const r = 84 + 8 * Math.sin(a * 3 + latitude * 3) + 3 * Math.cos(7 * latitude - 2 * a)
    const x = Math.cos(latitude) * Math.cos(a) * r
    const y = Math.sin(latitude) * r
    const z = Math.cos(latitude) * Math.sin(a) * r
    const py = .84 * y - .542 * z
    const depth = .542 * y + .84 * z
    if (Math.hypot(x, py) < 52) continue
    const layer = Math.max(0, Math.min(3, Math.floor(2 + depth / 36)))
    shells[layer] += 'M' + x.toFixed(1) + ' ' + py.toFixed(1) + 'h.01'
  }
}
</script>

<template>
  <div class="element-art" :class="{ pair: symbols.length > 1 }">
    <svg class="shell" viewBox="-112 -112 224 224" fill="none" aria-hidden="true">
      <g stroke-linecap="round">
        <path v-for="(d,i) in shells" :key="i" :d="d" :stroke-width="1 + .21*i" :opacity=".16 + i * .12" stroke="currentColor" />
      </g>
      <g transform="rotate(-28)">
        <ellipse rx="110" ry="45" stroke="#589fff" stroke-width=".8" opacity=".5"/>
        <circle cx="110" r="3.6" fill="#3d84fb" stroke="#fff" stroke-width="1.3"/>
        <circle cx="-100" cy="18.7" r="2.4" fill="#0bb9c5"/>
      </g>
      <g transform="rotate(48)">
        <ellipse rx="98" ry="56" stroke="#2aa3eb" stroke-width=".7" opacity=".34"/>
        <circle cx="93" cy="17.7" r="2.6" fill="#50b9ef" stroke="white"/>
      </g>
    </svg>
    <div class="lens" :key="symbols.join()">
      <div class="surface" />
      <div class="reflection" aria-hidden="true" />
      <div class="mark">
        <span class="atomic-number" :title="'原子序数 ' + symbols.map(s => numbers[s]).join(' / ')">{{ symbols.map(s => numbers[s]).join(' / ') }}</span>
        <strong>{{ symbols.join('·') }}</strong>
        <span class="name">{{ symbols.map(s => elementNames[s]).join('与') }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.element-art, .surface, .shell, .lens, .mark { position:absolute; inset:0; border-radius:50%; }
.element-art { container-type:inline-size; }
.element-art::before {
  content:''; position:absolute; inset:-87%; border-radius:50%;
  background:radial-gradient(circle,#93eaff99 10%,#8fbfff45 35%,#c4eaff1f 56%,transparent 70%);
}
.shell { width:224%; height:224%; inset:-62%; color:var(--shell-color,#2789db); overflow:visible; }
@container (max-width:74px) {
  .shell { width:190%;height:190%;inset:-45%; }
}
.reflection {
  position:absolute; inset:0; border-radius:50%;
  background:radial-gradient(circle at 100% 50%,white 0 1%,var(--reflection-color,#9bedff) 4%,transparent 23%);
  transform:rotate(var(--reflection-angle,0rad)); opacity:.86; mix-blend-mode:screen;
}
.lens {
  background:linear-gradient(135deg,#defcff,#8ec9ff 32%,#6496f8 51%,white 79%,#8cc6ff);
  box-shadow:0 13px 24px -8px #195dd868,0 1px 2px #1567c44a,0 0 0 4px #ffffffaf;
}
.surface {
  inset:1.8%; overflow:hidden;
  background:
    radial-gradient(ellipse 43% 19% at 42% 6%,#ffffff80,transparent 99%),
    radial-gradient(ellipse 34% 21% at 69% 94%,#85faffc9,transparent),
    radial-gradient(ellipse 81% 90% at 19% 4%,#65edff 0%,#47aaff 25%,transparent 60%),
    radial-gradient(circle at 45% 40%,#1666ec,#1147b3 51%,#2687ec 72%,#7ce2ff);
  box-shadow:inset 2px 2px 4px #ffffffae,inset -1px -2px 4px #e3fbffb0,inset -8px -4px 10px #3ad8ff42;
}
.surface::before,.surface::after {
  content:''; position:absolute; border-radius:50%; transform:rotate(-24deg);
}
.surface::before {
  width:120%;height:69%;top:-18%;left:-24%;
  background:linear-gradient(176deg,#fff6,#edffff05 64%,#d9fcff2e);border-bottom:1px solid #d6f9ff47;
}
.surface::after {
  width:108%;height:77%;left:-11%;bottom:7%;border-bottom:1.5px solid #9aefff9c;
  box-shadow:0 2px 9px #44deff8a;
}
.mark {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif; line-height:1.12; color:white;
  text-shadow:0 1px 4px #08439c70;
}
.atomic-number { font-size:max(10px,11.5cqw); font-weight:550; }
.mark strong { font-size:41cqw; line-height:1.08; font-weight:640; letter-spacing:-.05em; margin-right:.05em; }
.name { font-size:max(11px,13cqw); font-weight:540; margin-top:4cqw; }
.pair strong { font-size:25cqw; margin-block:3cqw; }
.pair .name { font-size:max(10px,11.5cqw); }
@media (prefers-reduced-motion:no-preference) {
  .reflection { transition:transform .5s cubic-bezier(.16,.83,.22,1); }
  .lens { animation:emerge .54s cubic-bezier(.18,.84,.32,1.12) both; }
  .shell { animation:orbit 52s linear infinite; }
  @keyframes emerge { from { opacity:.12; transform:scale(.76); } }
  @keyframes orbit { to { transform:rotate(360deg); } }
}
</style>
