import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, Atom, BookOpen, Box, Calculator, ChevronDown, ChevronRight, ChevronsUpDown, CircleHelp, FlaskConical, GitCompareArrows, Layers3, Menu, Moon, Network, PanelLeftClose, PanelLeftOpen, Search, Sun, X } from 'lucide-react'
import { animate, MotionConfig, motion } from 'motion/react'
import { chapters, topics, type Topic } from './data/chapters'
import { choicesFor } from './data/lesson'
import { holeModels, systems } from './data/models'
import { angleAxes, cross, len, type Params, type Vec } from './geometry/lattice'
import { buildScene, defaults, fccViewingDirection, startingParams, type ModelSettings } from './geometry/scene'
import { directions, IconButton, Viewer } from './components/Viewer'
import type { CameraCommand } from './components/CrystalCanvas'
import { Education } from './components/Education'
import { GeometryControls, LessonControls, SystemPrism } from './components/Controls'
import { ModelPicker } from './components/ModelPicker'
import { Comparison, QuizPanel, questions } from './components/StudyModes'

const icons={box:Box,calculator:Calculator,layers:Layers3,network:Network}
type Tab='learn'|'compare'|'quiz'
type Route={topic:Topic;choice:string}
const pageCopy:Partial<Record<Topic,{en:string;description:string}>>={
  systems:{en:'The Seven Crystal Systems',description:'สำรวจรูปทรงของหน่วยเซลล์ผ่านความยาวขอบและมุมระหว่างแกนผลึก'},
  lattice:{en:'Crystal Lattice & Unit Cell',description:'แยกหน่วยเซลล์หนึ่งหน่วย แล้วดูการทำซ้ำในสามมิติ'},
  centering:{en:'Lattice Centering',description:'เปรียบเทียบตำแหน่งจุดที่มุม กลางฐาน กลางตัว และกลางหน้า'},
  bravais:{en:'The 14 Bravais Lattices',description:'สำรวจการจัดจุดแลตทิซที่เป็นไปได้ในสามมิติ แยกตามระบบผลึก'},
  cubic:{en:'Cubic Unit Cells',description:'เปรียบเทียบ SC, BCC และ FCC แล้วนับส่วนของอะตอมที่อยู่ในเซลล์'},
  radius:{en:'Edge Length & Atomic Radius',description:'ติดตามแนวสัมผัสของอะตอมและที่มาของความสัมพันธ์ระหว่าง a กับ r'},
  apf:{en:'Atomic Packing Factor',description:'สำรวจสัดส่วนของเซลล์ที่อะตอมครอบครองด้วยภาพตัดสามมิติ'},
  density:{en:'Unit Cell Density',description:'ใช้มวลและปริมาตรของหน่วยเซลล์คำนวณความหนาแน่นของผลึก'},
  packing:{en:'Close-Packed Layers',description:'สร้างการซ้อนแบบ ABAB และ ABCABC ทีละชั้น'},
  coordination:{en:'Coordination Number',description:'เลือกอนุภาคเพื่อดูและนับเพื่อนบ้านใกล้สุด'},
  holes:{en:'Interstitial Holes',description:'เทียบรูปทรงช่องแทรกและทดลองปรับขนาดไอออนกลาง'},
  occupancy:{en:'Interstitial Site Occupancy',description:'ปรับสัดส่วนการเติมช่องและคำนวณสูตรอย่างง่าย'},
  ionic:{en:'Ionic Crystal Structures',description:'ประกอบผลึกไอออนิกและตรวจสอบตำแหน่งในแต่ละระดับความสูง'},
}
function readRoute():Route{
  const [t,c]=location.hash.slice(1).split('/')
  const topic=topics.find(v=>v.id===t)?.id??'systems'
  const choices=choicesFor(topic)
  return {topic,choice:choices.find(v=>v.id===c)?.id??(topic==='density'?'FCC':choices[0].id)}
}
function readStorage<T,>(key:string,fallback:T):T{
  try{return JSON.parse(localStorage.getItem(key)??'null')??fallback}catch{return fallback}
}
function storeValue(key:string,value:unknown){
  try{localStorage.setItem(key,JSON.stringify(value))}catch{/* the current session stays usable */}
}
function fresh(topic:Topic,choice:string){
  const s=defaults(topic)
  if(topic==='holes') s.ratio=holeModels.find(h=>h.id===choice)?.limit??.225
  if(topic==='coordination') {s.bonds=true;s.poly=true}
  if(topic==='ionic') s.bonds=true
  return s
}
function App(){
  const [route,setRoute]=useState(readRoute)
  const [tab,setTab]=useState<Tab>('learn'),[dark,setDark]=useState(()=>readStorage('crystal-theme',false))
  const [collapsed,setCollapsed]=useState(false),[mobileNav,setMobileNav]=useState(false),[mobileDetails,setMobileDetails]=useState(false)
  const [visited,setVisited]=useState<string[]>(()=>readStorage('crystal-visited',[]))
  const [quizDone,setQuizDone]=useState<number[]>(()=>readStorage('crystal-quiz',[]))
  const [search,setSearch]=useState('')
  const [opened,setOpened]=useState<string[]>(()=>[topics.find(t=>t.id===route.topic)!.chapter.id])
  const [index,setIndex]=useState(0),[answer,setAnswer]=useState<number|null>(null),[score,setScore]=useState(0)
  const question=questions[index]
  const topic=tab==='quiz'?question.topic:route.topic
  const choiceId=tab==='quiz'?question.choice:route.choice
  const options=useMemo(()=>choicesFor(topic),[topic])
  const choice=options.find(c=>c.id===choiceId)??options[0]
  const item=topics.find(t=>t.id===topic)!
  const [settings,setSettings]=useState(()=>fresh(route.topic,route.choice))
  const [separation,setSeparation]=useState(0)
  const [params,setParams]=useState<Params>(()=>startingParams(route.topic,route.choice))
  const [free,setFree]=useState(false),[activeAngle,setActiveAngle]=useState<number|null>(null),[selection,setSelection]=useState<string|null>(null)
  const [command,setCommand]=useState<CameraCommand>({direction:directions.iso,serial:0})
  const [densityEdge,setDensityEdge]=useState(558.8)
  const timers=useRef<ReturnType<typeof setTimeout>[]>([])
  const cancelTimers=useCallback(()=>{timers.current.forEach(clearTimeout);timers.current=[]},[])
  const aim=useCallback((direction:Vec,fit?:number)=>setCommand(old=>({direction,fit,serial:old.serial+1})),[])
  const change=useCallback((next:Partial<ModelSettings>)=>setSettings(old=>({...old,...next})),[])
  const reset=(next:Route)=>{
    cancelTimers()
    setSettings(fresh(next.topic,next.choice));setParams(startingParams(next.topic,next.choice))
    setSelection(null);setActiveAngle(null);setFree(false);aim(directions.iso)
    if(next.topic==='density') setDensityEdge(558.8)
  }
  const model=useMemo(()=>{
    const relativeEdge=Math.min(1.45,Math.max(.66,densityEdge/558.8))
    const dimensions:Params=topic==='density'?[relativeEdge,relativeEdge,relativeEdge,90,90,90]:params
    return buildScene(topic,choiceId,dimensions,{...settings,separation},selection)
  },[topic,choiceId,params,settings,selection,densityEdge,separation])
  useEffect(()=>{
    const animation=animate(separation,settings.separated?1:0,{
      duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:.42,
      ease:'easeInOut',onUpdate:setSeparation,
    })
    return ()=>animation.stop()
    // Restart from the current offset when the target changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[settings.separated])
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';storeValue('crystal-theme',dark)},[dark])
  useEffect(()=>{storeValue('crystal-visited',visited)},[visited])
  useEffect(()=>{storeValue('crystal-quiz',quizDone)},[quizDone])
  useEffect(()=>{
    function hashed(){
      const next=readRoute()
      setRoute(next);setTab('learn');reset(next)
      const chapter=topics.find(t=>t.id===next.topic)!.chapter.id
      setOpened(prev=>prev.includes(chapter)?prev:[...prev,chapter])
    }
    window.addEventListener('hashchange',hashed)
    return ()=>{window.removeEventListener('hashchange',hashed);cancelTimers()}
    // The handler uses state setters and stable event helpers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[aim,cancelTimers])
  useEffect(()=>{
    if(tab==='learn') setVisited(prev=>prev.includes(route.topic)?prev:[...prev,route.topic])
  },[route.topic,tab])
  useEffect(()=>{
    const close=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){setMobileNav(false);setMobileDetails(false)}
    }
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[])
  function navigate(id:Topic,selected?:string){
    const next={topic:id,choice:selected??(id==='density'?'FCC':choicesFor(id)[0].id)}
    reset(next)
    if(id!==route.topic||tab!=='learn') window.scrollTo({top:0})
    setRoute(next);setTab('learn');setSearch('');setMobileNav(false);setMobileDetails(false)
    const chapter=topics.find(t=>t.id===id)!.chapter.id
    setOpened(prev=>prev.includes(chapter)?prev:[...prev,chapter])
    if(location.hash!=='#'+id+'/'+next.choice) history.pushState(null,'','#'+id+'/'+next.choice)
  }
  function mode(next:Tab){
    if(tab===next)return
    setTab(next);setMobileNav(false);window.scrollTo({top:0})
    if(next==='learn')reset(route)
    if(next==='quiz'){
      setAnswer(null);setScore(0);setIndex(0)
      reset({topic:questions[0].topic,choice:questions[0].choice})
      change({axes:false,angles:false,diagonal:false,labels:false,bonds:false,poly:false})
    }
  }
  function focusAngle(i:number){
    if(!model.basis)return
    if(activeAngle===i){setActiveAngle(null);aim(directions.iso);return}
    const [a,b]=angleAxes[i]
    const direction=cross(model.basis[a],model.basis[b])
    setActiveAngle(i)
    if(Math.abs(direction[1])/len(direction)>.9999) direction[2]=.002
    aim(direction)
  }
  function align(){
    if(topic==='packing'){aim([1.7,2.8,4.6]);return}
    if(!model.diagonal)return
    const [[ax,ay,az],[bx,by,bz],[cx,cy,cz]]=model.diagonal
    const normal=cross([bx-ax,by-ay,bz-az],[cx-ax,cy-ay,cz-az])
    aim(len(normal)>.01?normal[1]===0?normal:[normal[0],normal[1],normal[2]+.002]:directions.front)
  }
  function repeat(){
    cancelTimers()
    const wait=matchMedia('(prefers-reduced-motion: reduce)').matches?130:680
    change({repeat:Math.max(2,settings.repeat),separated:true})
    timers.current=[
      setTimeout(()=>change({separated:false}),wait),
      setTimeout(()=>change({repeat:1,separated:false}),wait*2),
      setTimeout(()=>change({repeat:2,separated:false}),wait*3),
      setTimeout(()=>change({repeat:3,separated:false}),wait*4),
    ]
  }
  function count(){
    cancelTimers();change({counting:1,mode:'cut',sharingGuide:null,atoms:true,neighbors:false})
    const speed=matchMedia('(prefers-reduced-motion: reduce)').matches?150:620
    timers.current=[2,3,4].map((x,i)=>setTimeout(()=>change({counting:x}),(i+1)*speed))
  }
  function nextQuestion(){
    const next=(index+1)%questions.length
    const q=questions[next]
    if(next===0) setScore(0)
    setIndex(next);setAnswer(null);reset({topic:q.topic,choice:q.choice})
    change({axes:false,angles:false,diagonal:false,labels:false,bonds:false,poly:false})
  }
  function answerQuestion(i:number){
    if(answer!==null)return
    setAnswer(i)
    if(i===question.correct){setScore(score+1);setQuizDone(prev=>prev.includes(index)?prev:[...prev,index])}
    if(question.angle!==undefined){change({angles:true,axes:true});focusAngle(question.angle)}
    if(question.topic==='cubic') count()
    if(question.topic==='radius'){change({step:5,diagonal:true});align()}
    if(question.topic==='coordination')change({bonds:true,poly:true})
    if(question.topic==='holes'||question.topic==='ionic')change({poly:true,bonds:true})
    if(question.direction)aim(question.direction)
    if(question.topic==='packing')change({layerCount:4})
  }
  function setChoice(id:string){
    if(id===choiceId)return
    if(topic==='packing'){
      const next={topic,choice:id}
      history.pushState(null,'','#'+topic+'/'+id)
      setRoute(next);setSelection(null);setActiveAngle(null);change({fccGuide:false});return
    }
    if(['density','radius','apf','cubic','coordination'].includes(topic)){
      const next={topic,choice:id}
      setRoute(next);setSelection(null);cancelTimers();change({counting:0,step:0,sharingGuide:null})
      history.pushState(null,'','#'+topic+'/'+id);return
    }
    navigate(topic,id)
  }
  const query=search.toLowerCase().trim()
  const results=query?topics.flatMap<{topic:Topic;th:string;label:string;id?:string}>(t=>{
    const sectionMatch=[t.name,t.chapter.name,t.chapter.id,t.chapter.en,pageCopy[t.id]?.en].some(name=>name?.toLowerCase().includes(query))
    const matches=choicesFor(t.id).filter(c=>[c.en,c.th,c.code].some(name=>name?.toLowerCase().includes(query)))
    return sectionMatch?[{topic:t.id,th:t.name,label:t.chapter.id,id:undefined}]:
      matches.map(c=>({topic:t.id,th:c.th,label:c.en,id:c.id}))
  }).slice(0,14):[]
  const hiddenQuiz=tab==='quiz'&&answer===null
  const lessonInfo=pageCopy[topic]!
  const progress=Math.round(100*visited.length/topics.length)
  const title=tab==='compare'?'เปรียบเทียบโครงสร้าง':tab==='quiz'?'ทดสอบความเข้าใจ':item.name
  const sub=tab==='compare'?'หมุนโมเดลพร้อมกันและเทียบคุณสมบัติของโครงสร้างสองหรือสามแบบ':
    tab==='quiz'?'ตอบคำถามจากโครงสร้างสามมิติและดูคำอธิบายหลังเลือกคำตอบ':lessonInfo.description
  return <MotionConfig reducedMotion="user">
    <header className="site-header">
      <div className="header-left">
        <button type="button" className="icon-button mobile-menu" aria-label="เปิดสารบัญ" onClick={()=>setMobileNav(!mobileNav)}><Menu size={21}/></button>
        <button type="button" className="brand" onClick={()=>navigate('systems','cubic')}>
          <img src={import.meta.env.BASE_URL+'crystal.svg'} alt="" width="38" height="38"/>
          <span><b>Crystal<span> Lab</span></b><small>ห้องเรียนผลึก 3D</small></span>
        </button>
      </div>
      <nav className="main-tabs" aria-label="โหมดการเรียน">
        {([['learn','เรียนรู้',BookOpen],['compare','เปรียบเทียบ',GitCompareArrows],['quiz','แบบทดสอบ',CircleHelp]] as const).map(([id,label,Icon])=>
          <button type="button" key={id} className={tab===id?'on':''} aria-current={tab===id?'page':undefined} onClick={()=>mode(id)}><Icon size={16}/><span>{label}</span></button>)}
      </nav>
      <div className="header-end"><span className="course-tag"><FlaskConical size={15}/> เคมีสถานะของแข็ง</span>
        <IconButton label={dark?'เปิดธีมสว่าง':'เปิดธีมมืด'} onClick={()=>setDark(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</IconButton>
      </div>
    </header>
    <div className={'app-layout'+(collapsed?' sidebar-collapsed':'')}>
      {mobileNav&&<button type="button" className="drawer-backdrop" aria-label="ปิดสารบัญ" onClick={()=>setMobileNav(false)}/>}
      <aside className={'sidebar'+(mobileNav?' mobile-open':'')} aria-label="สารบัญบทเรียน">
        <div className="sidebar-top"><div><div className="sidebar-label">สารบัญบทเรียน</div><p>บทที่ 5 · ของแข็ง</p></div>
          <button type="button" className="icon-button compact sidebar-collapse" aria-expanded={!collapsed} aria-label={collapsed?'ขยายสารบัญ':'ย่อสารบัญ'} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<PanelLeftOpen size={17}/>:<PanelLeftClose size={17}/>}</button>
          <button type="button" className="icon-button compact sidebar-close" aria-label="ปิดสารบัญ" onClick={()=>setMobileNav(false)}><X size={17}/></button>
        </div>
        <label className="search-box"><Search size={16}/><input aria-label="ค้นหาบทเรียน" placeholder="ค้นหาบทเรียน..." value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button type="button" aria-label="ล้างคำค้น" onClick={()=>setSearch('')}><X size={13}/></button>}</label>
        <nav className="chapters" aria-label="เลือกหัวข้อ">
          {query?<div className="search-results">{results.length?results.map((r,i)=><button key={i} type="button" onClick={()=>navigate(r.topic,r.id)}><span>{r.th}</span><small>{r.label}</small></button>):<p>ไม่พบหัวข้อที่ตรงกัน</p>}</div>:
          chapters.map(ch=>{
            const Icon=icons[ch.icon],open=opened.includes(ch.id),isActive=item.chapter.id===ch.id&&tab==='learn'
            return <div key={ch.id} className="chapter">
              <button type="button" className={'chapter-button'+(isActive?' on':'')} title={ch.name} aria-expanded={open} onClick={()=>{
                if(collapsed)setCollapsed(false)
                setOpened(prev=>prev.includes(ch.id)&&!collapsed?prev.filter(id=>id!==ch.id):prev.includes(ch.id)?prev:[...prev,ch.id])
              }}><span className="chapter-icon"><Icon size={17}/></span><span className="chapter-text"><small>{ch.id}</small><b>{ch.name}</b></span><ChevronDown size={13} className={open?'chevron-open':''}/></button>
              {open&&<div className="chapter-topics">{ch.topics.map(t=><button type="button" key={t.id} aria-current={tab==='learn'&&route.topic===t.id?'page':undefined}
                className={tab==='learn'&&route.topic===t.id?'on':''} onClick={()=>navigate(t.id)}><i/>{t.name}{tab==='learn'&&route.topic===t.id&&<ChevronRight size={13}/>}</button>)}</div>}
            </div>
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="progress-box"><span className="progress-icon"><Atom size={16}/></span><div><b>ความคืบหน้าของคุณ</b><p>{visited.length} / {topics.length} หัวข้อ · {quizDone.length} / {questions.length} ข้อ</p></div><strong>{progress}%</strong><div className="progress-track"><i style={{width:progress+'%'}}/></div></div>
          <div className="sidebar-foot"><span className="status-dot"/> Solid State Chemistry</div>
        </div>
      </aside>
      <main className="main-content" id="main">
        <div className="breadcrumbs"><BookOpen size={15}/><span>บทที่ 5 ของแข็ง</span><ChevronRight size={13}/><span>{tab==='learn'?item.chapter.id+' '+item.chapter.name:tab==='compare'?'เปรียบเทียบ':'แบบทดสอบ'}</span></div>
        <div className="page-title">
          <div><h1>{title}</h1><p>{sub}</p></div>
          {tab==='learn'&&<span className="page-ref"><BookOpen size={14}/> หน้า {item.chapter.pages}</span>}
        </div>
        {tab==='compare'?<Comparison dark={dark}/>:<div className="workspace-grid">
          <div className="workspace-main">
            <Viewer key={tab} topic={topic} choice={choice} s={settings} m={model} change={change}
              onPick={id=>{
                setSelection(id&&id!==model.selected?.id?id:'')
                if(topic==='cubic'&&id&&id!==selection&&settings.sharingGuide===null)change({neighbors:true})
              }} onAngle={focusAngle} activeAngle={activeAngle} command={command} aim={aim} quiz={hiddenQuiz} dark={dark} densityEdge={densityEdge}/>
            {tab==='learn'&&<motion.div className="workspace-lessons" initial={{opacity:.75}} animate={{opacity:1}} transition={{duration:.18}}>
              <ModelPicker topic={topic} choice={choiceId} choices={options} pick={setChoice}/>
              {topic==='systems'&&<>
                <SystemPrism id={choiceId} prism={settings.prism} change={change}/>
                <GeometryControls key={choiceId} system={choice.system??systems[0]} params={params} setParams={setParams} free={free} setFree={setFree}/>
              </>}
              <LessonControls topic={topic} choice={choiceId} s={settings} change={change} setChoice={setChoice} onAlign={align} onTop={()=>aim(fccViewingDirection)} animateRepeat={repeat} animateCount={count}/>
            </motion.div>}
          </div>
          {mobileDetails&&<button className="drawer-backdrop details-backdrop" type="button" aria-label="ปิดข้อมูลโครงสร้าง" onClick={()=>setMobileDetails(false)}/>}
          <aside id="education-panel" className={'education-panel'+(mobileDetails?' details-open':'')} aria-label={tab==='quiz'?'คำถาม':'ข้อมูลโครงสร้าง'}>
            <button type="button" className="icon-button close-details" aria-label="ปิดข้อมูล" onClick={()=>setMobileDetails(false)}><X size={19}/></button>
            {tab==='quiz'?<QuizPanel index={index} answer={answer} onAnswer={answerQuestion} onNext={nextQuestion} score={score}/>:
              <Education topic={topic} choice={choice} p={params} s={settings} m={model} activeAngle={activeAngle} onAngle={focusAngle}
                onDismiss={()=>{setSelection('');if(settings.sharingGuide!==null)change({sharingGuide:null,neighbors:false})}} free={free} onDimension={setDensityEdge}/>}
          </aside>
          <button type="button" className="mobile-details-button primary-button" aria-controls="education-panel" aria-expanded={mobileDetails} onClick={()=>setMobileDetails(!mobileDetails)}>
            {tab==='quiz'?<CircleHelp size={17}/>:<BookOpen size={17}/>} {tab==='quiz'?'เปิดคำถาม':'ข้อมูลโครงสร้าง'} {mobileDetails?<ArrowDown size={16}/>:<ChevronsUpDown size={16}/>}
          </button>
        </div>}
      </main>
    </div>
  </MotionConfig>
}
export default App

