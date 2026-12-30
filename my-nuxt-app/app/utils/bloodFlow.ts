// A biconcave disc, drawn from its surface profile at different viewing angles.
// Each axial slice projects to a strip. Keep the nearest surface where it folds
// over itself. The small atlas is shared across frames, independent of the theme.
const frames=72
const atlas=new Map<number,HTMLCanvasElement>()
const TAU=Math.PI*2

function cellView(index:number,near:boolean){
  const key=near?index:index+128
  const cached=atlas.get(key)
  if(cached)return cached
  const side=near?136:64
  const radius=side*.476
  const sprite=document.createElement('canvas')
  sprite.width=sprite.height=side
  const ctx=sprite.getContext('2d')!
  const pixels=ctx.createImageData(side,side)
  const rgba=pixels.data
  const tilt=index*Math.PI/(2*frames)
  const cos=Math.cos(tilt),sin=Math.sin(tilt)
  const depth=new Float32Array(side)
  const steps=side
  const ordinate=Array.from({length:steps+1},(_,i)=>Math.sin(i/steps*TAU))
  const height=Array.from({length:steps+1},(_,i)=>Math.cos(i/steps*TAU))
  for(let ix=0;ix<side;ix++){
    const x=(ix+.5-side/2)/radius
    if(Math.abs(x)>=1)continue
    const extent=Math.sqrt(1-x*x)
    depth.fill(-2)
    let lastY=0,lastZ=0,lastNy=0,lastNz=0,lastNx=0,lastR=0
    for(let i=0;i<=steps;i++){
      const v=extent*ordinate[i]!,w=extent*height[i]!
      const r=x*x+v*v
      // Rounded rim, thinner central membrane, smooth continuous side wall.
      const half=.106+.985*r-.56*r*r
      const rise=half-2*(1-r)*(.985-1.12*r)
      const sy=(v*cos-w*half*sin)*radius+side/2
      const sz=v*sin+w*half*cos
      const nx=x*rise, ny=v*rise*cos-w*sin, nz=v*rise*sin+w*cos
      if(i&&sy>lastY){
        for(let iy=Math.ceil(lastY-.5);iy<sy-.5;iy++){
          const f=(iy+.5-lastY)/(sy-lastY)
          const z=lastZ+(sz-lastZ)*f
          if(iy<0||iy>=side||z<depth[iy]!)continue
          depth[iy]=z
          const a=lastNx+(nx-lastNx)*f,b=lastNy+(ny-lastNy)*f,c=lastNz+(nz-lastNz)*f
          const inv=1/Math.sqrt(a*a+b*b+c*c+1e-8)
          const facing=Math.max(0,c*inv)
          const diffuse=Math.max(0,(-a*.38-b*.73+c*.57)*inv)
          const highlight=Math.max(0,(-a*.22-b*.39+c*.894)*inv)
          const inset=(1-lastR-(r-lastR)*f)**6
          const rim=(1-facing)**2
          const gloss=highlight**4
          const shine=gloss*gloss*gloss
          const glint=shine*(.21+shine**6*.28)
          const light=diffuse*.74+facing*.26
          // Blue scattered light catches the shaded edge of the membrane.
          const cool=rim*(1-diffuse)
          const k=(ix+iy*side)*4
          rgba[k]=122+145*light+rim*93+glint*142-inset*24
          rgba[k+1]=9+54*light+rim*124+cool*48+glint*172+inset*7
          rgba[k+2]=49+39*light+rim*119+cool*128+glint*159+inset*15
          rgba[k+3]=Math.min(255,128+facing*880)
        }
      }
      lastY=sy;lastZ=sz;lastNx=nx;lastNy=ny;lastNz=nz;lastR=r
    }
  }
  ctx.putImageData(pixels,0,0)
  atlas.set(key,sprite)
  return sprite
}

type Stream={
  center:Float32Array;span:Float32Array;curl:Float32Array
}
type Interaction={px:number;py:number;pressure:number;wave:number;travel:number;echoX:number;echoY:number}

