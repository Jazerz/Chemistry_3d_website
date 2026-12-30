import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Minus, Plus, Scan, RotateCcw, LockKeyhole, Boxes, Atom as AtomIcon, Cuboid, Axis3D, TriangleRight, Tag, GitFork, Ruler, Layers3, BoxSelect, Aperture, ScanLine, Blend, Settings2 } from 'lucide-react'
import { axesColors, angleColors, angleSymbols, cubicCells, holeModels, systems, type System } from '../data/models'
import { adjustSystem, derivations, lockedParam } from '../data/lesson'
import { type Params } from '../geometry/lattice'
import { type ModelSettings, type Mode } from '../geometry/scene'
import type { Topic } from '../data/chapters'

export function Chip({children,active,onClick,title}:{children:ReactNode;active?:boolean;onClick:()=>void;title?:string}){
  return <button type="button" className={'chip'+(active?' selected':'')} aria-pressed={active} onClick={onClick} title={title}>{children}</button>
}
export function Range({label,value,min,max,step,onChange,disabled,suffix='',color}:{label:string;value:number;min:number;max:number;step:number;onChange:(n:number)=>void;disabled?:boolean;suffix?:string;color?:string}){
  return <label className={'range-field'+(disabled?' locked':'')} style={{'--range-color':color} as React.CSSProperties}>
    <span><b>{label}</b><output>{Number(value.toFixed(3))}{suffix}{disabled&&<LockKeyhole size={11}/>}</output></span>
    <input aria-label={label} type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={event=>onChange(Number(event.target.value))}/>
  </label>
}
export function GeometryControls({system,params,setParams,free,setFree}:{system:System;params:Params;setParams:(p:Params)=>void;free:boolean;setFree:(v:boolean)=>void}){
  const [message,setMessage]=useState('')
  return <section className="aux-card geometry-controls" aria-label="ปรับเรขาคณิตของหน่วยเซลล์">
    <div className="aux-heading"><div><Settings2 size={18}/><h3>ตัวแปรหน่วยเซลล์</h3></div><button type="button" className="icon-button compact" title="คืนค่าพารามิเตอร์" onClick={()=>{setParams([...system.p]);setMessage('')}}><RotateCcw size={15}/></button></div>
    <div className="segment geometry-segment">
      <Chip active={!free} onClick={()=>{if(free) setParams([...system.p]);setFree(false);setMessage('')}}>ตามระบบผลึก</Chip>
      <Chip active={free} onClick={()=>{setFree(true);setMessage('')}}>สำรวจอิสระ</Chip>
    </div>
    <div className="range-grid">
      {['a','b','c',...angleSymbols].map((label,i)=><Range key={label} label={label} value={params[i]} min={i<3?.55:35} max={i<3?2.2:i===3&&system.id==='rhombohedral'&&!free?119:145} step={i<3?.01:1} suffix={i<3?'':'°'} color={i<3?axesColors[i]:angleColors[i-3]} disabled={!free&&lockedParam(system,i)} onChange={n=>{
        const p=adjustSystem(system,params,i,n,free)
        if(p){setParams(p);setMessage('')}
        else setMessage('ค่านี้ชนกับข้อจำกัดของระบบหรือทำให้เซลล์สร้างไม่ได้')
      }}/>)}
    </div>
    {message&&<p className="form-message" role="status">{message}</p>}
  </section>
}

