import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, CircleHelp, GitCompareArrows, Link2, RotateCcw, Unlink2, X } from 'lucide-react'
import { angleSymbols, cubicCells, holeModels, ionic, packingFactor } from '../data/models'
import { choicesFor, type Choice } from '../data/lesson'
import type { Topic } from '../data/chapters'
import { buildScene, defaults, startingParams } from '../geometry/scene'
import { angleAxes, cross, type Vec } from '../geometry/lattice'
import { directions, Viewer } from './Viewer'
import type { CameraCommand, CameraSync } from './CrystalCanvas'
import { Chip } from './Controls'

const presets:{name:string;items:[Topic,string][]}[]=[
  {name:'ลูกบาศก์ · เตตระโกนัล · ออร์โธรอมบิก',items:[['systems','cubic'],['systems','tetragonal'],['systems','orthorhombic']]},
  {name:'โมโนคลินิก · ไตรคลินิก',items:[['systems','monoclinic'],['systems','triclinic']]},
  {name:'ลูกบาศก์ · รอมโบฮีดรัล',items:[['systems','cubic'],['systems','rhombohedral']]},
  {name:'SC · BCC · FCC',items:[['cubic','SC'],['cubic','BCC'],['cubic','FCC']]},
  {name:'HCP · CCP',items:[['packing','HCP'],['packing','CCP']]},
  {name:'ช่องทรงสี่หน้า · แปดหน้า · ลูกบาศก์',items:[['holes','tetra'],['holes','octa'],['holes','cube']]},
  {name:'NaCl · CsCl',items:[['ionic','nacl'],['ionic','cscl']]},
  {name:'Zinc Blende · Wurtzite',items:[['ionic','zinc'],['ionic','wurtzite']]},
  {name:'Zinc Blende · Fluorite',items:[['ionic','zinc'],['ionic','fluorite']]},
  {name:'CsCl · BCC',items:[['ionic','cscl'],['cubic','BCC']]},
]
const compareOptions=(['systems','cubic','packing','holes','ionic'] as const).flatMap(t=>choicesFor(t).map(c=>({t,c})))
function properties(topic:Topic,c:Choice){
  const cell=cubicCells.find(v=>v.id===c.id)
  const ion=ionic.find(v=>v.id===c.id)
  const hole=holeModels.find(v=>v.id===c.id)
  return {
    'รูปทรง / ระบบ':c.system?.en??(topic==='ionic'?(c.id==='wurtzite'?'Hexagonal':'Cubic'):cell?'Cubic':c.en),
    'เงื่อนไขความยาวขอบ':c.system?.edges??(cell?'a = b = c':ion?.id==='wurtzite'?'a = b ≠ c':ion?'a = b = c':'—'),
    'มุม':c.system?.angles??(cell?'90°, 90°, 90°':hole?.angle??(ion?.id==='wurtzite'?'90°, 90°, 120°':ion?'90°, 90°, 90°':'—')),
    'ตำแหน่งอนุภาค':ion?.desc??(cell?['มุม','มุมและกลางตัว','มุมและกลางหน้า'][cubicCells.indexOf(cell)]:topic==='packing'?c.id==='HCP'?'ABAB…':'ABCABC…':'—'),
    'จำนวนต่อหน่วยเซลล์':cell?.z??ion?.z.join(' : ')??'—',
    'เลขโคออร์ดิเนชัน':cell?.cn??ion?.cn.join(' : ')??hole?.cn??(topic==='packing'?12:'—'),
    'APF':cell?(packingFactor(cell)*100).toFixed(2)+'%':topic==='packing'?'74.05%':'—',
    'การเติมช่อง':ion?['Oₕ ทุกช่อง','ช่องลูกบาศก์ทุกช่อง','Tₕ ครึ่งหนึ่ง','Tₕ ครึ่งหนึ่ง','Tₕ ทุกช่อง'][ionic.indexOf(ion)]:'—',
    'สูตรเคมี':ion?.formula??'—',
  }
}
function CompareModel({topic,id,command,sync,dark,aimShared}:{topic:Topic;id:string;command:CameraCommand;sync?:CameraSync;
  dark:boolean;aimShared:(direction:Vec)=>void}){
  const choice=choicesFor(topic).find(c=>c.id===id)!
  const [selection,setSelection]=useState<string|null>(null)
  const [activeAngle,setAngle]=useState<number|null>(null)
  const [localCommand,setLocalCommand]=useState(command)
  const [s,setSettings]=useState(()=>{
    const settings=defaults(topic)
    if(topic==='holes') settings.ratio=holeModels.find(h=>h.id===id)!.limit
    if(topic==='packing') settings.layerCount=4
    return settings
  })
  useEffect(()=>{setLocalCommand(command)},[command])
  const m=useMemo(()=>buildScene(topic,id,startingParams(topic,id),s,selection),[topic,id,s,selection])
  function aim(direction:Vec){
    if(sync) aimShared(direction)
    else setLocalCommand(c=>({direction,serial:c.serial+1}))
  }
  return <Viewer topic={topic} choice={choice} m={m} s={s} change={v=>setSettings(o=>({...o,...v}))}
    onPick={id=>setSelection(id===selection?null:id)} onAngle={i=>{
      if(!m.basis)return
      if(i===activeAngle){setAngle(null);aim(directions.iso);return}
      setAngle(i)
      const [a,b]=angleAxes[i]
      const n=cross(m.basis[a],m.basis[b])
      if(Math.abs(n[0])+Math.abs(n[2])<1e-7)n[2]=.001
      aim(n)
    }} activeAngle={activeAngle}
    command={sync?command:localCommand} aim={aim} dark={dark} quiz={false} comparison sync={sync}/>
}
export function Comparison({dark}:{dark:boolean}){
  const [preset,setPreset]=useState(0),[linked,setLinked]=useState(true)
  const [items,setItems]=useState(presets[0].items)
  const [command,setCommand]=useState<CameraCommand>({direction:directions.iso,serial:0})
  const [sync]=useState<CameraSync>({})
  const options=items.map(([t,id])=>choicesFor(t).find(c=>c.id===id)!)
  const rows=items.map(([t],i)=>properties(t,options[i]))
  return <div className="compare-page">
    <div className="compare-actions aux-card"><label>ชุดเปรียบเทียบ<select value={preset} onChange={e=>{const v=Number(e.target.value);setPreset(v);setItems(presets[v].items)}}>{presets.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}{preset===-1&&<option value={-1}>กำหนดเอง</option>}</select></label>
      <div className="chip-list"><Chip active={items.length===2} onClick={()=>{setPreset(-1);setItems(items.slice(0,2))}}>2 โมเดล</Chip>
        <Chip active={items.length===3} onClick={()=>{if(items.length===2){setPreset(-1);setItems([...items,['systems','hexagonal']])}}}>3 โมเดล</Chip>
        <Chip active={linked} onClick={()=>{sync.pose=undefined;setLinked(!linked)}}>{linked?<Link2 size={15}/>:<Unlink2 size={15}/>} ซิงก์กล้อง</Chip>
        <button type="button" className="text-button" onClick={()=>setCommand({...command,serial:command.serial+1})}><RotateCcw size={15}/> ตั้งมุมมองใหม่</button>
      </div>
    </div>
    <div className={'compare-grid count-'+items.length}>{items.map(([t,id],i)=><div key={i}>
      <label className="compare-model-select"><span>โมเดล {i+1}</span><select aria-label={'โมเดล '+(i+1)} value={t+'/'+id} onChange={e=>{
        const [nextTopic,nextId]=e.target.value.split('/')
        setPreset(-1);setItems(items.map((v,j)=>j===i?[nextTopic as Topic,nextId]:v))
      }}>{compareOptions.map(({t:topic,c})=><option key={topic+c.id} value={topic+'/'+c.id}>{c.en}</option>)}</select></label>
      <CompareModel key={t+id} topic={t} id={id} command={command} sync={linked?sync:undefined} dark={dark}
        aimShared={direction=>setCommand(c=>({direction,serial:c.serial+1}))}/>
    </div>)}</div>
    <section className="aux-card compare-table"><div className="aux-heading"><div><GitCompareArrows size={18}/><h3>เปรียบเทียบคุณสมบัติ</h3></div></div>
      <div className="table-scroll"><table><thead><tr><th>คุณสมบัติ</th>{options.map((c,i)=><th key={i}>{c.en}</th>)}</tr></thead>
      <tbody>{Object.keys(rows[0]).map(key=>{
        const entries=rows.map(row=>row[key as keyof typeof row])
        return <tr key={key} className={new Set(entries).size>1?'different':''}><th>{key}</th>{entries.map((v,i)=><td key={i}>{v}</td>)}</tr>
      })}</tbody></table></div>
    </section>
  </div>
}

