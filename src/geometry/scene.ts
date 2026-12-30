import { add, mul, sub, dot, len, norm, world, lattice, point, cornerFractions, centers, octahedral, tetrahedral, nearest, periodicBoundary, translations, sharingCells, share, radiusFactor, layerPosition, packingHeight, gcd, fKey, type Vec, type Site, type Params, type Centering } from './lattice'
import { systems, speciesColors, cubicCells, ionic, bravais, holeModels, sitesOf, hcpSites, hcpParams, systemParams } from '../data/models'
import type { Topic } from '../data/chapters'

export type Mode = 'ball'|'wire'|'space'|'cut'|'explode'
export type ModelSettings = {
  mode:Mode; atoms:boolean; edges:boolean; faces:boolean; axes:boolean; angles:boolean; labels:boolean;
  bonds:boolean; radii:boolean; diagonal:boolean; neighbors:boolean; poly:boolean; holes:boolean;
  transparent:boolean; section:boolean; prism:boolean; repeat:number; separated:boolean; separation:number;
  ratio:number; layerCount:number; layerGap:number; hiddenLayers:number[]; fraction:number;
  holeType:'tetra'|'octa'; hostType:'FCC'|'HCP'; cation:boolean; anion:boolean; cationRadius:number;
  anionRadius:number; slice:number; step:number; counting:number; fccGuide:boolean;
  sharingGuide:number|null;
}
export const defaults = (topic:Topic):ModelSettings => ({
  mode:topic==='packing'||topic==='holes'?'space':topic==='apf'?'cut':'ball', atoms:true,edges:true,
  faces:topic==='systems'||topic==='lattice'||topic==='centering'||topic==='bravais',
  axes:topic==='systems',angles:topic==='systems',labels:false,bonds:false,radii:false,
  diagonal:false,neighbors:false,poly:topic==='holes',holes:false,transparent:false,
  section:false,prism:false,repeat:2,separated:false,separation:0,ratio:.225,layerCount:3,layerGap:0,
  hiddenLayers:[],fraction:.5,holeType:'tetra',hostType:'FCC',cation:true,anion:true,cationRadius:1,
  anionRadius:1,slice:.5,step:0,counting:0,fccGuide:false,sharingGuide:null,
})
export type Atom = { id:string; pos:Vec; f?:Vec; species:number; label:string; radius:number; color:string;
  ghost?:boolean; contribution?:number; layer?:number; site?:boolean }
export type Cell = { corners:Vec[]; ghost?:boolean }
export type SceneModel = {
  atoms:Atom[]; neighbors:Atom[]; cells:Cell[]; specialLines:[Vec,Vec][]; center:Vec;
  basis?:[Vec,Vec,Vec]; origin:Vec; angles?:number[]; lengths?:number[]; contacts:Atom[];
  selected?:Atom; diagonal?:Vec[]; diagonalLabel?:string; floor:number; scale:number; holeAngle?:number;
  polyVertices?:Vec[]; crossPlane?:Vec[]; measureLabel?:string; groups:string[]; solidCell?:Cell;
}

export function occupancyData(host:'FCC'|'HCP',type:'tetra'|'octa',fraction:number) {
  const fcc=host==='FCC'
  const hostSites=fcc?centers.F:hcpSites
  const voids:Vec[]=fcc?(type==='tetra'?tetrahedral:octahedral):type==='tetra'
    ?[[0,0,3/8],[2/3,1/3,7/8],[2/3,1/3,1/8],[0,0,5/8]]
    :[[1/3,2/3,1/4],[1/3,2/3,3/4]]
  const total=voids.length*3, filled=Math.round(total*fraction), hosts=hostSites.length*3
  const divisor=gcd(hosts,filled)
  const formula=filled===0?'A': 'B'+(filled/divisor>1?filled/divisor:'')+'A'+(hosts/divisor>1?hosts/divisor:'')
  return {hostSites,voids,total,filled,hosts,formula}
}

