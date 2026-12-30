import { centers, octahedral, tetrahedral, radiusFactor, apf, type Params, type Site, type Vec, type Centering } from '../geometry/lattice'

export const systems = [
  {id:'cubic',th:'ลูกบาศก์',en:'Cubic',p:[1,1,1,90,90,90],edges:'a = b = c',angles:'α = β = γ = 90°',desc:'หน่วยเซลล์มีขอบยาวเท่ากันทั้งสามแกน และแกนทุกคู่ตั้งฉากกัน จึงเกิดรูปทรงลูกบาศก์ที่สมมาตรทั้งสามมิติ',tip:'จำว่า “ขอบเท่ากัน มุมฉากทุกมุม”',example:'NaCl, Cu, α-Fe'},
  {id:'tetragonal',th:'เตตระโกนัล',en:'Tetragonal',p:[1,1,1.5,90,90,90],edges:'a = b ≠ c',angles:'α = β = γ = 90°',desc:'ฐานเป็นสี่เหลี่ยมจัตุรัส แกนตั้งฉากทั้งสามคู่ และความสูงต่างจากความยาวด้านฐาน',tip:'นึกถึงลูกบาศก์ที่ยืดหรือหดตามแกน c',example:'SnO₂ (แคสซิเทอไรต์)'},
  {id:'orthorhombic',th:'ออร์โธรอมบิก',en:'Orthorhombic',p:[1.35,.8,1.12,90,90,90],edges:'a, b, c ต่างกัน',angles:'α = β = γ = 90°',desc:'แกนทุกคู่ตั้งฉากกัน ขอบทั้งสามมีความยาวต่างกัน จึงเห็นรูปกล่องสี่เหลี่ยมมุมฉาก',tip:'เทียบความกว้าง ความลึก และความสูงของกล่อง',example:'กำมะถันแอลฟา (α-S₈)'},
  {id:'monoclinic',th:'โมโนคลินิก',en:'Monoclinic',p:[1.25,.83,1.45,90,110,90],edges:'a, b, c โดยทั่วไปต่างกัน',angles:'α = γ = 90°, β ≠ 90°',desc:'ในระบบแกน b เฉพาะ (unique-b) แกน b ตั้งฉากกับระนาบ a–c ส่วนมุม β ในระนาบนั้นต่างจาก 90°',tip:'กด β เพื่อมองตั้งฉากกับระนาบ a–c',example:'ยิปซัม (CaSO₄·2H₂O)'},
  {id:'hexagonal',th:'เฮกซะโกนัล',en:'Hexagonal',p:[1,1,1.48,90,90,120],edges:'a = b ≠ c',angles:'α = β = 90°, γ = 120°',desc:'ฐานของเซลล์ปฐมภูมิเป็นสี่เหลี่ยมขนมเปียกปูนที่มีมุม 120° ปริซึมหกเหลี่ยมใช้พื้นที่ฐานเท่ากับเซลล์ปฐมภูมิสามเซลล์',tip:'มองลงตามแกน c เพื่อเห็นมุม γ ชัดเจน',example:'Mg, Zn'},
  {id:'rhombohedral',th:'รอมโบฮีดรัล',en:'Rhombohedral',p:[1,1,1,74,74,74],edges:'a = b = c',angles:'α = β = γ ≠ 90°',desc:'เซลล์นี้ใช้แกนรอมโบฮีดรัลสำหรับแลตทิซ hR ในระบบไตรโกนัล ผลึกไตรโกนัลบางชนิดใช้แลตทิซ hP ได้เช่นกัน',tip:'ขอบเท่ากันเหมือนลูกบาศก์ ส่วนมุมเอียงเท่ากันทั้งสามมุม',example:'แคลไซต์ (CaCO₃)'},
  {id:'triclinic',th:'ไตรคลินิก',en:'Triclinic',p:[1.25,.95,1.42,72,103,79],edges:'ไม่มีเงื่อนไขบังคับให้เท่ากัน',angles:'ไม่มีมุมที่สมมาตรกำหนด',desc:'สมมาตรของระบบนี้ไม่กำหนดความเท่ากันของขอบหรือมุม ตัวอย่างใช้ความยาวต่างกันและมุมเอียงสามค่าต่างกัน',tip:'เลือก α, β และ γ ทีละมุมเพื่อดูระนาบของแต่ละคู่แกน',example:'คอปเปอร์ซัลเฟตเพนตะไฮเดรต (CuSO₄·5H₂O)'},
] as const
export type System = typeof systems[number]
export const systemParams = (s:System) => [...s.p] as Params
export const speciesColors = ['#7956eb','#21b4a2','#f2a74b','#e67b9e']
export const angleColors = ['#df5776','#16967d','#5375ed']
export const axesColors = ['#8759ee','#14a998','#ee9861']
export const angleSymbols = ['α','β','γ']
export const anglePairs = ['b–c','a–c','a–b']

