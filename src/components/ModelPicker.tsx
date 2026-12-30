import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { buildScene, defaults, startingParams } from '../geometry/scene'
import type { Choice } from '../data/lesson'
import type { Topic } from '../data/chapters'
import type { Vec } from '../geometry/lattice'
import { cubeEdges } from '../geometry/lattice'

function Miniature({choice,topic}:{choice:Choice;topic:Topic}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current, ctx=canvas?.getContext('2d')
    if(!canvas||!ctx) return
    const m=buildScene(topic,choice.id,startingParams(topic,choice.id),defaults(topic),null)
    const project=([x,y,z]:Vec)=>[x*.83-z*.55, -y*.89+x*.26+z*.39,x*.55+y*.35+z*.83]
    const all=[...m.cells.flatMap(c=>c.corners),...m.atoms.map(a=>a.pos)].map(project)
    const minX=Math.min(...all.map(a=>a[0])),maxX=Math.max(...all.map(a=>a[0])),minY=Math.min(...all.map(a=>a[1])),maxY=Math.max(...all.map(a=>a[1]))
    const k=Math.min(56/Math.max(.5,maxX-minX),47/Math.max(.5,maxY-minY))
    const pixel=(a:Vec)=>{
      const p=project(a)
      return [(p[0]-(minX+maxX)/2)*k+40,(p[1]-(minY+maxY)/2)*k+31,p[2]]
    }
    ctx.setTransform(2,0,0,2,0,0)
    ctx.clearRect(0,0,80,62)
    ctx.lineWidth=1.05
    for(const c of m.cells){
      const corners=c.corners.map(pixel)
      if(topic==='systems'){
        for(const f of [[0,1,5,4],[1,3,7,5],[4,5,7,6]]){
          ctx.fillStyle='#a689f62b'
          ctx.beginPath()
          f.forEach((i,j)=>j?ctx.lineTo(corners[i][0],corners[i][1]):ctx.moveTo(corners[i][0],corners[i][1]))
          ctx.closePath()
          ctx.fill()
        }
      }
      ctx.strokeStyle='#9876e8'
      for(const [a,b] of cubeEdges){
        ctx.beginPath();ctx.moveTo(corners[a][0],corners[a][1]);ctx.lineTo(corners[b][0],corners[b][1]);ctx.stroke()
      }
    }
    for(const a of m.atoms.toSorted((a,b)=>pixel(a.pos)[2]-pixel(b.pos)[2])){
      const [x,y]=pixel(a.pos)
      const r=Math.min(7,Math.max(1.65,a.radius*k*.78))
      const fill=ctx.createRadialGradient(x-r*.28,y-r*.45,r*.1,x,y,r)
      fill.addColorStop(0,'#faf2ff');fill.addColorStop(.52,a.color);fill.addColorStop(1,a.color)
      ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
    }
  },[choice,topic])
  return <canvas ref={ref} width={160} height={124} aria-hidden="true"/>
}
export function ModelPicker({topic,choices,choice,pick}:{topic:Topic;choices:Choice[];choice:string;pick:(value:string)=>void}){
  const list=useRef<HTMLDivElement>(null)
  if(choices.length<=1)return null
  const title:Partial<Record<Topic,string>>={systems:'เลือกระบบผลึก',bravais:'แกลเลอรีแลตทิซบราเว',centering:'เลือกการจัดจุดแลตทิซ',holes:'เลือกช่องแทรก',ionic:'เลือกผลึกไอออนิก'}
  const groupNames=topic==='bravais'?[...new Set(choices.map(c=>c.system?.th))]:[]
  function card(c:Choice){return <button key={c.id} type="button" aria-pressed={choice===c.id} className={'model-card'+(choice===c.id?' on':'')} onClick={()=>pick(c.id)}>
    <Miniature choice={c} topic={topic}/><span>{c.code??c.en}</span><small>{c.th}</small>
  </button>}
  return <section className="model-picker">
    <div className="section-heading"><div><h3>{title[topic]??'เลือกโครงสร้าง'}</h3><span>{choices.length} แบบ</span></div>
      {topic!=='bravais'&&<div className="picker-arrows"><button type="button" className="icon-button compact" aria-label="โมเดลก่อนหน้า" onClick={()=>{
        const index=choices.findIndex(c=>c.id===choice);const next=(index+choices.length-1)%choices.length;pick(choices[next].id)
        list.current?.children[next]?.scrollIntoView({block:'nearest',inline:'nearest'})
      }}><ChevronLeft size={16}/></button><button type="button" className="icon-button compact" aria-label="โมเดลถัดไป" onClick={()=>{
        const index=choices.findIndex(c=>c.id===choice);const next=(index+1)%choices.length;pick(choices[next].id)
        list.current?.children[next]?.scrollIntoView({block:'nearest',inline:'nearest'})
      }}><ChevronRight size={16}/></button></div>}
    </div>
    {topic==='bravais'?<div className="bravais-groups">{groupNames.map(name=><div key={name}><h4>{name}</h4><div className="model-cards grouped">{choices.filter(c=>c.system?.th===name).map(card)}</div></div>)}</div>:
      <div className="model-cards" ref={list} style={{'--card-count':choices.length} as React.CSSProperties}>{choices.map(card)}</div>}
  </section>
}

