import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Aperture, Atom, Axis3D, Box, ChevronDown, CircleDot, Cuboid, Expand, Focus, Hand, Maximize2, Minimize2, Mouse, Pause, Play, RotateCcw, Settings2, TriangleRight, X } from 'lucide-react'
import { ViewerSettings } from './Controls'
import type { Topic } from '../data/chapters'
import type { Choice } from '../data/lesson'
import type { ModelSettings, SceneModel } from '../geometry/scene'
import type { CameraCommand, CameraSync } from './CrystalCanvas'
import type { Vec } from '../geometry/lattice'
import { axesColors } from '../data/models'
const CrystalCanvas=lazy(()=>import('./CrystalCanvas'))

export const directions:Record<string,Vec>={iso:[3.55,2.68,5.1],front:[0,0,1],back:[0,0,-1],left:[-1,0,0],right:[1,0,0],top:[0,1,.001],bottom:[0,-1,.001]}
const cameraViews=[['iso','ไอโซเมตริก'],['front','ด้านหน้า'],['back','ด้านหลัง'],['left','ด้านซ้าย'],['right','ด้านขวา'],['top','ด้านบน'],['bottom','ด้านล่าง']]
export function IconButton({label,onClick,children,active,expanded}:{label:string;onClick:()=>void;children:React.ReactNode;active?:boolean;expanded?:boolean}){
  return <button type="button" title={label} aria-label={label} aria-pressed={active} aria-expanded={expanded} className={'icon-button'+(active?' on':'')} onClick={onClick}>{children}</button>
}
type Props={topic:Topic;choice:Choice;s:ModelSettings;m:SceneModel;change:(p:Partial<ModelSettings>)=>void;
  onPick:(id:string|null)=>void;onAngle:(i:number)=>void;activeAngle:number|null;command:CameraCommand;aim:(direction:Vec,fit?:number)=>void;
  quiz:boolean;dark:boolean;comparison?:boolean;sync?:CameraSync;densityEdge?:number}