export const centeringNames:Record<Centering,string> = {P:'Primitive',C:'Base-centered',I:'Body-centered',F:'Face-centered',R:'Rhombohedral'}
export const centeringThai:Record<Centering,string> = {P:'แบบปฐมฐาน',C:'แบบกลางฐาน',I:'แบบกลางตัว',F:'แบบกลางหน้า',R:'แบบรอมโบฮีดรัล'}
export const centeringTips:Record<Centering,string> = {P:'จุดแลตทิซอยู่ที่มุมทั้งแปด',C:'เพิ่มจุดกึ่งกลางหน้าฐานสองหน้าที่ขนานกับระนาบ ab',I:'เพิ่มจุดหนึ่งจุดที่กึ่งกลางเซลล์',F:'เพิ่มจุดที่กึ่งกลางทุกหน้าของเซลล์',R:'เซลล์ปฐมภูมิบนแกนรอมโบฮีดรัล'}
const allowed:Centering[][]=[['P','I','F'],['P','I'],['P','C','I','F'],['P','C'],['P'],['R'],['P']]
export const bravais = systems.flatMap((system,i)=>allowed[i].map(c=>({id:system.id+'-'+c,system,c})))
export const bravaisCodes=['cP','cI','cF','tP','tI','oP','oC','oI','oF','mP','mC','hP','hR','aP']

export const cubicCells = [
  {id:'SC',th:'ลูกบาศก์อย่างง่าย',en:'Simple Cubic',c:'P',z:1,cn:6,example:'Po (พอโลเนียมแอลฟา)',relation:'a=2r',line:'ขอบลูกบาศก์',count:'8\u005Ctimes\u005Cfrac{1}{8}=1',apf:'\u005Cfrac{\u005Cpi}{6}'},
  {id:'BCC',th:'ลูกบาศก์กลางตัว',en:'Body-Centered Cubic',c:'I',z:2,cn:8,example:'α-Fe, W',relation:'a=\u005Cfrac{4r}{\u005Csqrt{3}}',line:'ทแยงมุมผ่านกลางเซลล์',count:'8\u005Ctimes\u005Cfrac{1}{8}+1=2',apf:'\u005Cfrac{\u005Csqrt{3}\u005Cpi}{8}'},
  {id:'FCC',th:'ลูกบาศก์กลางหน้า',en:'Face-Centered Cubic',c:'F',z:4,cn:12,example:'Cu, Ag, Ca',relation:'a=2\u005Csqrt{2}r',line:'ทแยงมุมบนหน้า',count:'8\u005Ctimes\u005Cfrac{1}{8}+6\u005Ctimes\u005Cfrac{1}{2}=4',apf:'\u005Cfrac{\u005Cpi}{3\u005Csqrt{2}}'},
] as const
export type Cubic = typeof cubicCells[number]
export const packingFactor = (c:Cubic) => apf(c.z,radiusFactor[c.id])