// Use one clock for the ribbon, cells and pointer disturbance. Farther cells
// move more slowly and appear smaller and softer in the optical section.
export function makeBloodFlow(stream:Stream){
  const haze=document.createElement('canvas')
  haze.width=haze.height=80
  const brush=haze.getContext('2d')!
  const light=brush.createRadialGradient(40,40,0,40,40,40)
  light.addColorStop(0,'#ef6075b0')
  light.addColorStop(.4,'#ef50754a')
  light.addColorStop(.72,'#f561840e')
  light.addColorStop(1,'#fc789300')
  brush.fillStyle=light
  brush.fillRect(0,0,80,80)
  let seed=7357
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const layers=[22,12,6].map((count,layer)=>Array.from({length:count},(_,i)=>({
    origin:(i+.11+random()*.78)/count,
    phase:random()*TAU,
    bank:(i%2===0?-1:1)*(.33+random()*.65),
    offset:(i%2===0?-1:1)*(.026+random()*.116),
    scale:[.21,.44,.86][layer]!*(.58+.72*random()),
    tilt:.4+random()*.68, roll:(random()-.5)*1.75
  })))
  function draw(c:CanvasRenderingContext2D,front:boolean,time:number,width:number,height:number,night:boolean,input:Interaction){
    const {center,span,curl}=stream
    const {px,py,pressure,wave,travel,echoX,echoY}=input
    const small=width<740
    const unit=Math.min(101,width*.047,height*.198)
    const size=small?Math.max(34,unit):unit
    const k=center.length-1
    const flowTime=time+.034*Math.sin(time*4.15)
    c.save()
    c.globalCompositeOperation='source-over'
    for(let layer=front?2:0;layer<(front?3:2);layer++){
      const cells=layers[layer]!
      const count=small?Math.ceil(cells.length*.52):cells.length
      const velocity=(.012+.008*layer)*(small?1.35:1)
      const alpha=layer===2 ? .92:layer===1 ? .53:.24
      for(let i=0;i<count;i++){
        const cell=cells[i]!
        const u=((cell.origin*cells.length/count+velocity*flowTime+.003*Math.sin(time*1.5+cell.phase))%1)
        const sample=u*k,j=Math.floor(sample),f=sample-j
        const bank=cell.bank*.85+.12*Math.sin(time*.58+cell.phase)
        const u0=center[j]!+bank*span[j]!+(1-bank*bank)*curl[j]!
        const u1=center[j+1]!+bank*span[j+1]!+(1-bank*bank)*curl[j+1]!
        let xx=u*width
        let yy=u0+(u1-u0)*f+height*(cell.offset+.032*Math.sin(time*.88+cell.phase))
        const dx=xx-px,dy=yy-py
        const proximity=pressure*Math.exp(-(dx*dx+dy*dy)/(size*size*2.1))
        xx+=dx*proximity*.35
        yy+=dy*proximity*.6
        if(wave>0){
          const distance=Math.hypot(xx-echoX,yy-echoY)
          const impulse=wave*24*Math.exp(-(((distance-travel)/54)**2))/(distance+1)
          xx+=(xx-echoX)*impulse
          yy+=(yy-echoY)*impulse
        }
        const fade=Math.max(0,Math.min(1,u*27,(1-u)*27,(yy/height-.093)*13,(.855-yy/height)*14))
        if(!fade)continue
        const pitch=cell.tilt+.37*Math.sin(time*.58+cell.phase)+proximity*.27
        const roll=cell.roll+.52*Math.sin(time*.42+cell.phase)+.45*Math.atan((u1-u0)*k/width)
        const diameter=size*cell.scale*(1+.086*Math.cos(time*.58+cell.phase)+.14*proximity)
        const step=layer===0?6:layer===1?2:1
        const view=cellView(step*Math.round(pitch*frames*2/(Math.PI*step)),front)
        c.save()
        c.translate(xx,yy)
        if(front){
          const r=diameter*1.12
          c.globalAlpha=fade*(night ? .48:.33)
          c.drawImage(haze,-r,-r+diameter*.08,2*r,2*r)
        }
        c.rotate(roll)
        c.globalAlpha=fade*alpha*(night&&layer===0 ? .84:1)
        c.drawImage(view,-diameter/2,-diameter/2,diameter,diameter)
        c.restore()
      }
    }
    c.restore()
  }
  return draw
}
