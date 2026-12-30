import {createMetalCurrent} from './metalCurrent'
import {makeBloodFlow} from './bloodFlow'

// A deformable ribbon sampled at a fixed set of x positions. A particle keeps
// its depth on the ribbon as it drifts, so the lights follow the moving folds.
const TAU = Math.PI * 2
const sections = 240
const clamp = (x:number) => Math.max(0,Math.min(1,x))
const bell = (x:number) => Math.exp(-x*x)
const palette = [
  ['#154bd9','#067cc9','#00a7bc','#5968eb','#f2aa63'],
  ['#438fff','#89daff','#62f6ff','#a9baff','#ffd6ac']
]

function makeLight(color:string, rays:boolean) {
  // Prepaint the bloom and its white core. No blur/filter work in the draw loop.
  const sprite=document.createElement('canvas')
  sprite.width=sprite.height=96
  const ctx=sprite.getContext('2d')!
  ctx.translate(48,48)
  const g=ctx.createRadialGradient(0,0,0,0,0,48)
  for(const [p,alpha] of [[0,'ff'],[.075,'f9'],[.14,'a8'],[.26,'50'],[.52,'19'],[1,'00']] as const)
    g.addColorStop(p,color+alpha)
  ctx.fillStyle=g
  ctx.fillRect(-48,-48,96,96)
  if(rays){
    ctx.fillStyle='#ffffffbb'
    ctx.beginPath()
    ctx.moveTo(-48,0)
    ctx.quadraticCurveTo(-2,-1,-1,-8)
    ctx.lineTo(0,-45)
    ctx.quadraticCurveTo(1,-2,7,-1)
    ctx.lineTo(48,0)
    ctx.quadraticCurveTo(2,1,1,8)
    ctx.lineTo(0,45)
    ctx.quadraticCurveTo(-1,2,-7,1)
    ctx.closePath()
    ctx.fill()
  }
  ctx.beginPath()
  ctx.arc(0,0,rays?3.8:4.6,0,TAU)
  ctx.fillStyle='white'
  ctx.fill()
  return sprite
}

