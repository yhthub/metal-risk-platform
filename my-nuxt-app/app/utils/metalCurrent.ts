import { createDrift, type Beam, type Marker } from './metalDrift'

const tau = Math.PI * 2
const mix = (a: number, b: number, f: number) => a + (b - a) * f
const clamp = (v: number) => Math.min(1, Math.max(0, v))
function smooth(x: number) {
  const t = clamp(x)
  return t*t*(3-2*t)
}

export function createMetalCurrent(center: Float32Array) {
  const drift=createDrift(center)
  const shield = new Path2D('M0 -23 C7 -18 15 -16 20 -16 V-3 C20 11 13 19 0 25 C-13 19 -20 11 -20 -3 V-16 C-14 -16 -7 -18 0 -23Z')
  const check = new Path2D('M-9 0 L-2 7 L10 -6')
  let last=0
  function paint(c: CanvasRenderingContext2D, t: number, w: number, h: number, night: boolean, still: boolean) {
    const {points,beams,shields,lastGroup,current}=drift.advance(w,h,Math.max(0,t-last),still)
    last=t
    const small=w<780
    const size=Math.max(.64,Math.min(1.14,w/1300+.24,h/390))
    c.save()
    c.globalCompositeOperation = 'source-over'
    c.lineCap = 'round'
    c.lineJoin = 'round'
    function halo(x: number, y: number, r: number, color: string, opacity: number) {
      const g = c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,color)
      g.addColorStop(.34,color+'66')
      g.addColorStop(1,color+'00')
      c.globalAlpha = opacity
      c.fillStyle = g
      c.fillRect(x-r,y-r,2*r,2*r)
    }
    function bead(x: number, y: number, r: number, color: string, opacity: number) {
      c.globalAlpha = opacity
      c.fillStyle = color
      c.beginPath()
      c.arc(x,y,r,0,tau)
      c.fill()
    }

    const amber = night ? '#ffc060' : '#ea7816'
    const aqua = night ? '#53ffe9' : '#02989d'
    // Reflective flecks pick up each marker's colour as the current passes it.
    for (const p of points) {
      const tint = ['Cd','Se','Ni'].includes(p.token) ? (night ? '#68e7fa' : '#178f9e') : (night ? '#91caff' : '#3a74df')
      for (let i=0;i<9;i++) {
        const f = (t*.42+i*.618)%1
        const a = i*2.4+t*1.25
        const x = p.x - (1-f)*(small ? 66 : 132)*size + Math.cos(a)*14*size
        const y = p.y + Math.sin(a)*(22+20*f)*size + (1-f)*.45*(current(x)-current(p.x))
        const r = (1.9+1.35*Math.cos(i*3.6))*size
        const alpha = Math.sin(f*Math.PI)*.88
        bead(x,y,r,tint,alpha)
        bead(x-r*.28,y-r*.28,r*.5,'#ffffff',alpha)
      }
    }
    // Two counter-propagating streams of light retract from the centre on impact.
    function bridge(edge:Beam,cut=0) {
      const {a,b}=edge, cx=(a.x+b.x)/2, cy=(a.y+b.y)/2
      const intensity = (1-cut)*(.9+.1*Math.sin(4*t))*edge.intensity
      for (const mark of [a,b]) {
        const dx = mark.x-cx, dy = mark.y-cy
        for (const side of [-1,1]) {
          const length=Math.hypot(dx,dy)||1
          const wave=(f:number)=>side*Math.sin(Math.PI*f)*(4+1.8*Math.sin(t*3.2+f*4))*size
          const lineX=(f:number)=>cx+dx*f-wave(f)*dy/length
          const lineY=(f:number)=>cy+dy*f+wave(f)*dx/length
          c.beginPath()
          for (let i=0;i<=32;i++) {
            const f = mix(cut,1,i/32)
            c.lineTo(lineX(f),lineY(f))
          }
          c.strokeStyle = amber
          c.lineWidth = 4
          c.globalAlpha = intensity*.11
          c.stroke()
          c.lineWidth = 1.25
          c.globalAlpha = intensity*.82
          c.stroke()
          for (let i=0;i<2;i++) {
            const f = 1-((t*.67+i/2+(side>0 ? .19 : 0))%1)
            if (f < cut) continue
            const x = lineX(f), y = lineY(f)
            halo(x,y,9*size,amber,intensity*.84)
            bead(x,y,1.75*size,night ? '#fff5df' : amber,intensity)
          }
        }
      }
      const glow = (8+1.6*Math.sin(t*3.7))*size
      halo(cx,cy,glow*3,amber,intensity)
      bead(cx,cy,glow*.54,amber,intensity)
      bead(cx,cy,glow*.28,'#ffffff',intensity)
      c.strokeStyle = amber
      c.lineWidth = 1.2
      c.globalAlpha = intensity
      c.beginPath()
      c.arc(cx,cy,glow+6*size,0,tau)
      c.stroke()
    }
    beams.forEach(edge=>bridge(edge))
    for (const field of shields) {
      c.save()
      const {x:cx,y:cy,age,members}=field
      if(age<.33)field.cut.forEach(edge=>bridge(edge,smooth(age/.33)))
      const fade=1-smooth((age-2.05)/1.52)
      const guard=smooth(age/.23)*fade
      const burst=Math.exp(-age*3.2)
      members.forEach((p:Marker,i)=>{
        const dx=p.x-cx,dy=p.y-cy, d=Math.hypot(dx,dy)||1
        const sx=cx+dx*.32,sy=cy+dy*.32
        const bow=(i%2===0?-1:1)*Math.min(49,d*.36)
        for(let j=0;j<4;j++){
          const ox=(sx+p.x)*.5-(bow+j*3)*dy/d
          const oy=(sy+p.y)*.5+(bow+j*3)*dx/d
          c.beginPath()
          c.moveTo(sx,sy)
          c.quadraticCurveTo(ox,oy,p.x,p.y)
          const g=c.createLinearGradient(sx,sy,p.x,p.y)
          g.addColorStop(0,aqua+'00')
          g.addColorStop(.55,aqua)
          g.addColorStop(1,aqua+'88')
          c.strokeStyle=g
          c.lineWidth=j===1?1.7:.85
          c.globalAlpha=guard*(j===1 ? .88 : .34)
          c.stroke()
          for(let k=0;k<2;k++){
            const u=(age*.85+j*.22+k*.5)%1,r=1-u
            bead(r*r*sx+2*r*u*ox+u*u*p.x,r*r*sy+2*r*u*oy+u*u*p.y,
              size*1.65,night?'#cafffe':aqua,guard*Math.sin(Math.PI*u))
          }
        }
      })
      halo(cx,cy,(94+70*burst)*size,aqua,guard*.54)
      if (age>=0 && age<1.42) {
        const spread = 1-(1-age/1.42)**3
        c.strokeStyle = aqua
        c.globalAlpha = .92*(1-spread)
        c.lineWidth = 2
        c.beginPath()
        c.arc(cx,cy,size*(24+121*spread),0,tau)
        c.stroke()
        for (let i=0;i<56;i++) {
          const a = i*2.4, r = size*(25+spread*(62+76*Math.sin(i*47)**2))
          bead(cx+r*Math.cos(a),cy+r*Math.sin(a)*.71,1.9*size,aqua,1-spread)
        }
      }
      c.translate(cx,cy)
      const z = size*(.76+.24*guard+.45*burst)
      c.scale(z,z)
      const lens = c.createRadialGradient(-10,-14,1,0,0,35)
      lens.addColorStop(0,night ? '#6edac6' : '#ffffff')
      lens.addColorStop(.31,night ? '#124764' : '#f0fffd')
      lens.addColorStop(.79,night ? '#072342' : '#c9f5f3')
      lens.addColorStop(1,night ? '#40889e' : '#ffffff')
      c.fillStyle = lens
      c.globalAlpha = guard*.97
      c.beginPath()
      c.arc(0,0,34,0,tau)
      c.fill()
      c.globalAlpha = guard
      c.strokeStyle = night ? '#9effea' : '#54beb7'
      c.lineWidth = 1.2
      c.beginPath()
      c.arc(0,0,34,0,tau)
      c.stroke()
      const face = c.createLinearGradient(-15,-21,17,25)
      face.addColorStop(0,night ? '#86fff0' : '#14b5ad')
      face.addColorStop(1,night ? '#28c9ba' : '#036aa1')
      c.fillStyle = face
      c.fill(shield)
      c.lineWidth = 3.4
      c.strokeStyle = night ? '#03324b' : '#fff'
      c.setLineDash([30*smooth((age-.14)/.37),40])
      c.stroke(check)
      c.restore()
    }
    c.restore()
    return {points,beams,lastGroup,still}
  }
  return {paint,hold:drift.hold,intercept:drift.intercept}
}