const switches=[
  {key:'atoms',name:'อะตอม / จุด',icon:AtomIcon},{key:'edges',name:'ขอบเซลล์',icon:Cuboid},{key:'faces',name:'ผิวหน่วยเซลล์',icon:BoxSelect},
  {key:'axes',name:'แกนผลึก',icon:Axis3D},{key:'angles',name:'มุมผลึก',icon:TriangleRight},{key:'labels',name:'ป้ายพิกัด',icon:Tag},
  {key:'bonds',name:'เส้นเชื่อมเพื่อนบ้าน',icon:GitFork},{key:'radii',name:'เส้นวัดรัศมี',icon:Ruler},{key:'diagonal',name:'แนวสัมผัส',icon:Scan},
  {key:'neighbors',name:'เซลล์ที่ใช้อนุภาคร่วมกัน',icon:Boxes},{key:'poly',name:'พอลิฮีดรอน',icon:Layers3},
  {key:'holes',name:'ตำแหน่งช่องแทรก',icon:Aperture},{key:'transparent',name:'โปร่งใส',icon:Blend},{key:'section',name:'ภาพตัดตามระดับ z',icon:ScanLine},
] as const
const viewModes:{key:Mode;name:string}[]=[{key:'ball',name:'ลูกบอลและเส้น'},{key:'wire',name:'โครงเส้น'},{key:'space',name:'ทรงกลมเต็ม'},{key:'cut',name:'ตัดตามเซลล์'},{key:'explode',name:'แยกชิ้นส่วน'}]
export function ViewerSettings({topic,s,change,hideAnswers}:{topic:Topic;s:ModelSettings;change:(p:Partial<ModelSettings>)=>void;hideAnswers:boolean}){
  const cell=!['holes','packing'].includes(topic)
  const cubes=['cubic','apf','density','radius'].includes(topic)
  const periodic=cubes||topic==='coordination'||topic==='ionic'||topic==='bravais'||topic==='centering'
  const enabled=new Set(['atoms','transparent',...(cell?['edges','faces']:[]),...(topic==='systems'?['axes','angles']:[]),
    ...(topic==='holes'?['poly','angles','radii','bonds']:[]),...(periodic?['bonds','neighbors','labels','radii']:[]),
    ...(cubes?['diagonal']:[]),...(topic==='coordination'||topic==='ionic'?['poly']:[]),
    ...(topic==='ionic'?['holes','section']:topic==='occupancy'?['holes']:[])])
  const modes=viewModes.filter(x=>x.key==='ball'||x.key==='space'||
    x.key==='wire'&&cell||x.key==='cut'&&cubes||x.key==='explode'&&(periodic||!cell))
  return <>
    <p className="control-label">รูปแบบการแสดงผล</p>
    <div className="chip-list">{modes.map(m=><Chip key={m.key} active={s.mode===m.key} onClick={()=>change({mode:m.key,atoms:m.key!=='wire',...(m.key==='ball'?{bonds:true}:m.key==='wire'?{bonds:false,faces:false,edges:true}:{} )})}>{m.name}</Chip>)}</div>
    <p className="control-label">องค์ประกอบในโมเดล</p>
    <div className="toggle-grid">{switches.filter(x=>enabled.has(x.key)&&(!hideAnswers||!['angles','labels','diagonal'].includes(x.key))).map(({key,name,icon:Icon})=>
      <button key={key} type="button" role="switch" aria-checked={s[key]} className="toggle-option" onClick={()=>change({[key]:!s[key]})}><Icon size={14}/><span>{key==='angles'&&topic==='holes'?'มุมรอบช่อง':name}</span><i/></button>)}</div>
  </>
}
type ControlsProps={topic:Topic;choice:string;s:ModelSettings;change:(p:Partial<ModelSettings>)=>void;
  setChoice:(id:string)=>void;onAlign:()=>void;onTop:()=>void;animateRepeat:()=>void;animateCount:()=>void}