export function createExposureRibbon(canvas:HTMLCanvasElement,compact=false) {
  const context=canvas.getContext('2d',{alpha:true})
  if(!context)return
  const c=context
  let width=1,height=1,gradient:CanvasGradient,night=false
  let dots:string[]=[]
  const center=new Float32Array(sections+1)
  const span=new Float32Array(sections+1)
  const curl=new Float32Array(sections+1)
  const metals=compact?undefined:createMetalCurrent(center)
  const blood=compact?undefined:makeBloodFlow({center,span,curl})
  const lights=palette.map(colors=>colors.map(color=>makeLight(color,false)))
  const sparks=palette.map(colors=>colors.map(color=>makeLight(color,true)))
  let seed=32449
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const particles=Array.from({length:compact?1350:11400},(_,i)=>{
    const z=random()*2-1, near=random(), angle=random()*TAU
    // A dense surface, dust further from the surface and rare foreground lights.
    const dust=i%4===0
    return {origin:random(), z, angle, speed:(.005+random()*.011)*(compact&&z<0?-1:1),
      dy:(random()+random()-1)*(dust ? .68 : .085),size:.63+near**4*1.3,
      brightness:.28+random()*.72, light:near>.967, flare:near>.9996,
      warm:random()<.118, dust}
  })
  let echoX=-1,echoY=0,echoTime=-10
  function pulse(u:number,v:number,time:number) {
    echoX=u*width
    echoY=v*height
    echoTime=time
  }
  function setColors(dark:boolean){
    night=dark
    gradient=c.createLinearGradient(0,0,width,0)
    const colors=palette[+night]!
    for(const [p,index] of [[0,1],[.19,0],[.43,2],[.61,1],[.82,3],[1,0]] as const)
      gradient.addColorStop(p,colors[index]!)
    // Use cached solid colours for small dots instead of recalculating a gradient per pixel.
    const strip=document.createElement('canvas')
    strip.width=80;strip.height=1
    const brush=strip.getContext('2d')!
    brush.scale(80/width,1)
    brush.fillStyle=gradient
    brush.fillRect(0,0,width,1)
    const rgba=brush.getImageData(0,0,80,1).data
    dots=Array.from({length:80},(_,i)=>'rgb('+rgba.slice(i*4,i*4+3).join(',')+')')
  }
  function resize(){
    width=canvas.clientWidth||1
    height=canvas.clientHeight||1
    const ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3600000/(width*height)))
    canvas.width=Math.max(1,Math.round(width*ratio))
    canvas.height=Math.max(1,Math.round(height*ratio))
    c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
    setColors(night)
  }
  function paint(time:number,x:number,y:number,pressure:number,dark:boolean,still=false){
    if(dark!==night)setColors(dark)
    const px=x*width,py=y*height
    const radius=compact?78:Math.max(110,Math.min(215,width*.14))
    const age=time-echoTime
    const wave=clamp(1-age/1.65)
    const travel=age*420
    const n=compact?particles.length:Math.min(particles.length,Math.round(6.3*width+1100))
    const scale=compact ? .82:Math.max(.8,Math.min(1.26,width/1450))
    for(let i=0;i<=sections;i++){
      const u=i/sections
      const pos=u*width
      const bend=pressure*bell((pos-px)/radius)
      // A thinner, pulse-shaped fold is reserved for the workbench illustration.
      const path=compact
        ? .51-.082*Math.sin(8*u-time)-.265*bell((u-.558)*32)+.14*bell((u-.603)*28)
        : .493-.135*Math.cos(u*TAU*1.09-.46+Math.sin(time*.56)*.54)
          -.054*Math.sin(u*TAU*2.26+time*.49)
      const h=path*height
      const lift=bend*(Math.max(-height*.134,Math.min(height*.134,(py-h)*.6))-height*.042)
      center[i]=h+lift+(wave?wave*23*bell((Math.abs(pos-echoX)-travel)/55):0)
      span[i]=height*((compact ? .077:.094)*Math.sin(u*TAU*1.65+.41+time*.48)
        +.039*Math.sin(u*TAU*2.55+1.33-time*.64)+.06*bend)
      curl[i]=height*(.052*Math.cos(u*TAU*1.32+time*.53)+.019*Math.sin(u*22+time*.92))
    }
    c.clearRect(0,0,width,height)
    const impulse={px,py,pressure,wave,travel,echoX,echoY}
    blood?.(c,false,time,width,height,night,impulse)
    c.globalCompositeOperation=night?'lighter':'source-over'
    c.strokeStyle=gradient
    // Contours of the sheet remain visible beneath the discrete light field.
    const sheets=compact?14:39
    for(let k=0;k<=sheets;k++){
      const z=2*k/sheets-1
      const s=1-z*z
      const crest=k===0||k===sheets
      c.lineWidth=crest?1.25:.77
      c.globalAlpha=(night ? .56:1)*(crest ? .62:.085+.175*Math.pow(z,4))
      c.beginPath()
      for(let i=0;i<=sections;i++){
        const v=center[i]!+span[i]!*z+curl[i]!*s
        c.lineTo(i*width/sections,v)
      }
      c.stroke()
    }
    const sprites=lights[+night]!,stars=sparks[+night]!
    for(let i=0;i<n;i++){
      const p=particles[i]!
      const u=(p.origin+time*p.speed+1)-Math.floor(p.origin+time*p.speed+1)
      const f=u*sections, j=Math.floor(f), d=f-j
      const z=p.z,s=1-z*z
      const a=center[j]!+span[j]!*z+curl[j]!*s
      const b=center[j+1]!+span[j+1]!*z+curl[j+1]!*s
      let xx=u*width,yy=a+(b-a)*d+p.dy*height
      if(p.dust)yy+=Math.sin(time*1.28+p.angle)*height*.022
      let pull=0,flash=0
      if(pressure>.006){
        const dx=px-xx,dy=py-yy
        const dist2=(dx*dx+dy*dy)/(radius*radius)
        if(dist2<2.6){
          pull=pressure*Math.exp(-dist2*1.75)
          xx+=pull*(dx*.58+dy*.38)
          yy+=pull*(dy*.58-dx*.38)
        }
      }
      if(wave){
        const dx=xx-echoX,dy=yy-echoY,dist=Math.sqrt(dx*dx+dy*dy)
        const drift=(dist-travel)/42
        if(Math.abs(drift)<2.8){
          flash=bell(drift)*wave
          const force=flash*38/(dist+1)
          xx+=dx*force
          yy+=dy*force
        }
      }
      const edge=clamp(Math.min(yy/height-.06,.92-yy/height)*8)
      if(edge<=0)continue
      const glow=1+pull*.66+flash*.85
      const flicker=p.light ? .73+.27*Math.sin(time*(1.6+p.size)+p.angle):1
      const size=p.size*scale*glow*(night?1.14:1)
      c.globalAlpha=clamp(edge*p.brightness*flicker*glow*(p.light?1.22:p.dust ? .83:1.03))
      if(!p.light){
        c.fillStyle=dots[Math.floor(u*80)]!
        c.fillRect(xx-size*.5,yy-size*.5,size,size)
      }else{
        const idx=p.warm?4:u<.34?0:u<.56?2:u<.77?1:3
        const r=Math.min(compact?19:46,size*(p.flare?14:p.dust?9:5.5)*flicker)
        c.drawImage((p.flare?stars:sprites)[idx]!,xx-r,yy-r,2*r,2*r)
      }
    }
    blood?.(c,true,time,width,height,night,impulse)
    // One glint moves along the leading edge. It transfers to the pointer on approach.
    const focus=.55+.123*Math.sin(time*.66)
    const q=Math.round(focus*sections)
    const fx=focus*width*(1-pressure)+px*pressure
    const fy=(center[q]!+span[q]!)*(1-pressure)+py*pressure
    const r=(compact?28:night?88:57)*(.91+.08*Math.sin(time*2.5)+.26*pressure)
    c.globalAlpha=night?1:.82
    c.drawImage(stars[1]!,fx-r,fy-r,r*2,r*2)
    c.globalAlpha=1
    c.globalCompositeOperation='source-over'
    return metals?.paint(c,time,width,height,night,still)
  }
  return {resize,paint,pulse,metals}
}
