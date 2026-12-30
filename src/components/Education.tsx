import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Atom, BookOpen, Calculator, ChevronDown, ChevronUp, CircleHelp, Info, Lightbulb, MoveUpRight, Ruler, Shapes, TriangleRight, X } from 'lucide-react'
import { angleColors, anglePairs, angleSymbols, centeringTips, cubicCells, holeModels, ionic, packingFactor, systems, type Cubic } from '../data/models'
import { centeringOf, type Choice } from '../data/lesson'
import { topics, type Topic } from '../data/chapters'
import { avogadro, cmUnits, density, lattice, radiusFactor, volume, type Params } from '../geometry/lattice'
import { occupancyData, type SceneModel, type ModelSettings } from '../geometry/scene'

const FormulaRenderer=lazy(()=>import('./Formula'))
function Formula({value}:{value:string}){
  return <Suspense fallback={<span aria-hidden="true">…</span>}><FormulaRenderer value={value}/></Suspense>
}
export function Section({title,icon,children}:{title:string;icon:ReactNode;children:ReactNode}){
  return <section className="detail-section"><h3>{icon}{title}</h3>{children}</section>
}
function Data({items}:{items:[string,ReactNode][]}){
  return <dl className="data-list">{items.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
function Tip({children}:{children:ReactNode}){
  return <div className="tip"><Lightbulb size={17}/><div><strong>จุดสังเกต</strong><p>{children}</p></div></div>
}
function DensityCalculator({cell,onDimension}:{cell:Cubic;onDimension:(edgePm:number)=>void}){
  const [mass,setMass]=useState('40.078'),[value,setValue]=useState('558.8')
  const [override,setOverride]=useState(''),[unit,setUnit]=useState<keyof typeof cmUnits>('pm'),[byRadius,setByRadius]=useState(false)
  const [steps,setSteps]=useState(true)
  const z=override===''?cell.z:Number(override)
  const edge=Number(value)/(byRadius?radiusFactor[cell.id]:1)
  const result=density(z,Number(mass),edge,unit)
  const valid=Number.isFinite(result)&&result>0&&edge>0&&z>0&&Number(mass)>0
  const update=(n:string,r:boolean,u:keyof typeof cmUnits)=>{
    const pm=Number(n)*cmUnits[u]/cmUnits.pm/(r?radiusFactor[cell.id]:1)
    if(Number.isFinite(pm)&&pm>0) onDimension(pm)
  }
  return <Section title="คำนวณความหนาแน่น" icon={<Calculator size={16}/>}>
    <div className="formula-tile"><Formula value={String.raw`\rho=\frac{ZM}{N_A a^3}`}/></div>
    <div className="density-inputs">
      <label>จำนวนอะตอม Z<input type="number" min="0.0001" step="any" value={override} placeholder={String(cell.z)} onChange={e=>setOverride(e.target.value)}/></label>
      <label>มวลโมลาร์ (g/mol)<input type="number" min="0.0001" step="any" value={mass} onChange={e=>setMass(e.target.value)}/></label>
      <label>ตัวแปร<select aria-label="ตัวแปร" value={byRadius?'r':'a'} onChange={e=>{const r=e.target.value==='r';const n=String(Number((edge*(r?radiusFactor[cell.id]:1)).toPrecision(7)));setValue(n);setByRadius(r);update(n,r,unit)}}><option value="a">ขอบ a</option><option value="r">รัศมี r</option></select></label>
      <label>หน่วย<select aria-label="หน่วย" value={unit} onChange={e=>{const u=e.target.value as keyof typeof cmUnits;const n=value===''?'':String(Number((Number(value)*cmUnits[unit]/cmUnits[u]).toPrecision(7)));setValue(n);setUnit(u);update(n,byRadius,u)}}>{Object.keys(cmUnits).map(v=><option key={v}>{v}</option>)}</select></label>
      <label className="full">{byRadius?'รัศมีอะตอม':'ความยาวขอบเซลล์'}<input type="number" min="0" step="any" value={value} onChange={e=>{setValue(e.target.value);update(e.target.value,byRadius,unit)}}/></label>
    </div>
    <div className="density-result" role="status"><span>ความหนาแน่น</span><strong>{valid?result.toPrecision(4):'—'} <small>g/cm³</small></strong></div>
    {!valid&&<p className="form-message">กรอกจำนวนอะตอม มวลโมลาร์ และความยาวเป็นค่าบวก</p>}
    {valid&&<><button type="button" className="text-button" onClick={()=>setSteps(!steps)} aria-expanded={steps}>วิธีคำนวณ {steps?<ChevronUp size={14}/>:<ChevronDown size={14}/>}</button>
      {steps&&<ol className="density-steps">
        <li>a = {(edge*cmUnits[unit]).toExponential(4)} cm</li>
        <li>V = a³ = {(edge*cmUnits[unit])**3===0?'0':((edge*cmUnits[unit])**3).toExponential(4)} cm³</li>
        <li>m = ZM/Nₐ = {(z*Number(mass)/avogadro).toExponential(4)} g</li>
        <li>ρ = m/V = {result.toPrecision(4)} g/cm³</li>
      </ol>}
    </>}
    <p className="detail-caption">โมเดลรักษาสัดส่วนระหว่างขอบกับรัศมีและจำกัดขนาดที่แสดงเพื่อให้อยู่ในกรอบ ค่า Z ที่กรอกใช้สำหรับคำนวณ</p>
  </Section>
}

export function Education({topic,choice,p,s,m,activeAngle,onAngle,onDismiss,free,onDimension}:{topic:Topic;choice:Choice;
  p:Params;s:ModelSettings;m:SceneModel;activeAngle:number|null;onAngle:(i:number)=>void;onDismiss:()=>void;free:boolean;onDimension:(edgePm:number)=>void}){
  const t=topics.find(item=>item.id===topic)!
  const system=choice.system??systems[0]
  const cell=cubicCells.find(c=>c.id===choice.id)??cubicCells[0]
  const ion=ionic.find(i=>i.id===choice.id)??ionic[0]
  const hole=holeModels.find(h=>h.id===choice.id)??holeModels[0]
  const occ=occupancyData(s.hostType,s.holeType,s.fraction)
  const isCubic=['cubic','radius','apf','density','coordination'].includes(topic)&&choice.id!=='HCP'
  const center=centeringOf(topic,choice.id)
  const desc=topic==='systems'?system.desc:topic==='ionic'?ion.desc:topic==='lattice'?'หน่วยเซลล์เป็นปริมาตรที่นำมาวางซ้ำตามเวกเตอร์แลตทิซ จุดในแลตทิซแทนตำแหน่งสมมูลที่มองเห็นสภาพแวดล้อมซ้ำกัน':
    topic==='centering'||topic==='bravais'?centeringTips[center]:topic==='packing'?choice.id==='HCP'?'ชั้นที่สามอยู่ตรงกับชั้นแรก เกิดลำดับ ABAB… ในโครงสร้าง HCP':'ชั้นที่สามใช้ตำแหน่งใหม่ เกิดลำดับ ABCABC… ตามแนว [111] ของผลึก FCC':
    topic==='coordination'?'เลขโคออร์ดิเนชันคือจำนวนเพื่อนบ้านในระยะใกล้สุด การนับต้องรวมอนุภาคจากเซลล์ที่อยู่ติดกัน':
    topic==='holes'?'ช่องแทรกเกิดขึ้นระหว่างอนุภาคที่ล้อมรอบ เมื่อเปลี่ยนรัศมีไอออนกลาง จุดสัมผัสจะเปลี่ยนไป':
    topic==='occupancy'?'การบรรจุชิดมีช่องทรงสี่หน้าสองช่องและช่องทรงแปดหน้าหนึ่งช่องต่ออนุภาคโครงข่ายหนึ่งตัว':
    'ตำแหน่งของอะตอมในเซลล์เป็นตัวกำหนดจำนวนอะตอม แนวสัมผัส และปริมาตรที่อะตอมครอบครอง'
  return <div className="education-content">
    <div className="detail-intro"><div className="detail-eyebrow"><BookOpen size={15}/> ข้อมูลโครงสร้าง</div>
      <h2>{topic==='systems'?'ระบบ'+choice.th:choice.th}</h2><p className="english-name">{topic==='systems'?choice.en+' Crystal System':choice.en}{choice.code&&<span>{choice.code}</span>}</p><p className="detail-description">{desc}</p>
    </div>
    {m.selected&&<Section title="อนุภาคที่เลือก" icon={<Atom size={16}/>}>
      <div className="selection-title"><i style={{background:m.selected.color}}/>{m.selected.label}<button type="button" className="icon-button compact" aria-label="ล้างการเลือกอนุภาค" onClick={onDismiss}><X size={15}/></button></div>
      {s.sharingGuide!==null&&<p className="detail-caption">ทรงกลมตัวอย่างแสดงเฉพาะปริมาตรที่อยู่ในหน่วยเซลล์ที่กำลังนับ</p>}
      <Data items={[
        ...(m.selected.f?[['พิกัดเศษส่วน',m.selected.f.map(n=>Number(n.toFixed(3))).join(', ')] as [string,string]]:[]),
        ...(m.contacts.length?[['เพื่อนบ้านใกล้สุด',m.contacts.length] as [string,number]]:[]),
        ...(m.selected.contribution?[['ส่วนที่นับต่อเซลล์',m.selected.contribution===1?'1':'1 / '+1/m.selected.contribution] as [string,string]]:[]),
      ]}/>
      {m.contacts.length>0&&<div className="neighbor-count" aria-label="จำนวนเพื่อนบ้าน">{m.contacts.map((atom,i)=><span key={atom.id} title={atom.f?.join(', ')}>{i+1}</span>)}</div>}
    </Section>}
    {topic==='systems'&&<>
      <Section title="ความยาวขอบ" icon={<Ruler size={16}/>}>
        <div className="formula-tile geometry-equation">{free?<>a = {p[0]} · b = {p[1]} · c = {p[2]}</>:system.edges}</div>
        {!free&&<p className="detail-caption">a = {p[0]} · b = {p[1]} · c = {p[2]} หน่วยสัมพัทธ์</p>}
      </Section>
      <Section title="มุมระหว่างแกน" icon={<TriangleRight size={16}/>}>
        <div className="angle-rows">
          {angleSymbols.map((symbol,i)=><button key={symbol} type="button" aria-pressed={activeAngle===i} className={'angle-row'+(activeAngle===i?' on':'')} onClick={()=>onAngle(i)}>
            <span className="angle-symbol" style={{color:angleColors[i]}}>{symbol}</span>
            <span className="angle-pair">แกน {anglePairs[i].replace('–',' และ ')}</span>
            <b style={{color:angleColors[i]}}>{p[i+3]}°</b>
            <MoveUpRight size={13}/>
          </button>)}
        </div>
        {activeAngle!==null&&<p className="detail-caption">มุม {angleSymbols[activeAngle]} อยู่ระหว่างแกน {anglePairs[activeAngle]} กล้องกำลังมองตั้งฉากกับระนาบของแกนคู่นี้</p>}
        {(free||['monoclinic','rhombohedral','triclinic'].includes(choice.id))&&<p className="detail-caption">{free?'ค่าจากการสำรวจอิสระ':system.angles+' · ค่ามุมเอียงในภาพเป็นตัวอย่าง'}</p>}
      </Section>
      <Tip>{system.tip}</Tip>
      <Data items={[[ 'ตัวอย่าง',system.example],['ปริมาตรเซลล์',volume(lattice(p)!).toFixed(3)+' หน่วย³']]}/>
    </>}
    {topic==='lattice'&&<><Data items={[[ 'จำนวนเซลล์',s.repeat**3],['จุดแลตทิซในกริด',(s.repeat+1)**3]]}/><Tip>ช่องสีม่วงแสดงหน่วยเซลล์ที่เลือก ลองแยกออกจากกริด แล้วดูว่าการเลื่อนซ้ำสามทิศทางสร้างผลึกอย่างไร</Tip></>}
    {(topic==='bravais'||topic==='centering')&&<><Section title="ตำแหน่งจุดในเซลล์" icon={<Shapes size={16}/>}><Data items={[[ 'ชนิดเซนเตอริง',center],['จุดแลตทิซที่นับได้',{P:1,I:2,C:2,F:4,R:1}[center]],...(topic==='bravais'?[[ 'ขอบเซลล์',system.edges],['มุม',system.angles]] as [string,string][]:[])]}/></Section>
      <Tip>ระบบผลึกจำแนกจากสมมาตรของผลึก ส่วนแลตทิซบราเวจำแนกแบบแผนการเลื่อนซ้ำสามมิติ 14 แบบ</Tip></>}
    {isCubic&&<Section title="คุณสมบัติหน่วยเซลล์" icon={<Atom size={16}/>}>
      <Data items={[[ 'จำนวนอะตอมต่อเซลล์',cell.z],['เลขโคออร์ดิเนชัน',cell.cn],['APF',(packingFactor(cell)*100).toFixed(2)+'%'],['ตัวอย่าง',cell.example]]}/>
      {topic!=='density'&&<div className="formula-tile"><Formula value={topic==='radius'?cell.relation:topic==='apf'?String.raw`\mathrm{APF}=`+cell.apf:cell.count}/></div>}
    </Section>}
    {topic==='radius'&&<Tip>อะตอมสัมผัสกันตาม{cell.line} เลือกขั้นของการอนุมานเพื่อดูเส้นและระนาบที่เกี่ยวข้อง</Tip>}
    {topic==='apf'&&<Section title="ปริมาตรอะตอมเทียบกับช่องว่าง" icon={<Shapes size={16}/>}>
      <div className="formula-tile"><Formula value={String.raw`\mathrm{APF}=\frac{Z(4\pi r^3/3)}{a^3}`}/></div>
      <div className="apf-chart">{cubicCells.map(c=>{
        const n=packingFactor(c)*100
        return <div key={c.id} className={c.id===choice.id?'active':''}><span>{c.id}</span><div role="meter" aria-label={'APF '+c.id} aria-valuenow={n} aria-valuemin={0} aria-valuemax={100}><i style={{width:n+'%'}}/></div><b>{n.toFixed(2)}%</b></div>
      })}</div>
      <p className="detail-caption">สีม่วงคือปริมาตรทรงกลมในเซลล์ สีพื้นคือช่องว่างระหว่างทรงกลม</p>
    </Section>}
    {topic==='density'&&<DensityCalculator cell={cell} onDimension={onDimension}/>}
    {(topic==='packing'||topic==='coordination'&&choice.id==='HCP')&&<>
      <Section title="การบรรจุชิดอุดมคติ" icon={<Shapes size={16}/>}><Data items={[[ 'ลำดับการซ้อนชั้น',choice.id==='CCP'?'ABCABC…':'ABAB…'],['เลขโคออร์ดิเนชัน',12],['APF','74.05%']]}/></Section>
      <Tip>เพื่อนบ้านใกล้สุดอยู่ในชั้นเดียวกัน 6 ตัว ชั้นบน 3 ตัว และชั้นล่าง 3 ตัว</Tip>
    </>}
    {topic==='holes'&&<>
      <Section title="รูปทรงและขนาดช่อง" icon={<Shapes size={16}/>}><Data items={[[ 'จำนวนไอออนรอบช่อง',hole.cn],['มุมที่ศูนย์กลาง',hole.angle],['ช่วงอัตราส่วนโดยประมาณ',hole.range],['รัศมีพอดีช่อง',hole.limit.toFixed(3)],['ตัวอย่าง',hole.example]]}/></Section>
      <Tip>กฎอัตราส่วนรัศมีใช้ทำนายแนวโน้มจากทรงกลมแข็ง โครงสร้างจริงยังขึ้นกับพันธะ ขั้ว และพลังงานของผลึก</Tip>
    </>}
    {topic==='occupancy'&&<><Section title="อัตราส่วนในซูเปอร์เซลล์" icon={<Shapes size={16}/>}><Data items={[[ 'อนุภาคโครงข่าย A',occ.hosts],['จำนวนช่องทั้งหมด',occ.total],['อนุภาค B ที่เติม',occ.filled],['สูตรอย่างง่าย',occ.formula]]}/></Section><Tip>ซูเปอร์เซลล์ประกอบด้วย 3 หน่วยเซลล์ ตำแหน่งที่เติมแสดงตัวอย่างแบบแผนคาบหนึ่งที่ให้สัดส่วนตามต้องการ</Tip></>}
    {topic==='ionic'&&<>
      <Section title="องค์ประกอบในหน่วยเซลล์" icon={<Atom size={16}/>}>
        <Data items={[[ 'สูตรเคมี',ion.formula],['ไอออนบวก : ลบ',ion.z.join(' : ')],['CN บวก : ลบ',ion.cn.join(' : ')]]}/>
        <div className="formula-tile">{ion.z[0]} {ion.labels[0]} : {ion.z[1]} {ion.labels[1]} → {ion.formula}</div>
      </Section><Tip>{ion.tip}</Tip>
      <p className="detail-caption">รัศมีเริ่มต้นเป็นสัดส่วนเพื่อให้มองเห็นตำแหน่งไอออนชัดเจน</p>
    </>}
    <div className="reference-line"><BookOpen size={14}/><span>เอกสารเรียนหน้า {t.chapter.pages}</span></div>
  </div>
}
export function QuizPlaceholder(){
  return <div className="empty-details"><CircleHelp size={24}/><h3>แบบฝึกหัดจากโมเดล 3D</h3><p>หมุนและซูมเพื่อสำรวจโมเดลก่อนเลือกคำตอบ</p><Info size={15}/></div>
}