export function LessonControls({topic,choice,s,change,setChoice,onAlign,onTop,animateRepeat,animateCount}:ControlsProps){
  const [hoverStatus,setHoverStatus]=useState('')
  useEffect(()=>{setHoverStatus('')},[topic,choice])
  const h=holeModels.find(hole=>hole.id===choice)??holeModels[0]
  const cubicIndex=Math.max(0,cubicCells.findIndex(c=>c.id===choice))
  const active=topic==='packing'||topic==='lattice'||topic==='holes'||topic==='occupancy'||topic==='ionic'||topic==='radius'||topic==='cubic'||topic==='apf'
  if(!active) return null
  return <section className="aux-card lesson-controls">
    {topic==='lattice'&&<>
      <div className="aux-heading"><div><Boxes size={18}/><h3>ทำซ้ำหน่วยเซลล์</h3></div><span className="small-muted">{s.repeat**3} เซลล์</span></div>
      <div className="chip-list">{[1,2,3].map(n=><Chip key={n} active={s.repeat===n} onClick={()=>change({repeat:n,separated:false})}>{n} × {n} × {n}</Chip>)}
        <Chip active={s.separated} onClick={()=>change({repeat:Math.max(2,s.repeat),separated:!s.separated})}>แยกเซลล์เด่น</Chip>
        <button type="button" className="text-button" onClick={animateRepeat}>เล่นการประกอบผลึก</button>
      </div>
    </>}
    {(topic==='cubic'||topic==='apf')&&<>
      <div className="aux-heading"><div><Cuboid size={18}/><h3>{topic==='apf'?'สำรวจปริมาตรในเซลล์':'นับอนุภาคในหน่วยเซลล์'}</h3></div></div>
      <div className="chip-list"><Chip active={s.mode==='cut'} onClick={()=>change({mode:s.mode==='cut'?'ball':'cut'})}>ภาพตัดตามเซลล์</Chip>
        <Chip active={s.mode==='space'} onClick={()=>change({mode:s.mode==='space'?'ball':'space'})}>ทรงกลมเต็ม</Chip>
        <button type="button" className="text-button" onClick={animateCount}>เล่นการนับ</button>
        {s.counting>0&&<button type="button" className="text-button" onClick={()=>change({counting:0})}>ล้างการนับ</button>}
      </div>
      <div className="weight-grid">{['มุม · ⅛','กลางขอบ · ¼','กลางหน้า · ½','ภายใน · 1'].map((v,i)=>topic==='cubic'
        ? <Chip key={v} active={s.sharingGuide===i||s.counting===i+1} onClick={()=>change(s.sharingGuide===i?{sharingGuide:null,neighbors:false}:{sharingGuide:i,counting:0,mode:'cut',atoms:true,neighbors:true})}>{v}</Chip>
        : <span key={v} className={s.counting===i+1?'on':''}>{v}</span>)}</div>
    </>}
    {topic==='radius'&&<>
      <div className="aux-heading"><div><Ruler size={18}/><h3>ที่มาของความสัมพันธ์ a–r</h3></div><span className="small-muted">{s.step+1} / 6</span></div>
      <p className="step-description" aria-live="polite">{derivations[cubicIndex][s.step]}</p>
      <div className="lesson-stepper"><button type="button" className="icon-button compact" aria-label="ขั้นก่อนหน้า" disabled={s.step===0} onClick={()=>change({step:s.step-1,diagonal:s.step>2})}><ChevronLeft size={16}/></button>
        {Array.from({length:6},(_,i)=><button type="button" key={i} className={'step-dot'+(i<=s.step?' on':'')} aria-label={'ขั้นที่ '+(i+1)} aria-current={i===s.step?'step':undefined} onClick={()=>{change({step:i,diagonal:i>=2});if(i===3) onAlign()}} />)}
        <button type="button" className="icon-button compact" aria-label="ขั้นถัดไป" disabled={s.step===5} onClick={()=>{change({step:s.step+1,diagonal:s.step>=1});if(s.step===2) onAlign()}}><ChevronRight size={16}/></button>
        <button type="button" className="text-button" onClick={onAlign}>มองตามระนาบ</button>
      </div>
    </>}
    {topic==='packing'&&<>
      <div className="aux-heading"><div><Layers3 size={18}/><h3>ซ้อนชั้นอะตอม</h3></div><div className="inline-controls">
        <button type="button" className="icon-button compact" aria-label="ลดจำนวนชั้น" disabled={s.layerCount===1} onClick={()=>change({layerCount:s.layerCount-1})}><Minus size={15}/></button>
        <span>{s.layerCount} ชั้น</span><button type="button" className="icon-button compact" aria-label="เพิ่มจำนวนชั้น" disabled={s.layerCount===6} onClick={()=>change({layerCount:s.layerCount+1})}><Plus size={15}/></button>
      </div></div>
      <div className="chip-list">
        <Chip active={s.layerCount===1} onClick={()=>change({layerCount:1,hiddenLayers:[]})}>ชั้นเดียว</Chip>
        <Chip active={s.layerCount===2} onClick={()=>change({layerCount:2,hiddenLayers:[]})}>สองชั้น</Chip>
        <Chip active={s.layerCount>=3&&choice==='HCP'} onClick={()=>{setChoice('HCP');change({layerCount:Math.max(3,s.layerCount)})}}>ชั้นที่ 3 เป็น A</Chip>
        <Chip active={s.layerCount>=3&&choice==='CCP'} onClick={()=>{setChoice('CCP');change({layerCount:Math.max(3,s.layerCount)})}}>ชั้นที่ 3 เป็น C</Chip>
        <button type="button" className="text-button" onClick={onTop}>มองจากด้านบน</button>
      </div>
      <div className="layer-list" aria-label="เปิดปิดแต่ละชั้น">{Array.from({length:s.layerCount},(_,i)=>{
        const v=i%(choice==='CCP'?3:2)
        return <Chip key={i} active={!s.hiddenLayers.includes(i)} onClick={()=>change({hiddenLayers:s.hiddenLayers.includes(i)?s.hiddenLayers.filter(n=>n!==i):[...s.hiddenLayers,i]})}><i className={'layer-dot layer-'+v}/>{'ABC'[v]}{i+1}</Chip>
      })}</div>
      <Range label="ระยะห่างระหว่างชั้น" min={0} max={.8} step={.02} value={s.layerGap} onChange={n=>change({layerGap:n,fccGuide:false})}/>
      {choice==='CCP'&&<Chip active={s.fccGuide} onClick={()=>{change({fccGuide:!s.fccGuide,mode:'ball',layerCount:Math.max(4,s.layerCount),layerGap:0,hiddenLayers:[]});onAlign()}}>แสดงเซลล์ FCC</Chip>}
    </>}
    {topic==='holes'&&<>
      <div className="aux-heading"><div><Aperture size={18}/><h3>จำลองอัตราส่วนรัศมี</h3></div></div>
      <Range label="r⁺ / r⁻" min={.05} max={1.15} step={.001} value={s.ratio} onChange={n=>change({ratio:n})}/>
      <div className="chip-list"><Chip active={s.anion} onClick={()=>change({anion:!s.anion})}>ไอออนรอบช่อง</Chip>
        <Chip active={s.cation} onClick={()=>change({cation:!s.cation})}>ไอออนกลาง</Chip>
        <button type="button" className="text-button" onClick={()=>change({ratio:h.limit})}>รัศมีพอดีช่อง</button>
      </div>
      <p className="step-description" role="status">{Math.abs(s.ratio-h.limit)<.001?'ไอออนกลางสัมผัสไอออนรอบช่องพร้อมกัน':s.ratio<h.limit?'ไอออนกลางเล็กเกินกว่าจะสัมผัสไอออนรอบช่องทุกตัว':'ไอออนกลางมีขนาดใหญ่ขึ้น ไอออนรอบช่องจึงขยับออก'}</p>
    </>}
    {topic==='occupancy'&&<>
      <div className="aux-heading"><div><Aperture size={18}/><h3>เลือกชนิดและสัดส่วนช่อง</h3></div></div>
      <div className="chip-list">{(['FCC','HCP'] as const).map(v=><Chip key={v} active={s.hostType===v} onClick={()=>change({hostType:v})}>{v}</Chip>)}
        <Chip active={s.holeType==='tetra'} onClick={()=>change({holeType:'tetra'})}>ทรงสี่หน้า (Tₕ)</Chip>
        <Chip active={s.holeType==='octa'} onClick={()=>change({holeType:'octa'})}>ทรงแปดหน้า (Oₕ)</Chip>
      </div>
      <div className="chip-list">{[0,1/3,1/2,2/3,1].map((v,i)=><Chip key={v} active={s.fraction===v} onClick={()=>change({fraction:v,holes:true})}>{['ว่าง','⅓','½','⅔','เต็ม'][i]}</Chip>)}</div>
    </>}
    {topic==='ionic'&&<>
      <div className="aux-heading"><div><Layers3 size={18}/><h3>ประกอบและตัดชั้นผลึก</h3></div></div>
      <div className="chip-list">{['ผลึกทั้งหมด','โครงข่ายหลัก','แสดงตำแหน่งช่อง','เติมไอออน'].map((text,i)=><Chip key={text} active={s.step===i} onClick={()=>{change({step:i,holes:i===2,cation:true,anion:true,counting:i===3?4:0});setHoverStatus(text)}}>{text}</Chip>)}</div>
      <p className="sr-only" role="status">{hoverStatus}</p>
      <div className="chip-list">
        <Chip active={s.cation} onClick={()=>change({cation:!s.cation})}>ไอออนบวก</Chip>
        <Chip active={s.anion} onClick={()=>change({anion:!s.anion})}>ไอออนลบ</Chip>
        <Chip active={s.section} onClick={()=>change({section:!s.section})}>ภาพตัด z</Chip>
      </div>
      {s.section&&<div className="chip-list" aria-label="ระดับภาพตัด">{[0,.25,.5,.75,1].map(z=><Chip key={z} active={s.slice===z} onClick={()=>change({slice:z})}>z = {z}</Chip>)}</div>}
      {s.section&&<Range label="ความสูงเศษส่วน z" min={0} max={1} step={.005} value={s.slice} onChange={n=>change({slice:n})}/>}
      <div className="range-grid"><Range label="รัศมีไอออนบวก ×" min={.4} max={1.8} step={.05} value={s.cationRadius} onChange={n=>change({cationRadius:n})}/>
        <Range label="รัศมีไอออนลบ ×" min={.4} max={1.8} step={.05} value={s.anionRadius} onChange={n=>change({anionRadius:n})}/></div>
    </>}
  </section>
}
export function SystemPrism({id,prism,change}:{id:string;prism:boolean;change:(p:Partial<ModelSettings>)=>void}){
  if(id!==systems[4].id) return null
  return <div className="chip-list"><Chip active={!prism} onClick={()=>change({prism:false})}>เซลล์ปฐมภูมิ</Chip><Chip active={prism} onClick={()=>change({prism:true})}>ปริซึมหกเหลี่ยม</Chip></div>
}