export function Viewer({topic,choice,s,m,change,onPick,onAngle,activeAngle,command,aim,quiz,dark,comparison=false,sync,densityEdge}:Props){
  const [projection,setProjection]=useState(false),[spin,setSpin]=useState(false),[settings,setSettings]=useState(false)
  const [expanded,setExpanded]=useState(false),[fallbackExpand,setFallbackExpand]=useState(false)
  const [view,setView]=useState('iso')
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const frame=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const listener=()=>setReduced(media.matches)
    const full=()=>setExpanded(document.fullscreenElement===frame.current)
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setSettings(false);setFallbackExpand(false)}}
    media.addEventListener('change',listener)
    document.addEventListener('fullscreenchange',full)
    document.addEventListener('keydown',key)
    return ()=>{media.removeEventListener('change',listener);document.removeEventListener('fullscreenchange',full);document.removeEventListener('keydown',key)}
  },[])
  async function fullscreen(){
    if(fallbackExpand){setFallbackExpand(false);return}
    if(document.fullscreenElement){await document.exitFullscreen();return}
    try{if(!frame.current?.requestFullscreen) throw Error('Fullscreen unavailable');await frame.current.requestFullscreen()}
    catch{setFallbackExpand(true)}
  }
  const quick:{key:'axes'|'angles'|'atoms'|'edges'|'poly';label:string;icon:typeof Atom}[]=[
    ...(topic==='systems'?[{key:'axes' as const,label:'แกนผลึก',icon:Axis3D},{key:'angles' as const,label:'แสดงมุม',icon:TriangleRight}]:[]),
    {key:'atoms',label:topic==='systems'||topic==='lattice'?'จุดแลตทิซ':'อนุภาค',icon:topic==='systems'?CircleDot:Atom},
    ...(!['packing','holes'].includes(topic)?[{key:'edges' as const,label:'ขอบเซลล์',icon:Box}]:[]),
    ...(topic==='holes'?[{key:'poly' as const,label:'พอลิฮีดรอน',icon:Aperture}]:[]),
  ]
  return <section className={'viewer-card'+(comparison?' comparison-viewer':'')} aria-label="พื้นที่สำรวจโมเดลสามมิติ">
    <div className={'viewer-frame'+(fallbackExpand?' fullscreen-fallback':'')} ref={frame}>
      <div className="viewer-stage" tabIndex={0} aria-label="โมเดลสามมิติ ใช้ปุ่มลูกศรเพื่อเปลี่ยนมุมมอง" onKeyDown={e=>{
        if(e.target!==e.currentTarget) return
        const keyboard:Record<string,string>={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'top',ArrowDown:'bottom',Home:'iso'}
        if(keyboard[e.key]){e.preventDefault();setView(keyboard[e.key]);aim(directions[keyboard[e.key]])}
      }}>
        <div className="viewer-title">
          <span className="live"><i/> มุมมอง 3D</span>
          <h2>{quiz?'โมเดลสำหรับคำถาม':choice.en}</h2>
          {!quiz&&!comparison&&<span className="viewer-subtitle">{choice.th}{densityEdge&&topic==='density'? ' · a = '+Number(densityEdge.toPrecision(5))+' pm':''}</span>}
        </div>
        <Suspense fallback={<div className="viewer-fallback" role="status">กำลังสร้างโมเดล 3D…</div>}>
          <CrystalCanvas m={m} s={s} active={activeAngle} onAngle={onAngle} onPick={onPick} command={command} auto={spin}
            sync={sync} orthographic={projection} dark={dark} quiz={quiz} reduced={reduced} compare={comparison}/>
        </Suspense>
        {!comparison&&<div className="viewer-toolbar" aria-label="เครื่องมือกล้อง">
          <IconButton label="ตั้งค่าการแสดงผล" onClick={()=>setSettings(!settings)} active={settings} expanded={settings}><Settings2 size={18}/></IconButton>
          <IconButton label={spin?'หยุดหมุนอัตโนมัติ':'หมุนอัตโนมัติ'} onClick={()=>setSpin(!spin)} active={spin}>{spin?<Pause size={17}/>:<Play size={17}/>}</IconButton>
          <IconButton label="ตั้งมุมมองใหม่" onClick={()=>{aim(directions.iso);setView('iso');setSpin(false)}}><RotateCcw size={17}/></IconButton>
          <span className="tool-divider"/>
          <IconButton label={expanded||fallbackExpand?'ออกจากเต็มจอ':'เต็มจอ'} onClick={()=>void fullscreen()}>{expanded||fallbackExpand?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</IconButton>
        </div>}
        {!comparison&&settings&&<div className="viewer-popover">
          <div className="popover-header"><b>ตั้งค่าการแสดงผล</b><IconButton label="ปิดการตั้งค่า" onClick={()=>setSettings(false)}><X size={16}/></IconButton></div>
          <ViewerSettings topic={topic} s={s} change={change} hideAnswers={quiz}/>
        </div>}
        {!comparison&&!quiz&&(s.axes||m.groups.length>0)&&<div className="viewer-legend">
          {s.axes?['a','b','c'].map((label,i)=><span key={label}><i style={{background:axesColors[i]}}/>{label}</span>):
            m.groups.slice(0,3).map((label,i)=><span key={label}><i className={'layer-'+i}/>{label}</span>)}
        </div>}
        {!comparison&&<div className="camera-selects">
          <label className="select-pill" title="มุมมองกล้อง"><Focus size={14}/><select aria-label="มุมมองกล้อง" value={view} onChange={e=>{setView(e.target.value);aim(directions[e.target.value])}}>{cameraViews.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><ChevronDown size={12}/></label>
          <label className="select-pill projection" title="การฉายภาพ"><Cuboid size={14}/><select aria-label="การฉายภาพ" value={projection?'ortho':'perspective'} onChange={e=>setProjection(e.target.value==='ortho')}><option value="perspective">Perspective</option><option value="ortho">Orthographic</option></select><ChevronDown size={12}/></label>
        </div>}
      </div>
      {!comparison&&<div className="viewer-footer"><div className="quick-controls">
        {quick.filter(item=>!quiz||item.key!=='angles').map(({key,label,icon:Icon})=><button key={key} type="button" aria-pressed={s[key]} className={'quick-toggle'+(s[key]?' on':'')} onClick={()=>change({[key]:!s[key]})}><Icon size={15}/>{label}</button>)}
      </div><div className="gesture-hint"><span><Hand size={14}/> ลากเพื่อหมุน</span><span><Mouse size={14}/> เลื่อนเพื่อซูม</span></div></div>}
      {comparison&&<div className="comparison-legend"><Expand size={13}/>{choice.th}</div>}
    </div>
  </section>
}