export type Question={topic:Topic;choice:string;prompt:string;answers:string[];correct:number;explanation:string;angle?:number;direction?:Vec}
export const questions:Question[]=[
  {topic:'systems',choice:'monoclinic',prompt:'หน่วยเซลล์ที่เห็นอยู่ในระบบผลึกใด?',answers:['ลูกบาศก์','โมโนคลินิก','ออร์โธรอมบิก','เฮกซะโกนัล'],correct:1,explanation:'มีมุม β เอียงในระนาบ a–c ส่วน α และ γ เป็นมุมฉาก',angle:1},
  {topic:'systems',choice:'hexagonal',prompt:'มุม γ ระหว่างแกน a กับ b มีค่าเท่าไร?',answers:['60°','90°','109.47°','120°'],correct:3,explanation:'แกน a กับ b ของเซลล์เฮกซะโกนัลทำมุม 120°',angle:2},
  {topic:'cubic',choice:'FCC',prompt:'มีอะตอมสุทธิกี่อะตอมต่อหนึ่งหน่วยเซลล์?',answers:['1','2','4','6'],correct:2,explanation:'นับมุมทั้งแปดได้ 1 อะตอม และกลางหน้าหกตำแหน่งได้อีก 3 อะตอม'},
  {topic:'coordination',choice:'BCC',prompt:'อะตอมกลางมีเพื่อนบ้านใกล้สุดกี่ตัว?',answers:['4','6','8','12'],correct:2,explanation:'อะตอมกลางตัวอยู่ห่างจากมุมลูกบาศก์ทั้งแปดเท่ากัน'},
  {topic:'radius',choice:'BCC',prompt:'เส้นใดแสดงแนวสัมผัสที่ยาว 4r?',answers:['ขอบลูกบาศก์','ทแยงมุมบนหน้า','ทแยงมุมผ่านกลางเซลล์','ครึ่งเส้นทแยงมุมบนหน้า'],correct:2,explanation:'เส้นผ่านศูนย์กลางของอะตอมกลางกับรัศมีของอะตอมมุมสองตัวรวมเป็น 4r'},
  {topic:'packing',choice:'CCP',prompt:'ชั้นอะตอมในโมเดลเรียงซ้อนแบบใด?',answers:['ABAB… (HCP)','ABCABC… (CCP)'],correct:1,explanation:'ชั้นที่ 3 ใช้ตำแหน่ง C แล้วชั้นที่ 4 จึงกลับสู่ตำแหน่ง A',direction:directions.top},
  {topic:'holes',choice:'octa',prompt:'ไอออนที่อยู่รอบช่องสร้างรูปทรงใด?',answers:['ทรงสี่หน้า','ทรงแปดหน้า','ทรงลูกบาศก์'],correct:1,explanation:'ช่องทรงแปดหน้ามีอนุภาคที่ล้อมรอบหกตัวตามแกนสามคู่'},
  {topic:'ionic',choice:'fluorite',prompt:'โครงสร้างไอออนิกนี้เป็นแบบใด?',answers:['Rock Salt','Cesium Chloride','Zinc Blende','Fluorite'],correct:3,explanation:'Ca²⁺ อยู่ที่ตำแหน่ง FCC และ F⁻ เติมช่องทรงสี่หน้าทั้งแปดช่อง'},
]
export function QuizPanel({index,answer,onAnswer,onNext,score}:{index:number;answer:number|null;onAnswer:(i:number)=>void;onNext:()=>void;score:number}){
  const q=questions[index]
  return <div className="quiz-panel">
    <div className="detail-eyebrow"><CircleHelp size={16}/> แบบทดสอบ</div>
    <div className="quiz-progress"><span>ข้อ {index+1} จาก {questions.length}</span><span>ถูก {score} ข้อ</span></div>
    <div className="progress-track"><i style={{width:100*(index+(answer!==null?1:0))/questions.length+'%'}}/></div>
    <h2>{q.prompt}</h2>
    <div className="quiz-options">{q.answers.map((a,i)=><button type="button" key={a} disabled={answer!==null}
      className={answer!==null?(i===q.correct?'correct':answer===i?'incorrect':''):''} onClick={()=>onAnswer(i)}>
      <span>{String.fromCharCode(65+i)}</span>{a}{answer!==null&&(i===q.correct?<Check size={17}/>:i===answer?<X size={17}/>:null)}
    </button>)}</div>
    {answer!==null&&<div className="quiz-feedback" role="status"><strong>{answer===q.correct?'ถูกต้อง':'คำตอบที่ถูกคือ '+q.answers[q.correct]}</strong><p>{q.explanation}</p>
      {q.angle!==undefined&&<p>ดูส่วนโค้งมุม {angleSymbols[q.angle]} บนโมเดล</p>}
    </div>}
    {answer!==null&&<button type="button" className="primary-button" onClick={onNext}>{index===questions.length-1?'เริ่มแบบทดสอบใหม่':'คำถามถัดไป'}<ArrowRight size={16}/></button>}
  </div>
}