export function buildScene(topic:Topic,choice:string,p:Params,s:ModelSettings,selection:string|null):SceneModel {
  const atoms:Atom[]=[], extra:Atom[]=[], cells:Cell[]=[], specialLines:[Vec,Vec][]=[]
  const groups:string[]=[]
  const m:SceneModel={atoms,neighbors:extra,cells,specialLines,center:[0,0,0],origin:[0,0,0],contacts:[],floor:-1,scale:1,groups}
  const latticeTopic=['systems','lattice','centering','bravais'].includes(topic)
  let factor=1
  let points:Vec[]=[]
  if (topic==='packing') {
    const sequence=choice==='CCP'?[0,1,2]:[0,1]
    groups.push('ชั้น A','ชั้น B','ชั้น C')
    const radius=s.mode==='ball'?.27:.5, gap=s.layerGap+(s.mode==='explode'?.42:0)
    const registry=(layer:number)=>sequence[((layer%sequence.length)+sequence.length)%sequence.length]
    const packingAtom=(q:number,r:number,layer:number):Atom=>{
      const register=registry(layer)
      return {id:[q,r,layer].join('/'),pos:layerPosition(q,r,layer,register,gap),species:register,label:groups[register],radius,color:speciesColors[register],layer}
    }
    for (let layer=0;layer<s.layerCount;layer++) {
      for (let q=-2;q<=2;q++) for (let r=-2;r<=2;r++) {
        if (Math.abs(q+r)>2) continue
        const atom=packingAtom(q,r,layer)
        points.push(atom.pos)
        if (!s.hiddenLayers.includes(layer)) atoms.push(atom)
      }
    }
    const selected=atoms.find(a=>a.id===selection)
    if(selected) {
      m.selected=selected
      const [q,r,layer]=selected.id.split('/').map(Number)
      const origin=layerPosition(q,r,layer,registry(layer))
      m.contacts=translations(-2,2).flatMap(([dq,dr,dl])=>{
        if(Math.abs(dl)>1||layer+dl<0||layer+dl>=s.layerCount) return []
        const l=layer+dl
        const distance=len(sub(layerPosition(q+dq,r+dr,l,registry(l)),origin))
        if(Math.abs(distance-1)>1e-6) return []
        const neighbor=packingAtom(q+dq,r+dr,l)
        return [atoms.find(a=>a.id===neighbor.id)??{...neighbor,ghost:true}]
      })
      extra.push(...m.contacts.filter(a=>a.ghost&&!s.hiddenLayers.includes(a.layer!)))
    }
    if(choice==='CCP'&&s.fccGuide&&s.layerCount>=4) {
      const fcc=(f:Vec):Vec=>[f[0]-f[1],(-f[0]-f[1]+2*f[2])/Math.sqrt(3),(f[0]+f[1]+f[2])*packingHeight]
      cells.push({corners:cornerFractions.map(fcc)})
    }
    factor=.49
  } else if (topic==='holes') {
    const h=holeModels.find(x=>x.id===choice)??holeModels[0]
    const dilation=Math.max(1,(1+s.ratio)/(1+h.limit))+(s.mode==='explode'?.24:0)
    const vertices=h.vertices.map(v=>mul(v,dilation))
    groups.push('ไอออนกลาง','ไอออนรอบช่อง')
    atoms.push({id:'ion',pos:[0,0,0],radius:Math.max(.026,s.ratio),color:speciesColors[0],species:0,label:groups[0]})
    vertices.forEach((pos,i)=>atoms.push({id:'outer'+i,pos,radius:s.mode==='ball'?.56:1,color:speciesColors[1],species:1,label:groups[1]}))
    m.polyVertices=vertices
    m.holeAngle=h.id==='tetra'?109.47:h.id==='octa'?90:70.53
    if(h.id==='tetra') m.polyVertices=[vertices[0],vertices[1],...vertices.slice(2)]
    if(h.id==='octa') m.polyVertices=[vertices[0],vertices[2],vertices[1],...vertices.slice(3)]
    m.selected=atoms.find(a=>a.id===selection)
    if(m.selected) {
      const distances=atoms.filter(a=>a!==m.selected).map(a=>({a,d:len(sub(a.pos,m.selected!.pos))}))
      const minimum=Math.min(...distances.map(item=>item.d))
      m.contacts=distances.filter(item=>Math.abs(item.d-minimum)<1e-6).map(item=>item.a)
    }
    points=vertices
    factor=.70
  } else {
    const im=ionic.find(x=>x.id===choice)??ionic[0]
    const cc=cubicCells.find(x=>x.id===choice)??cubicCells[0]
    const br=bravais.find(x=>x.id===choice)??bravais[0]
    const packing=hcpParams
    const basis=lattice(topic==='ionic'?im.p:topic==='bravais'?systemParams(br.system):
      topic==='occupancy'&&s.hostType==='HCP'||topic==='coordination'&&choice==='HCP'?packing:p) ?? lattice([1,1,1,90,90,90])!
    m.basis=basis
    m.angles=topic==='systems'?p.slice(3):undefined
    m.lengths=topic==='systems'?p.slice(0,3):undefined
    const lengths=basis.map(len)
    const radius=lengths[0]*radiusFactor[cc.id]
    const centerType:Centering = topic==='centering'?(choice as Centering):topic==='bravais'?br.c:topic==='coordination'&&choice==='HCP'?'P':cc.c
    let modelSites:Site[]=latticeTopic?(centers[topic==='lattice'||topic==='systems'?'P':centerType]).map((f,i)=>({f,species:i?1:0})):
      centers[centerType].map(f=>({f,species:0}))
    if(topic==='ionic') modelSites=sitesOf(im)
    if(topic==='coordination'&&choice==='HCP') modelSites=hcpSites.map(f=>({f,species:0}))
    if(topic==='occupancy') {
      const data=occupancyData(s.hostType,s.holeType,s.fraction)
      groups.push('อนุภาคโครงข่าย A','อนุภาคที่เติม B','ช่องว่าง')
      for(let x=0;x<3;x++) {
        const offset:Vec=[x,0,0]
        cells.push({corners:cornerFractions.map(f=>point(basis,add(f,offset)))})
        data.hostSites.forEach((f,i)=>atoms.push({id:'host'+x+'/'+i, f:add(f,offset),pos:point(basis,add(f,offset)),species:0,label:groups[0],radius:.21,color:speciesColors[0]}))
        data.voids.forEach((f,i)=>{
          const occupied=((i*3+x)%data.total)<data.filled
          if(!occupied&&!s.holes) return
          atoms.push({id:'void'+x+'/'+i,f:add(f,offset),pos:point(basis,add(f,offset)),species:occupied?1:2,label:groups[occupied?1:2],radius:occupied?.14:.068,color:speciesColors[occupied?1:2],site:!occupied})
        })
      }
      const selected=atoms.find(a=>a.id===selection)
      if(selected?.f) {
        m.selected=selected
        const superBasis:[Vec,Vec,Vec]=[mul(basis[0],3),basis[1],basis[2]]
        const toSuper=([x,y,z]:Vec):Vec=>[x/3,y,z]
        const sites=atoms.filter(a=>!a.site&&a.f).map(a=>({f:toSuper(a.f!),species:a.species}))
        const other=sites.some(site=>site.species!==selected.species)
        m.contacts=nearest(superBasis,sites,toSuper(selected.f),
          other?site=>site.species!==selected.species:undefined).map(n=>{
          const f:Vec=[n.f[0]*3,n.f[1],n.f[2]], a=atoms.find(a=>a.f&&fKey(a.f)===fKey(f)&&a.species===n.species)
          return a??{id:'periodic'+fKey(f),f,pos:point(basis,f),species:n.species,label:groups[n.species],
            radius:n.species===0?.21:.14,color:speciesColors[n.species],ghost:true}
        })
        extra.push(...m.contacts.filter(a=>a.ghost))
      }
      factor=1.06
    } else {
      groups.push(...(topic==='ionic'?im.labels:latticeTopic?['จุดแลตทิซที่มุม',...(topic==='centering'||topic==='bravais'?['จุดเซนเตอริง']:[])]:['อะตอม']))
      const repeat=topic==='lattice'?s.repeat:1
      const mainCell:Cell={corners:cornerFractions.map(f=>point(basis,f))}
      m.solidCell=mainCell
      const cellPositions=translations(0,repeat-1)
      const separating=topic==='lattice'&&repeat>1&&s.separation>.001
      const shift:Vec=separating?mul(norm(basis[0]),-.68*s.separation):[0,0,0]
      for (const f of cellPositions) {
        const origin=f.every(v=>v===0)
        cells.push({corners:cornerFractions.map(c=>add(point(basis,add(c,f)),origin?shift:[0,0,0])),ghost:!origin})
      }
      const makeAtom=(f:Vec,species:number,del:Vec=[0,0,0],tag=''):Atom=>{
        const natural=topic==='ionic'?im.radii[species]*(species===0?s.cationRadius:s.anionRadius):radius
        const compact=latticeTopic ? Math.min(...lengths)*(.058+(s.mode==='space'?.087:0)) :
          s.mode==='space'||s.mode==='cut'?natural:s.mode==='wire'?.048:natural*.48
        let pos=add(point(basis,f),del)
        if(s.mode==='explode') {
          const mid=point(basis,[.5,.5,.5])
          pos=add(pos,mul(sub(pos,mid),.42))
        }
        return {id:fKey(f)+':'+species+tag,pos,f,species,label:groups[species]??groups[0],radius:compact,color:speciesColors[species],contribution:share(f)}
      }
      const used=new Set<string>()
      const orderedSites=modelSites.flatMap(site=>periodicBoundary(site.f).map(f=>({f,species:site.species})))
        .sort((a,b)=>boundaryRank(a.f)-boundaryRank(b.f))
      for(const cell of cellPositions) for(const site of orderedSites) {
        const f=add(site.f,cell)
        const first=cell.every(v=>v===0)
        const atom=makeAtom(f,site.species,first?shift:[0,0,0],first&&separating?':separated':'')
        if(used.has(atom.id)) continue
        used.add(atom.id)
        if(!first) {atom.ghost=true;atom.contribution=undefined}
        if(topic==='ionic'&&(s.step===1||s.step===2)&&site.species!==im.host) continue
        atoms.push(atom)
      }
      if (separating) m.origin=shift
      if(topic==='cubic'&&s.sharingGuide!==null){
        const samples:Vec[]=[[0,0,0],[.5,0,0],[.5,.5,0],[.5,.5,.5]]
        const f=samples[s.sharingGuide]
        const selected={...makeAtom(f,0),radius:.26*lengths[0],color:speciesColors[2],label:'อนุภาคตัวอย่าง'}
        atoms.splice(0,atoms.length,selected)
        m.selected=selected
        if(s.neighbors) for(const offset of sharingCells(f).slice(1)){
          cells.push({corners:cornerFractions.map(c=>point(basis,add(c,offset))),ghost:true})
        }
      }
      const selected=atoms.find(x=>x.id===selection)??(topic==='coordination'&&selection===null?atoms.find(x=>x.f?.every(v=>v===0)):null)
      if(selected?.f&&s.sharingGuide===null) {
        m.selected=selected
        const shell=nearest(basis,modelSites,selected.f,topic==='ionic'?site=>site.species!==selected.species:undefined)
        m.contacts=shell.map(n=>atoms.find(a=>a.id===fKey(n.f)+':'+n.species)??makeAtom(n.f,n.species))
        extra.push(...m.contacts.filter(a=>!used.has(a.id)))
        if(s.neighbors&&cells.length===1) for(const f of sharingCells(selected.f).slice(1)){
          cells.push({corners:cornerFractions.map(c=>point(basis,add(c,f))),ghost:true})
        }
      } else if(topic==='ionic'&&s.poly&&selection===null&&(s.step===0||s.step===3)) {
        const focus=atoms.find(a=>a.species===0&&a.f?.every(v=>v>0&&v<1))??atoms.find(a=>a.species===0)
        if(focus?.f) {
          m.selected=focus
          m.contacts=nearest(basis,modelSites,focus.f,site=>site.species===1).map(n=>atoms.find(a=>a.id===fKey(n.f)+':'+n.species)??makeAtom(n.f,n.species))
          extra.push(...m.contacts.filter(a=>!used.has(a.id)))
        }
      }
      if(s.neighbors&&!m.selected&&cells.length===1){
        const offset:Vec=[1,0,0]
        cells.push({corners:cornerFractions.map(f=>point(basis,add(f,offset))),ghost:true})
        for(const site of orderedSites){
          const a=makeAtom(add(site.f,offset),site.species)
          if(used.has(a.id)) continue
          used.add(a.id)
          extra.push({...a,ghost:true,contribution:undefined})
        }
      }
      if(topic==='ionic'&&(s.holes||s.step===2)) {
        const occupant=1-im.host
        for(const f of im.holes.flatMap(periodicBoundary)) {
          const occupied=s.step!==2&&im.sites[occupant].flatMap(periodicBoundary).some(v=>fKey(v)===fKey(f))
          const radius=occupied?makeAtom(f,occupant).radius*1.22:s.step===2?.075:.052
          atoms.push({id:'site'+fKey(f),f,pos:point(basis,f),species:2,label:occupied?'ช่องแทรกที่ถูกเติม':'ตำแหน่งช่องแทรก',radius,color:'#ef9b45',site:true,ghost:occupied})
        }
      }
      if(topic==='ionic'&&s.section) m.crossPlane=[[0,0,s.slice],[1,0,s.slice],[1,1,s.slice],[0,1,s.slice]].map(f=>point(basis,f as Vec))
      if(topic==='systems'&&choice==='hexagonal'&&s.prism){
        const ring:Vec[]=[[1,0,0],[1,1,0],[0,1,0],[-1,0,0],[-1,-1,0],[0,-1,0]]
        ring.forEach((f,i)=>{
          const b=ring[(i+1)%6], top:Vec=[0,0,1]
          specialLines.push([point(basis,f),point(basis,b)],[point(basis,add(f,top)),point(basis,add(b,top))],[point(basis,f),point(basis,add(f,top))])
        })
        points.push(...ring.flatMap(f=>[point(basis,f),point(basis,add(f,[0,0,1]))]))
      }
      if(!latticeTopic&&topic!=='ionic'&&topic!=='coordination'){
        const end:Vec=cc.id==='SC'?[1,0,0]:cc.id==='FCC'?[1,1,0]:[1,1,1]
        const elbow:Vec=cc.id==='BCC'?[1,1,0]:[1,0,0]
        m.diagonal=[[0,0,0],end,elbow].map(f=>point(basis,f as Vec))
        m.diagonalLabel=cc.id==='SC'?'a = 2r':cc.id==='FCC'?'√2a = 4r':'√3a = 4r'
      }
      if(m.selected&&m.contacts.length>=4) m.polyVertices=m.contacts.map(a=>a.pos)
      factor=topic==='systems'?1.9:repeat>1?2.5/(repeat*.82):1.8
      if(s.neighbors&&cells.length>1&&repeat===1) factor*=.84
      if(topic!=='density'&&Math.max(...lengths)>1.5) factor*=1.5/Math.max(...lengths)
    }
  }
  points.push(...cells.flatMap(c=>c.corners))
  if(points.length===0) points.push(...atoms.map(a=>a.pos))
  const minima=([0,1,2] as const).map(i=>Math.min(...points.map(p=>p[i]))) as Vec
  const maxima=([0,1,2] as const).map(i=>Math.max(...points.map(p=>p[i]))) as Vec
  const midpoint=mul(add(minima,maxima),.5)
  const convert=(v:Vec)=>world(mul(sub(v,midpoint),factor))
  const relative=(v:Vec)=>world(mul(v,factor))
  const transformed=new Set<Atom>()
  for(const atom of [...atoms,...extra,...m.contacts]){
    if(transformed.has(atom)) continue
    atom.pos=convert(atom.pos)
    atom.radius*=factor
    transformed.add(atom)
  }
  if(m.selected&&!transformed.has(m.selected)) m.selected.pos=convert(m.selected.pos)
  for(const cell of new Set([...cells,...(m.solidCell?[m.solidCell]:[])])) cell.corners=cell.corners.map(convert)
  m.specialLines=specialLines.map(([a,b])=>[convert(a),convert(b)])
  m.origin=convert(m.origin)
  if(m.basis) m.basis=m.basis.map(relative) as [Vec,Vec,Vec]
  m.diagonal=m.diagonal?.map(convert)
  m.polyVertices=m.polyVertices?.map(convert)
  m.crossPlane=m.crossPlane?.map(convert)
  m.floor=(minima[2]-midpoint[2])*factor-.17
  m.scale=factor
  return m
}

