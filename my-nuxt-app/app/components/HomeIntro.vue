<script setup lang="ts">
import {PRODUCT_NAME} from '~/utils/product'
import {ArrowRight} from '@element-plus/icons-vue'
import type {SkyMode} from '~/composables/useSkySchedule'
defineEmits<{replay:[];sky:[value:SkyMode]}>()
defineProps<{night:boolean;mode:SkyMode}>()
</script>
<template>
  <section class="intro" :class="{night}">
    <div class="statement">
      <h1 :aria-label="PRODUCT_NAME"><span>面向职业金属复合暴露的</span><span>智能干预推荐与决策支持系统</span></h1>
      <p>从暴露数据到干预方案，<wbr/>持续跟踪个人与群体的健康变化。</p>
      <div class="links">
        <NuxtLink to="/workbench" class="open">进入工作台 <el-icon><ArrowRight/></el-icon></NuxtLink>
        <NuxtLink to="/plan/hypertension">查看高血压专项 <el-icon><ArrowRight/></el-icon></NuxtLink>
      </div>
    </div>
    <ExposureTide :night="night" :mode="mode" @sky="$emit('sky',$event)"/>
    <button type="button" class="demo" @click="$emit('replay')">
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="8.3" stroke="currentColor" stroke-width="1.35"/>
        <path d="M8 6.9a.5.5 0 0 1 .76-.43l5.13 3.1a.5.5 0 0 1 0 .86l-5.13 3.1A.5.5 0 0 1 8 13.1Z" fill="currentColor"/>
      </svg>
      回放 12 周随访
    </button>
  </section>
</template>
<style scoped>
.intro{isolation:isolate;position:relative;display:grid;justify-items:center;align-items:start;min-height:clamp(710px,100svh,1340px);box-sizing:border-box;text-align:center;overflow:hidden;background:linear-gradient(180deg,#fff 5%,#fcfdff 27%,#f7faff 72%,#fff);padding:clamp(125px,15svh,190px) 16px 0}
.statement{position:relative;z-index:1;pointer-events:none}
.links a{pointer-events:auto}
.intro::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 70% 51% at 53% 67%,#092650,#031127 58%,#020711 99%);opacity:0}
.intro.night::before{opacity:1}
.night h1{color:#f8fbff}
.night h1 span+span{background-image:linear-gradient(103deg,#c0d8ff,#f2fbff 50%,#81dfff)}
.night p{color:#c3d2ea}
.night .links a,.night .demo{color:#d9ebff}
.night .links a.open{color:#07254b;background:#f0f8ff;box-shadow:0 0 30px #377fff45}
.night .links a.open:hover{background:#fff}
.night .demo:is(:hover,:focus-visible){background:#ffffff1c;color:#fff}
@media(prefers-reduced-motion:no-preference){
  .intro::before{transition:opacity .48s}
  h1,p{transition:color .4s}
}
.demo{position:absolute;bottom:25px;display:flex;align-items:center;gap:7px;padding:9px 14px;color:#425a83;border-radius:24px;font:inherit;font-size:14px;line-height:1.35;cursor:pointer}
.demo:is(:hover,:focus-visible){background:#eef5ff;color:#155ad0}
.demo:focus-visible{outline:2px solid #4379dd;outline-offset:2px}
@media(prefers-reduced-motion:no-preference){
  .demo{animation:rise .55s .42s backwards;transition:background .24s,color .24s,scale .22s}
  .demo svg{transition:scale .26s cubic-bezier(.22,.85,.29,1.45)}
  .demo:is(:hover,:focus-visible) svg{scale:1.15}
  .demo:active{scale:.96}
}
h1{font-size:clamp(40px,min(4.25vw,7.4svh),78px);line-height:1.25;letter-spacing:-.046em;font-weight:700;color:#17191f;margin:0}
h1 span{display:block}
h1 span+span{margin-top:8px;font-size:1.09em;line-height:1.32;color:#1658ed;background:linear-gradient(105deg,#1145c5 1%,#206cff 30%,#218bde 62%,#036fa1 100%);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent}
p{font-size:clamp(17px,1.42vw,24px);font-weight:450;color:#58616e;line-height:1.8;letter-spacing:.02em;margin:23px 0 0}
.links{margin-top:32px;display:flex;gap:28px;align-items:center;justify-content:center}
.links a{display:inline-flex;align-items:center;justify-content:center;gap:7px;color:#1457cf;font-weight:550;font-size:16px;line-height:1.4;position:relative}
.links a.open{background:#165fea;color:white;border-radius:30px;padding:14px 23px 14px 27px;box-shadow:0 5px 17px -7px #3776f8a3,inset 0 1px 1px #a8c7ff6e}
.links a.open:is(:hover,:focus-visible){background:#1968f8;box-shadow:0 11px 24px -10px #2356cf88}
.links a:not(.open)::after{content:"";position:absolute;left:0;right:23px;bottom:-3px;background:currentColor;height:1px;transform:scaleX(0);transform-origin:left}
.links a:not(.open):is(:hover,:focus-visible)::after{transform:scaleX(1)}
.links .el-icon{font-size:16px}
@media (prefers-reduced-motion:no-preference){
  h1 span,p,.links{animation:rise .54s cubic-bezier(.21,.72,.22,1) backwards}
  h1 span+span{animation-delay:75ms}
  p{animation-delay:145ms}
  .links{animation-delay:210ms}
  .statement:focus-within .links{animation:none}
  .links a,.links .el-icon,.links a::after{transition:transform .28s cubic-bezier(.2,.72,.15,1),box-shadow .24s,background-color .24s}
  .links a.open:is(:hover,:focus-visible){transform:translateY(-2px)}
  .links a:is(:hover,:focus-visible) .el-icon{transform:translateX(4px)}
  .links a.open:active{transform:scale(.965);box-shadow:0 2px 8px -4px #165fea77;transition-duration:85ms}
}
@keyframes rise{from{opacity:0;transform:translateY(15px)}}
@media (min-width:1200px) and (min-aspect-ratio:2/1){
  h1{font-size:clamp(51px,min(4.25vw,7.4svh),78px)}
  p{font-size:clamp(17px,2.55svh,24px);margin-top:18px}
  .links{margin-top:24px}
}
@media (max-height:800px) and (min-width:851px){.intro{padding-top:110px}h1{font-size:min(4.25vw,55px)}.links{margin-top:23px}p{margin-top:15px}}
@media (max-width:850px){.intro{padding-top:clamp(112px,15svh,152px);min-height:clamp(710px,92svh,880px)}h1{font-size:5.9vw}}
@media(max-width:720px){.demo{bottom:13px}}
@media (max-width:600px){
 .demo{bottom:13px;font-size:13px;padding-inline:6px}
 .intro{min-height:clamp(592px,83svh,690px);padding-top:clamp(102px,16svh,145px)}
 h1{font-size:min(7.15vw,36px);letter-spacing:-.04em;line-height:1.36}
 h1 span+span{margin-top:2px;font-size:1.01em}
 p{font-size:16px;line-height:1.75;max-width:17em;text-wrap:balance;margin:21px auto 0}
 .links{gap:16px;margin-top:26px}
 .links a{font-size:14px;gap:4px}.links a.open{padding:13px 17px}
}
@media(max-width:440px){.demo{left:55%;transform:translateX(-50%);white-space:nowrap;font-size:12px;gap:4px}}
@media(max-width:355px){h1{font-size:6.85vw}.links{gap:10px}.links a{font-size:13px}.links a.open{padding-inline:12px}p{font-size:14px}}
@media(forced-colors:active){h1 span{-webkit-text-fill-color:CanvasText}}
</style>