const wrap = (v:Vec):Vec => v.map(n=>(n+1)%1) as Vec
const zincSites = centers.F.map(f=>wrap(f.map(n=>n+.25) as Vec))
export const hcpSites:Vec[] = [[0,0,0],[2/3,1/3,.5]]
export const hcpParams:Params = [1,1,Math.sqrt(8/3),90,90,120]
export const ionic = [
  {id:'nacl',th:'โครงสร้างเกลือหิน',en:'Rock Salt',formula:'NaCl',labels:['Na⁺','Cl⁻'],z:[4,4],cn:[6,6],p:[1,1,1,90,90,90],sites:[octahedral,centers.F],host:1,holes:octahedral,radii:[.13,.22],desc:'Cl⁻ เรียงแบบ FCC และ Na⁺ เติมช่องทรงแปดหน้าทุกตำแหน่ง',tip:'ดูชั้น z = 0 และ z = 0.5 เพื่อเห็นตำแหน่ง Na⁺ และ Cl⁻ สลับกัน'},
  {id:'cscl',th:'โครงสร้างซีเซียมคลอไรด์',en:'Cesium Chloride',formula:'CsCl',labels:['Cs⁺','Cl⁻'],z:[1,1],cn:[8,8],p:[1,1,1,90,90,90],sites:[[[.5,.5,.5]],centers.P],host:1,holes:[[.5,.5,.5]],radii:[.24,.27],desc:'Cl⁻ อยู่ที่มุมของแลตทิซลูกบาศก์ปฐมฐาน Cs⁺ อยู่ในช่องลูกบาศก์ตรงกลาง การเลื่อนจากมุมไปกลางเซลล์จะสลับชนิดไอออน จึงใช้แลตทิซ P กับมูลฐานสองไอออน',tip:'เทียบกับ BCC แล้วสังเกตชนิดอนุภาคตรงกลางกับที่มุม'},
  {id:'zinc',th:'โครงสร้างซิงค์เบลนด์',en:'Zinc Blende',formula:'ZnS',labels:['Zn²⁺','S²⁻'],z:[4,4],cn:[4,4],p:[1,1,1,90,90,90],sites:[zincSites,centers.F],host:1,holes:tetrahedral,radii:[.13,.21],desc:'S²⁻ เรียงแบบ FCC และ Zn²⁺ เติมครึ่งหนึ่งของช่องทรงสี่หน้าแบบเป็นระเบียบ',tip:'เลือก Zn²⁺ เพื่อดู S²⁻ สี่ตัวในรูปทรงสี่หน้า'},
  {id:'wurtzite',th:'โครงสร้างเวิร์ตไซต์',en:'Wurtzite',formula:'ZnS',labels:['Zn²⁺','S²⁻'],z:[2,2],cn:[4,4],p:hcpParams,sites:[[[0,0,3/8],[2/3,1/3,7/8]],hcpSites],host:1,holes:[[0,0,3/8],[2/3,1/3,7/8],[2/3,1/3,1/8],[0,0,5/8]],radii:[.16,.26],desc:'S²⁻ เรียงซ้อนแบบ HCP และ Zn²⁺ เติมครึ่งหนึ่งของช่องทรงสี่หน้า ใช้เซลล์เฮกซะโกนัลอุดมคติที่ c/a = √(8/3) และ u = 3/8',tip:'เทียบกับ Zinc Blende ซึ่งมีสูตรและ CN เท่ากัน แล้วดูการซ้อนชั้น AB กับ ABC'},
  {id:'fluorite',th:'โครงสร้างฟลูออไรต์',en:'Fluorite',formula:'CaF₂',labels:['Ca²⁺','F⁻'],z:[4,8],cn:[8,4],p:[1,1,1,90,90,90],sites:[centers.F,tetrahedral],host:0,holes:tetrahedral,radii:[.18,.15],desc:'Ca²⁺ เรียงแบบ FCC และ F⁻ เติมช่องทรงสี่หน้าทั้งแปดช่อง',tip:'นับ F⁻ แปดตัวรอบ Ca²⁺ แล้วสลับไปเลือก F⁻ เพื่อดู Ca²⁺ สี่ตัว'},
] satisfies {id:string;th:string;en:string;formula:string;labels:string[];z:number[];cn:number[];p:Params;sites:Vec[][];host:number;holes:Vec[];radii:number[];desc:string;tip:string}[]
export type Ionic = typeof ionic[number]
export const sitesOf = (m:Ionic):Site[] => m.sites.flatMap((group,species)=>group.map(f=>({f,species})))

export const holeModels = [
  {id:'tetra',th:'ช่องทรงสี่หน้า',en:'Tetrahedral',cn:4,angle:'109.47°',range:'0.225–0.414',limit:Math.sqrt(6)/2-1,vertices:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(v=>v.map(n=>n/Math.SQRT2) as Vec),example:'ZnS'},
  {id:'octa',th:'ช่องทรงแปดหน้า',en:'Octahedral',cn:6,angle:'90°, 180°',range:'0.414–0.732',limit:Math.SQRT2-1,vertices:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(v=>v.map(n=>n*Math.SQRT2) as Vec),example:'NaCl'},
  {id:'cube',th:'ช่องลูกบาศก์',en:'Cubic Hole',cn:8,angle:'70.53°, 109.47°, 180°',range:'0.732–1.000',limit:Math.sqrt(3)-1,vertices:tetrahedral.map(v=>v.map(n=>4*n-2) as Vec),example:'CsCl'},
] as const