const boundaryRank=(f:Vec)=>f.filter(v=>v===0||v===1).length*-1
export function hullEdges(vertices:Vec[]):[Vec,Vec][] {
  const pairs=vertices.flatMap((a,i)=>vertices.slice(i+1).map(b=>({a,b,d:len(sub(a,b))})))
  const d=Math.min(...pairs.map(x=>x.d))
  return pairs.filter(x=>Math.abs(x.d-d)<1e-5).map(({a,b})=>[a,b])
}
export const holeRatio=(m:SceneModel,ratio:number)=>m.polyVertices?.[0]
  ? {end:mul(m.polyVertices[0],ratio*m.scale/len(m.polyVertices[0])),
    outer:mul(m.polyVertices[0],1-m.scale/len(m.polyVertices[0]))}:null
export const fccViewingDirection:Vec=[0,1,0.001]
export const isTouchingLine = (a:Vec,b:Vec,p:Vec) => {
  const d=sub(b,a), t=dot(sub(p,a),d)/dot(d,d)
  return t>=-1e-6&&t<=1+1e-6&&len(sub(p,add(a,mul(d,t))))<1e-5
}
export const startingParams=(topic:Topic,choice:string):Params => topic==='systems'
  ?systemParams(systems.find(x=>x.id===choice)??systems[0]):[1,1,1,90,90,90]

