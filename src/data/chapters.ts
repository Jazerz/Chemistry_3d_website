export const chapters = [
  {id:'5.2',name:'ระบบของผลึก',en:'Crystal Systems',pages:'138–142',icon:'box',topics:[
    {id:'systems',name:'ระบบผลึก 7 ระบบ'},
    {id:'lattice',name:'แลตทิซและหน่วยเซลล์'},
    {id:'centering',name:'การจัดจุดแลตทิซ'},
    {id:'bravais',name:'แลตทิซบราเว 14 แบบ'},
    {id:'cubic',name:'หน่วยเซลล์ลูกบาศก์'},
  ]},
  {id:'5.4',name:'การคำนวณเกี่ยวกับหน่วยเซลล์',en:'Unit Cell Calculations',pages:'144–148',icon:'calculator',topics:[
    {id:'radius',name:'ความสัมพันธ์ระหว่าง a และ r'},
    {id:'apf',name:'สัดส่วนการบรรจุอะตอม'},
    {id:'density',name:'เครื่องคำนวณความหนาแน่น'},
  ]},
  {id:'5.5',name:'การจัดเรียงอะตอมหรือไอออน',en:'Atomic & Ionic Packing',pages:'149–154',icon:'layers',topics:[
    {id:'packing',name:'การบรรจุชิด HCP และ CCP'},
    {id:'coordination',name:'เลขโคออร์ดิเนชัน'},
    {id:'holes',name:'ช่องว่างระหว่างอะตอม'},
    {id:'occupancy',name:'การเติมไอออนในช่องว่าง'},
  ]},
  {id:'5.6',name:'โครงสร้างผลึกสามัญ 5 ชนิด',en:'Common Crystal Structures',pages:'154–157',icon:'network',topics:[
    {id:'ionic',name:'ผลึกไอออนิก 5 แบบ'},
  ]},
] as const

export type Topic = typeof chapters[number]['topics'][number]['id']
export const topics = chapters.flatMap(ch=>ch.topics.map(topic=>({...topic,chapter:ch})))

