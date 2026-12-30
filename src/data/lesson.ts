import { bravais, bravaisCodes, centeringNames, centeringThai, cubicCells, holeModels, ionic, systems, type System } from './models'
import { lattice, type Centering, type Params } from '../geometry/lattice'
import type { Topic } from './chapters'

export type Choice={id:string;th:string;en:string;code?:string;system?:System}
export function choicesFor(topic:Topic):Choice[]{
  switch(topic){
    case 'systems': return systems.map(system=>({...system,system}))
    case 'lattice': return [{id:'lattice',th:'แลตทิซและหน่วยเซลล์',en:'Crystal Lattice & Unit Cell'}]
    case 'centering': return (['P','C','I','F'] as const).map(id=>({id,th:centeringThai[id],en:centeringNames[id],code:id}))
    case 'bravais': return bravais.map(({id,c,system},i)=>({id,th:system.th,en:c==='R'?'Rhombohedral':centeringNames[c]+' '+system.en,code:bravaisCodes[i],system}))
    case 'packing': return [{id:'HCP',th:'การบรรจุชิดแบบเฮกซะโกนัล',en:'Hexagonal Close Packing',code:'HCP'},{id:'CCP',th:'การบรรจุชิดแบบลูกบาศก์',en:'Cubic Close Packing',code:'CCP'}]
    case 'holes': return holeModels.map(h=>({...h,code:h.id==='tetra'?'Tₕ':h.id==='octa'?'Oₕ':'CN 8'}))
    case 'ionic': return ionic.map(m=>({...m,code:m.formula}))
    case 'occupancy': return [{id:'occupancy',th:'การเติมไอออนในช่องว่าง',en:'Interstitial Site Occupancy'}]
    case 'coordination': return [...cubicCells.map(c=>({...c,code:c.id})),{id:'HCP',th:'การบรรจุชิดแบบเฮกซะโกนัล',en:'Hexagonal Close Packing',code:'HCP'}]
    default:return cubicCells.map(c=>({...c,code:c.id}))
  }
}

export function adjustSystem(system:System,previous:Params,index:number,value:number,free:boolean):Params|null{
  const p=[...previous] as Params
  p[index]=value
  if(!free){
    if(index<3){
      if(system.id==='cubic'||system.id==='rhombohedral') p[0]=p[1]=p[2]=value
      if((system.id==='tetragonal'||system.id==='hexagonal')&&index<2) p[0]=p[1]=value
      if(['orthorhombic','monoclinic'].includes(system.id)&&new Set(p.slice(0,3)).size<3) return null
      if(['tetragonal','hexagonal'].includes(system.id)&&p[0]===p[2]) return null
    } else {
      if(system.id==='rhombohedral') p[3]=p[4]=p[5]=value
      if(['monoclinic','rhombohedral'].includes(system.id)&&value===90) return null
    }
  }
  return lattice(p)?p:null
}
export function lockedParam(system:System,index:number){
  if(index<3) return index>0&&(['cubic','rhombohedral'].includes(system.id)||index===1&&['tetragonal','hexagonal'].includes(system.id))
  return !(system.id==='triclinic'||system.id==='monoclinic'&&index===4||system.id==='rhombohedral'&&index===3)
}
export const centeringOf=(topic:Topic,choice:string):Centering=>topic==='centering'?choice as Centering:bravais.find(x=>x.id===choice)?.c??'P'

export const derivations=[
  ['เลือกโครงสร้าง','อะตอมสัมผัสกันตามขอบลูกบาศก์','ขอบเชื่อมศูนย์กลางของอะตอมสองตัว','การหาแนวสัมผัสใช้ขอบโดยตรง','ขอบประกอบด้วยรัศมีสองส่วน','ความยาวขอบเท่ากับสองเท่าของรัศมี'],
  ['เลือกโครงสร้าง','อะตอมมุมสองตัวสัมผัสกับอะตอมกลางตัว','แนวสัมผัสคือเส้นทแยงมุมผ่านกลางเซลล์','แยกเป็นขอบ a กับแนวทแยงมุมบนหน้า √2a','พีทาโกรัสให้ d² = a² + (√2a)² = 3a²','แนวสัมผัสยาว 4r จึงได้ a = 4r/√3'],
  ['เลือกโครงสร้าง','อะตอมมุมสองตัวสัมผัสกับอะตอมกลางหน้า','แนวสัมผัสคือเส้นทแยงมุมบนหน้า','กางสามเหลี่ยมมุมฉากที่มีขอบสองด้านยาว a','พีทาโกรัสให้ d² = a² + a² = 2a²','แนวสัมผัสยาว 4r จึงได้ a = 2√2r'],
]

