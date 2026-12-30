import { elementNames } from './knowledgeTypes'

// Symbols are links into the existing atlas, not measured concentrations.
export const metalSymbols = Object.keys(elementNames)
export type Marker = {
  token:string; x:number; y:number; vx:number; vy:number; phase:number; heading:number; turn:number
}
export type Beam = { a:Marker; b:Marker; length:number; intensity:number; key:string }
type Shield = {
  x:number; y:number; age:number; members:Marker[]; cut:Beam[]
}
const clamp = (x:number,lo:number,hi:number) => Math.max(lo,Math.min(hi,x))
const speed = (random:()=>number) => (random()<.5 ? -1 : 1)*(.59+random()*.64)

// Physics and hit testing use CSS pixels. Bindings depend solely on distance.
// A click only affects the local cluster, leaving other beams interactive.
export function createDrift(center:Float32Array, random = Math.random) {
  let points:Marker[] = [], beams:Beam[] = [], shields:Shield[] = []
  let width=0, height=0, time=0, still=false
  const pins=new Set<string>()
  let margin=0, top=0, bottom=0, gap=0, reach=0
  let lastGroup:string[]=[]
  let before:Marker[] | undefined
  function current(x:number) {
    const k=clamp(x/width,0,1)*(center.length-1)
    const j=Math.min(center.length-2,Math.floor(k))
    return center[j]!+(center[j+1]!-center[j]!)*(k-j)
  }
  function resize(w:number,h:number) {
    const count = Math.min(metalSymbols.length, w>=1060?8:w>=770?6:w>=530?5:4)
    const narrow=w<780
    const oldW=width, oldH=height
    width=w; height=h
    margin= Math.min(w*.14,(narrow ? .04 : .015)*w + (narrow ? 28 : 43))
    top=Math.max(h*.315,h*(narrow ? .14 : .23)+(narrow ? 49 : 58))
    bottom=Math.max(top+20,Math.min(h*.75,h-(narrow ? 75 : 100)))
    const spacing=(w-2*margin)/(count-1)
    gap=Math.min(narrow ? 75 : 104,spacing*.91)
    reach=Math.min(345,Math.max(gap+30,spacing*1.06))
    if(points.length===count) {
      for (const p of [...points,...shields,...(before||[])]) {
        p.x*=w/oldW; p.y*=h/oldH
      }
      return
    }
    const order=[...metalSymbols]
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1))
      ;[order[i],order[j]]=[order[j]!,order[i]!]
    }
    const offset=random()*Math.PI*2
    points=order.slice(0,count).map((token,i)=>{
      const x=margin+spacing*(i+.16*Math.cos(offset+i*2.1)+.13*(random()-.5))
      const phase=random()*Math.PI*2
      const heading=speed(random)
      return {token,x,y:current(x)+h*.12*Math.cos(phase),vx:heading*38,vy:0,
        phase,heading,turn:time+1.4+random()*4.4}
    })
    before=undefined; shields=[]; lastGroup=[]; pins.clear()
  }
  function confine(p:Marker) {
    if(p.x<margin || p.x>width-margin) {
      const sign=p.x<margin?1:-1
      p.x=clamp(p.x,margin,width-margin)
      p.heading=sign*Math.abs(p.heading)
      p.vx=sign*Math.abs(p.vx)*.64
    }
    if(p.y<top || p.y>bottom) {
      p.y=clamp(p.y,top,bottom)
      p.vy*=-.55
    }
  }
  function clearSpace(){
    // Resolve overlaps symmetrically and keep the centres available for clicking.
    for(let pass=0;pass<5;pass++){
      for(let i=0;i<points.length;i++){
        const a=points[i]!
        for(const b of points.slice(i+1)){
          const dx=b.x-a.x, dy=b.y-a.y, dist=Math.hypot(dx,dy)||.001
          if(dist>=gap)continue
          const nx=dx/dist, ny=dy/dist, step=(gap-dist)*.51
          const left=pins.has(a.token),right=pins.has(b.token)
          if(!left){ a.x-=nx*step*(right?2:1); a.y-=ny*step*(right?2:1) }
          if(!right){ b.x+=nx*step*(left?2:1); b.y+=ny*step*(left?2:1) }
          const impulse=Math.max(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.88
          a.vx-=impulse*nx; a.vy-=impulse*ny
          b.vx+=impulse*nx; b.vy+=impulse*ny
        }
      }
      for(const p of points)confine(p)
    }
  }
  function step(dt:number) {
    time+=dt
    for(const s of shields)s.age+=dt
    shields=shields.filter(s=>s.age<3.6)
    const rate=Math.min(width/20,69)
    for (const p of points){
      if(pins.has(p.token))continue
      if(time>=p.turn){
        p.turn=time+1.65+random()*4.3
        p.heading=speed(random)
      }
      const bias=clamp((p.x/width-.5)*2,-1,1)
      const wave=Math.sin(p.phase+time*1.13)*.33+Math.cos(p.phase*.5+time*.73)*.21
      const target=rate*(p.heading+wave-bias*.24)
      const lane=.61*current(p.x)+.39*(top+bottom)*.5
        +(bottom-top)*(.35*Math.sin(time*.85+p.phase)+.18*Math.sin(time*1.54-p.phase))
      p.vx+=(target-p.vx)*(1-Math.exp(-dt*1.45))
      p.vy+=(clamp(lane,top,bottom)-p.y)*dt*4.7
      p.vy*=Math.exp(-dt*2.5)
      p.x+=dt*p.vx; p.y+=dt*p.vy
    }
    for(const s of shields){
      const ramp=1-(1-clamp(s.age/.82,0,1))**3
      const strength=clamp((3.6-s.age)/1.55,0,1)
      const radius=Math.min(reach*.86,Math.max(gap*.98,width*.106))
      for(const p of points){
        if(pins.has(p.token))continue
        const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy)||.1
        const r=s.members.includes(p)?radius:gap*.73
        const push=Math.max(0,r*ramp*strength-d)
        p.x+=dx*push/d; p.y+=dy*push/d
      }
    }
    clearSpace()
  }
  function link(){
    beams=[]
    for(let i=0;i<points.length;i++){
      const a=points[i]!
      for(const b of points.slice(i+1)){
        const length=Math.hypot(b.x-a.x,b.y-a.y)
        if(length>=reach || shields.some(s=>s.members.includes(a)||s.members.includes(b)))continue
        // Never draw a bridge underneath an intervening symbol.
        if(points.some(p=>{
          if(p===a||p===b)return false
          const f=((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/(length*length)
          return f>0 && f<1 && Math.hypot(p.x-a.x-f*(b.x-a.x),p.y-a.y-f*(b.y-a.y)) < gap*.64
        }))continue
        const intensity=.6+.4*clamp((reach-length)/(reach-gap),0,1)
        beams.push({a,b,length,intensity,key:a.token+'-'+b.token})
      }
    }
  }
  function intercept(key?:string) {
    pins.clear()
    if(still && before && !key){
      points=before; before=undefined; shields=[]; lastGroup=[]
      link()
      return
    }
    let chosen=key ? beams.find(e=>e.key===key) : beams.reduce<Beam|undefined>(
      (best,e)=>!best||e.length<best.length?e:best,undefined)
    if(!chosen && key)return
    // When no connections are visible the keyboard action can still demonstrate
    // separation of the nearest two markers without drawing a false connection.
    if(!chosen){
      for(let i=0;i<points.length;i++){
        const a=points[i]!
        for(const b of points.slice(i+1)){
          const length=Math.hypot(b.x-a.x,b.y-a.y)
          if(!chosen||length<chosen.length)chosen={a,b,length,intensity:0,key:''}
        }
      }
    }
    if(!chosen)return
    const {a,b}=chosen
    const x=(a.x+b.x)*.5,y=(a.y+b.y)*.5
    const members=[a,b,...points.filter(p=>p!==a&&p!==b&&
      Math.hypot(p.x-x,p.y-y)<reach*.86 &&
      beams.some(e=>(e.a===p||e.b===p)&&[a,b].some(m=>e.a===m||e.b===m)))]
    before=points.map(p=>({...p}))
    lastGroup=members.map(p=>p.token)
    const cut=beams.filter(e=>members.includes(e.a)||members.includes(e.b))
    shields=shields.filter(s=>!s.members.some(p=>members.includes(p)))
    shields.push({x,y,age:0,members,cut})
    members.forEach((p,i)=>{
      const dx=p.x-x, dy=p.y-y, d=Math.hypot(dx,dy)||1
      const impulse=Math.min(330,Math.max(150,width*.21))
      const sign=dx>=0?1:-1
      p.heading=sign*(.65+random()*.5)
      p.turn=time+1.9+random()
      p.vx=dx/d*impulse
      p.vy=dy/d*impulse*.76+(i%2===0?-1:1)*impulse*.28
    })
    if(still){
      for(let i=0;i<32;i++)step(.026)
    }
    link()
  }
  function advance(w:number,h:number,now:number,paused:boolean){
    still=paused
    const resized=w!==width||h!==height
    if(resized){resize(w,h);clearSpace()}
    if(!still && now>0)step(now)
    link()
    return {points,beams,shields,lastGroup,current}
  }
  function hold(key?:string){
    pins.clear()
    for(const token of key?.split('-')||[]){
      if(!shields.some(s=>s.age<.82 && s.members.some(p=>p.token===token)))pins.add(token)
    }
  }
  return {advance,intercept,hold}
}
