import { Component, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, InstancedMesh, Mesh, Object3D, OrthographicCamera, Plane, Quaternion, Vector3 } from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import type { OrbitControls as OrbitHandle } from 'three-stdlib'
import { add, arc, cross, cubeEdges, len, mul, norm, sub, type Vec } from '../geometry/lattice'
import { angleColors, anglePairs, angleSymbols, axesColors } from '../data/models'
import { holeRatio, hullEdges, isTouchingLine, type Atom, type Cell, type ModelSettings, type SceneModel } from '../geometry/scene'

const iso:Vec=[3.55,2.68,5.1]
const LabelLayer=createContext<RefObject<HTMLDivElement|null>|null>(null)
export type CameraCommand={direction:Vec;serial:number;fit?:number}
type Pose={position:Vec;target:Vec;zoom:number}
export type CameraSync={pose?:Pose;source?:symbol}

function CameraRig({command,auto,sync,orthographic,reduced}:{command:CameraCommand;auto:boolean;sync?:CameraSync;orthographic:boolean;reduced:boolean}){
  const camera=useThree(state=>state.camera), invalidate=useThree(state=>state.invalidate)
  const {width,height}=useThree(state=>state.size)
  const fitScale=Math.max(1,1.06*height/Math.max(1,width))
  const baseZoom=orthographic?height/(4.18*fitScale):1
  const control=useRef<OrbitHandle>(null)
  const easing=useRef<{to:Vector3;zoom:number;reset:boolean}|null>(null)
  const id=useMemo(()=>Symbol(),[])
  const incoming=useRef<Pose>(undefined)
  const applying=useRef(false)
  useEffect(()=>{
    const to=new Vector3(...command.direction).normalize().multiplyScalar((command.fit??6.65)*fitScale)
    easing.current={to,zoom:baseZoom,reset:true}
    invalidate()
  },[command,invalidate,baseZoom,fitScale])
  useEffect(()=>{invalidate()},[auto,invalidate])
  useFrame((_,dt)=>{
    const controls=control.current
    if(!controls) return
    if(sync?.pose&&sync.source!==id&&incoming.current!==sync.pose){
      const p=sync.pose
      applying.current=true
      incoming.current=p
      easing.current=null
      camera.position.set(...p.position)
      controls.target.set(...p.target)
      camera.zoom=p.zoom*baseZoom
      camera.updateProjectionMatrix()
      controls.update()
      applying.current=false
    }
    if(easing.current){
      const {to,zoom,reset}=easing.current
      const jump=reduced||camera.position.distanceTo(to)<.008
      const t=jump?1:Math.min(1,dt*9)
      const start=camera.position.clone().normalize(), end=to.clone().normalize()
      if(start.lengthSq()<.001) start.copy(end)
      const rotation=new Quaternion().setFromUnitVectors(start,end)
      const length=camera.position.length()+(to.length()-camera.position.length())*t
      camera.position.copy(start.applyQuaternion(new Quaternion().slerp(rotation,t)).multiplyScalar(length))
      if(reset) controls.target.lerp(new Vector3(),t)
      camera.zoom+=(zoom-camera.zoom)*t
      camera.updateProjectionMatrix()
      controls.update()
      if(jump) easing.current=null
      invalidate()
    }
    if(auto) invalidate()
  })
  return <OrbitControls ref={control} enableDamping={!reduced} dampingFactor={.09} makeDefault
    minDistance={2.1} maxDistance={18} minZoom={baseZoom*.38} maxZoom={baseZoom*4} autoRotate={auto} autoRotateSpeed={1.55}
    onStart={()=>{easing.current=null}} onChange={()=>{
      if(sync&&control.current&&!applying.current){
        sync.pose={position:camera.position.toArray(),target:control.current.target.toArray(),zoom:camera.zoom/baseZoom}
        sync.source=id
        invalidate()
      }
    }} />
}

const cellFaces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]
function Polygon({points,color,opacity,order=0}:{points:Vec[];color:string;opacity:number;order?:number}){
  const geo=useMemo(()=>{
    const buffer=new BufferGeometry()
    const indices=points.slice(1,-1).flatMap((_,i)=>[0,i+1,i+2])
    buffer.setAttribute('position',new Float32BufferAttribute(points.flat(),3))
    buffer.setIndex(indices)
    buffer.computeVertexNormals()
    return buffer
  },[points])
  useEffect(()=>()=>geo.dispose(),[geo])
  return <mesh geometry={geo} renderOrder={order} raycast={()=>null}>
    <meshBasicMaterial color={color} transparent opacity={opacity} side={DoubleSide} depthWrite={false} />
  </mesh>
}
function CellFrame({cell,edges,faces,muted,dark}:{cell:Cell;edges:boolean;faces:boolean;muted:boolean;dark:boolean}){
  const color=cell.ghost?(dark?'#716f94':'#b0a6d8'):(dark?'#bba6ff':'#7955ee')
  return <>
    {edges&&cubeEdges.map(([a,b])=><Line key={a+'-'+b} points={[cell.corners[a],cell.corners[b]]} color={color} lineWidth={cell.ghost?1:1.65} transparent opacity={muted?.25:cell.ghost?.47:.93} depthWrite={false} renderOrder={2}/>)}
    {faces&&!cell.ghost&&cellFaces.map((indices,i)=><Polygon key={i} points={indices.map(index=>cell.corners[index])} color={dark?'#a891ff':'#956efa'} opacity={muted?.025:.077}/>)}
  </>
}
function centerOf(points:Vec[]):Vec { return mul(points.reduce(add,[0,0,0]),1/points.length) }
function cellPlanes(cell:Cell){
  const middle = new Vector3(...centerOf(cell.corners))
  return cellFaces.map(face=>{
    const [a,b,c]=face.map(i=>new Vector3(...cell.corners[i]))
    const plane=new Plane().setFromCoplanarPoints(a,b,c)
    return plane.distanceToPoint(middle)>0?plane:plane.negate()
  })
}
function CutAtom({atom,planes,opacity,onPick}:{atom:Atom;planes:Plane[];opacity:number;onPick:(id:string)=>void}){
  const p=new Vector3(...atom.pos)
  const caps=planes.flatMap((plane,i)=>{
    const d=plane.distanceToPoint(p)
    if(Math.abs(d)>=atom.radius-1e-7) return []
    const position=plane.projectPoint(p,new Vector3())
    position.addScaledVector(plane.normal,.00012)
    const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,0,1),plane.normal.clone().negate())
    return [{position,rotation,radius:Math.sqrt(atom.radius**2-d**2),i}]
  })
  const pick=(e:ThreeEvent<MouseEvent>)=>{
    if(planes.some(plane=>plane.distanceToPoint(e.point)<-.001)) return
    e.stopPropagation()
    if(e.delta<5) onPick(atom.id)
  }
  return <>
    <mesh position={atom.pos} onClick={pick}>
      <sphereGeometry args={[atom.radius,36,26]}/>
      <meshStandardMaterial color={atom.color} roughness={.31} clippingPlanes={planes} opacity={opacity} transparent={opacity<1}/>
    </mesh>
    {caps.map(cap=><mesh key={cap.i} position={cap.position} quaternion={cap.rotation} onClick={pick}>
      <circleGeometry args={[cap.radius,44]}/>
      <meshStandardMaterial color={atom.color} roughness={.55} side={DoubleSide}
        clippingPlanes={planes.filter((_,i)=>i!==cap.i)} opacity={opacity} transparent={opacity<1}/>
    </mesh>)}
  </>
}
function SlicedAtom({atom,plane,onPick}:{atom:Atom;plane:Plane;onPick:(id:string)=>void}){
  const center=new Vector3(...atom.pos)
  const d=plane.distanceToPoint(center)
  if(Math.abs(d)>=atom.radius) return null
  const pos=plane.projectPoint(center,new Vector3()).addScaledVector(plane.normal,.0015)
  const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,0,1),plane.normal)
  return <mesh position={pos} quaternion={rotation} onClick={e=>{if(e.delta<5){e.stopPropagation();onPick(atom.id)}}} renderOrder={6}>
    <circleGeometry args={[Math.sqrt(atom.radius**2-d**2),48]}/>
    <meshStandardMaterial color={atom.color} side={DoubleSide} roughness={.5}/>
  </mesh>
}
const atomMatrix=new Object3D()
function Batch({atoms,opacity,onPick}:{atoms:Atom[];opacity:number;onPick:(id:string)=>void}){
  const mesh=useRef<InstancedMesh>(null)
  useLayoutEffect(()=>{
    if(!mesh.current) return
    const instance=mesh.current
    atoms.forEach((atom,i)=>{
      atomMatrix.position.set(...atom.pos)
      atomMatrix.scale.setScalar(atom.radius)
      atomMatrix.updateMatrix()
      instance.setMatrixAt(i,atomMatrix.matrix)
      instance.setColorAt(i,new Color(atom.color))
    })
    instance.instanceMatrix.needsUpdate=true
    if(instance.instanceColor) instance.instanceColor.needsUpdate=true
    instance.computeBoundingSphere()
  },[atoms])
  if(!atoms.length) return null
  return <instancedMesh ref={mesh} args={[undefined,undefined,atoms.length]} castShadow receiveShadow
    onClick={e=>{
      if(e.instanceId===undefined||e.delta>=5) return
      e.stopPropagation()
      onPick(atoms[e.instanceId].id)
    }}>
    <sphereGeometry args={[1,40,28]}/>
    <meshStandardMaterial color="#fff" roughness={.27} metalness={.08}
      opacity={opacity} transparent={opacity<1} depthWrite={opacity>.7}/>
  </instancedMesh>
}
function Halo({atom,color}:{atom:Atom;color:string}){
  const ref=useRef<Mesh>(null)
  useFrame(({camera})=>ref.current?.quaternion.copy(camera.quaternion))
  return <mesh ref={ref} position={atom.pos} renderOrder={3} raycast={()=>null}>
    <ringGeometry args={[atom.radius*1.15,atom.radius*1.25,48]}/>
    <meshBasicMaterial color={color} side={DoubleSide} transparent opacity={.86} depthWrite={false} />
  </mesh>
}
function Hull({vertices,transparent}:{vertices:Vec[];transparent:boolean}){
  const geo=useMemo(()=>{
    if(vertices.length<4) return null
    if(vertices.every(v=>Math.abs(new Vector3(...sub(v,vertices[0])).dot(new Vector3(...cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0])))))<1e-6)) return null
    return new ConvexGeometry(vertices.map(v=>new Vector3(...v)))
  },[vertices])
  useEffect(()=>()=>geo?.dispose(),[geo])
  return <>
    {geo&&<mesh geometry={geo} raycast={()=>null}><meshBasicMaterial color="#8666f3" side={DoubleSide} transparent opacity={transparent?.085:.19} depthWrite={false}/></mesh>}
    {hullEdges(vertices).map(([a,b],i)=><Line key={i} points={[a,b]} color="#9677fa" lineWidth={1.7} transparent opacity={.72} />)}
  </>
}
function Tag({position,children,color,className='',action,description,opacity=1}:{position:Vec;
  children:ReactNode;color?:string;className?:string;action?:()=>void;description?:string;opacity?:number}){
  const layer=useContext(LabelLayer)
  const node=useRef<HTMLElement>(null)
  const projected=useMemo(()=>new Vector3(),[])
  const content=Array.isArray(children)?children.join(''):String(children)
  useLayoutEffect(()=>{
    const parent=layer?.current
    if(!parent) return
    const element=action?document.createElement('button'):document.createElement('span')
    if(element instanceof HTMLButtonElement) element.type='button'
    element.className='positioned-label '+(action?'angle-tag':'scene-label')+' '+className
    if(description) element.setAttribute('aria-label',description)
    element.textContent=content
    if(color) element.style.color=color
    element.style.opacity=String(opacity)
    if(action){
      element.onclick=action
      element.onpointerdown=event=>event.stopPropagation()
    }
    node.current=element
    parent.append(element)
    return ()=>{element.remove();node.current=null}
  },[layer,action,description,content,opacity,color,className])
  useFrame(({camera,size})=>{
    if(!node.current) return
    projected.set(...position).project(camera)
    const visible=projected.z>-1&&projected.z<1&&Math.abs(projected.x)<1.04&&Math.abs(projected.y)<1.04
    node.current.style.visibility=visible?'visible':'hidden'
    node.current.style.transform=`translate(${(projected.x+1)*size.width/2}px,${(1-projected.y)*size.height/2}px) translate(-50%,-50%)`
  })
  return null
}
function Orientation({svg}:{svg:RefObject<SVGSVGElement|null>}){
  const rotation=useMemo(()=>new Quaternion(),[])
  const axis=useMemo(()=>new Vector3(),[])
  useFrame(({camera})=>{
    if(!svg.current) return
    rotation.copy(camera.quaternion).invert()
    const vectors:Vec[]=[[1,0,0],[0,0,-1],[0,1,0]]
    svg.current.querySelectorAll('g').forEach((group,i)=>{
      axis.set(...vectors[i]).applyQuaternion(rotation)
      const x=23+axis.x*12,y=23-axis.y*12
      const line=group.querySelector('line'),circle=group.querySelector('circle'),text=group.querySelector('text')
      line?.setAttribute('x2',String(x));line?.setAttribute('y2',String(y))
      circle?.setAttribute('cx',String(x));circle?.setAttribute('cy',String(y))
      text?.setAttribute('x',String(23+axis.x*18));text?.setAttribute('y',String(23-axis.y*18))
    })
  })
  return null
}
function ContactShadow({floor}:{floor:number}){
  const texture=useMemo(()=>{
    const size=48,pixels=new Uint8Array(size*size*4)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const r=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2))
      const offset=(y*size+x)*4
      pixels.set([80,51,141,Math.round(Math.max(0,1-r)**2*59)],offset)
    }
    const result=new DataTexture(pixels,size,size)
    result.needsUpdate=true
    return result
  },[])
  useEffect(()=>()=>texture.dispose(),[texture])
  return <mesh position={[0,floor,.15]} rotation={[-Math.PI/2,0,0]} raycast={()=>null}>
    <planeGeometry args={[4.5,3.8]}/><meshBasicMaterial map={texture} transparent depthWrite={false}/>
  </mesh>
}
function Angles({m,s,active,onAngle,quiz}:{m:SceneModel;s:ModelSettings;active:number|null;onAngle:(i:number)=>void;quiz:boolean}){
  if(!m.basis) return null
  const basis=m.basis
  const pairs=[[1,2],[0,2],[0,1]] as const
  const axisNames=['a','b','c']
  return <>
    {s.axes&&basis.map((v,i)=>{
      const endpoint=add(m.origin,mul(v,1.16))
      const focused=active===null||pairs[active].some(n=>n===i)
      return <group key={i}>
        <Line points={[m.origin,endpoint]} color={axesColors[i]} lineWidth={focused?2.15:1} transparent opacity={focused?.95:.22} depthTest={false} renderOrder={5} />
        <mesh position={endpoint} quaternion={new Quaternion().setFromUnitVectors(new Vector3(0,1,0),new Vector3(...norm(v)))} renderOrder={6}>
          <coneGeometry args={[.037,.108,16]} /><meshBasicMaterial color={axesColors[i]} transparent opacity={focused?1:.26} depthTest={false} />
        </mesh>
        {!quiz&&<Tag position={add(endpoint,mul(norm(v),.13))} color={axesColors[i]} className="axis-label">{axisNames[i]}</Tag>}
      </group>
    })}
    {m.angles&&s.angles&&pairs.map(([a,b],i)=>{
      const unit=Math.min(...basis.map(len))
      const points=arc(basis[a],basis[b],unit*[.28,.40,.43][i]).map(v=>add(v,m.origin))
      const mid=points[16]
      const label=add(m.origin,mul(sub(mid,m.origin),[1.36,1.31,1.38][i]))
      const visible=active===null||active===i
      return <group key={i}>
        <Polygon points={[m.origin,...points]} color={angleColors[i]} opacity={visible?.12:.035} order={3}/>
        <Line points={points} color={angleColors[i]} lineWidth={active===i?3.8:2} transparent opacity={visible?.96:.24} depthTest={false} renderOrder={7}/>
        {!quiz&&<Tag position={label} color={angleColors[i]} opacity={visible?1:.42}
          action={()=>onAngle(i)} description={`มุม ${angleSymbols[i]} ระหว่าง ${anglePairs[i]}`}>{angleSymbols[i]+' '+m.angles?.[i]+'°'}</Tag>}
      </group>
    })}
  </>
}
function Scene({m,s,active,onAngle,onPick,command,auto,sync,orthographic,dark,quiz,reduced,compare,orientation}:{m:SceneModel;s:ModelSettings;active:number|null;
  onAngle:(i:number)=>void;onPick:(id:string|null)=>void;command:CameraCommand;auto:boolean;sync?:CameraSync;
  orthographic:boolean;dark:boolean;quiz:boolean;reduced:boolean;compare:boolean;orientation:RefObject<SVGSVGElement|null>}){
  const planes=useMemo(()=>s.mode==='cut'&&m.solidCell?cellPlanes(m.solidCell):[],[s.mode,m.solidCell])
  const slice=useMemo(()=>{
    if(!s.section||!m.crossPlane) return null
    const [a,b,c]=m.crossPlane.map(p=>new Vector3(...p))
    return new Plane().setFromCoplanarPoints(a,b,c)
  },[s.section,m.crossPlane])
  const crossVisible=(a:Atom)=>!slice||Math.abs(slice.distanceToPoint(new Vector3(...a.pos)))<a.radius
  const speciesVisible=(a:Atom)=>(a.species!==0||s.cation)&&(a.species!==1||s.anion)
  const atomVisible=(a:Atom)=>crossVisible(a)&&speciesVisible(a)
  const selected=m.selected
  const diagonal=m.diagonal
  const touching=(a:Atom)=>!!(diagonal&&s.step>=1&&isTouchingLine(diagonal[0],diagonal[1],a.pos))
  const contacts=new Set(m.contacts.map(a=>a.id))
  const highlighted=(a:Atom)=>a.id===selected?.id||contacts.has(a.id)||touching(a)
  const counting=(a:Atom)=>s.counting>0&&a.contribution!==undefined&&[.125,.25,.5,1].indexOf(a.contribution)<s.counting
  const atomList=[...m.atoms,...m.neighbors.filter(()=>!s.section)].filter(atomVisible)
  const strong=atomList.filter(a=>!a.site&&!a.ghost&&(!selected||highlighted(a))&&(!diagonal||s.step<1||touching(a))&&(!s.counting||counting(a)))
  const strongIds=new Set(strong.map(a=>a.id))
  const dim=atomList.filter(a=>!a.site&&!strongIds.has(a.id))
  const siteAtoms=atomList.filter(a=>a.site&&!a.ghost)
  const hole=holeRatio(m,s.ratio)
  const selectedVisible=selected&&atomVisible(selected)
  const radiusAtom=selectedVisible?selected:strong[0]
  const radiusEnd=radiusAtom?add(radiusAtom.pos,[radiusAtom.radius,0,0]):undefined
  const anglePoints=m.holeAngle&&m.polyVertices&&s.angles?arc(m.polyVertices[0],m.polyVertices[1],.53):null
  return <>
    <hemisphereLight color="#fbf7ff" groundColor={dark?'#444160':'#b2a8dd'} intensity={2.05} />
    <directionalLight position={[-3.5,5,4]} intensity={2.65} color="#fffafa" />
    <directionalLight position={[2,1,-4]} intensity={1.05} color="#c8baff"/>
    {!compare&&!slice&&<ContactShadow floor={m.floor}/>}
    {m.cells.filter(c=>!c.ghost).map((c,i)=><CellFrame key={i} cell={c} edges={s.edges} faces={s.faces&&!planes.length} muted={active!==null} dark={dark}/>)}
    {s.edges&&m.cells.some(c=>c.ghost)&&<Line segments points={m.cells.filter(c=>c.ghost).flatMap(c=>cubeEdges.flatMap(([a,b])=>[c.corners[a],c.corners[b]]))}
      color={dark?'#716f94':'#a394cd'} lineWidth={1.1} transparent opacity={.51} depthWrite={false} />}
    {s.edges&&m.specialLines.map(([a,b],i)=><Line key={i} points={[a,b]} color="#a17df1" lineWidth={1.5} dashed dashSize={.08} gapSize={.055}/>)}
    {s.atoms&&(slice?atomList.filter(a=>!a.ghost).map(a=><SlicedAtom key={a.id} atom={a} plane={slice} onPick={onPick}/>):
      planes.length?atomList.map(a=><CutAtom key={a.id} atom={a} planes={planes}
        opacity={(strongIds.has(a.id)?1:.28)*(s.transparent?.48:1)} onPick={onPick}/>):
      <>
        <Batch atoms={strong} opacity={s.transparent?.48:active!==null?.55:1} onPick={onPick} />
        <Batch atoms={dim} opacity={s.transparent?.15:.27} onPick={onPick}/>
        <Batch atoms={siteAtoms} opacity={.68} onPick={onPick}/>
      </>)}
    {s.atoms&&!slice&&atomList.filter(a=>a.site&&a.ghost).map(a=><Halo key={a.id} atom={a} color={a.color}/>)}
    <Angles m={m} s={s} active={active} onAngle={onAngle} quiz={quiz}/>
    {s.atoms&&selectedVisible&&<Halo atom={selected} color="#a36aff" />}
    {s.atoms&&s.labels&&!quiz&&atomList.filter(a=>!a.ghost).slice(0,35).map(a=>
      <Tag key={a.id} position={add(a.pos,[0,a.radius+.075,0])}>{a.f?'('+a.f.map(n=>Number(n.toFixed(2))).join(', ')+')':a.label}</Tag>)}
    {s.atoms&&s.counting>0&&!quiz&&strong.slice(0,28).map(a=><Tag key={'count'+a.id} position={add(a.pos,[0,a.radius+.1,0])}>
      {a.contribution===1?'1':'1/'+Math.round(1/(a.contribution??1))}
    </Tag>)}
    {s.poly&&m.polyVertices&&(!selected||selectedVisible)&&<Hull vertices={m.polyVertices} transparent={s.transparent} />}
    {s.bonds&&selectedVisible&&m.contacts.filter(atomVisible).map(a=>
      <Line key={a.id} points={[selected.pos,a.pos]} color="#8b66ee" transparent opacity={.85} lineWidth={2}/>)}
    {s.bonds&&s.poly&&selectedVisible&&!quiz&&m.contacts.filter(atomVisible).map((a,i)=><Tag key={'neighbor'+a.id}
      position={add(a.pos,[0,a.radius+.08,0])}>{i+1}</Tag>)}
    {s.bonds&&!selected&&m.holeAngle&&m.polyVertices&&m.polyVertices.map((p,i)=>
      <Line key={i} points={[[0,0,0],p]} color="#8b66ee" transparent opacity={.85} lineWidth={2}/>)}
    {s.bonds&&!selected&&!m.holeAngle&&m.atoms.length<45&&m.atoms.flatMap((a,i)=>{
      if(!atomVisible(a)||a.site) return []
      const distances=m.atoms.filter(b=>b!==a&&!b.site&&(!m.groups[1]||a.species!==b.species||a.species===0&&b.species===0&&m.groups[0]==='อะตอม')).map(b=>len(sub(a.pos,b.pos)))
      const near=Math.min(...distances)
      return m.atoms.slice(i+1).filter(b=>atomVisible(b)&&!b.site&&Math.abs(len(sub(a.pos,b.pos))-near)<.0001)
        .map(b=><Line key={a.id+b.id} points={[a.pos,b.pos]} color="#a48ddf" lineWidth={1.3} transparent opacity={.64}/>)
    })}
    {diagonal&&s.diagonal&&<>
      <Line points={diagonal.slice(0,2)} color="#e99a24" lineWidth={3.3} depthTest={false} renderOrder={9}/>
      {s.step>=3&&len(sub(diagonal[1],diagonal[2]))>.01&&<>
        <Line points={[diagonal[0],diagonal[2],diagonal[1]]} color="#2baa99" lineWidth={2} dashed dashSize={.08} gapSize={.05} depthTest={false} renderOrder={8}/>
        <Polygon points={diagonal} color="#20bdad" opacity={.15} order={3}/>
      </>}
      {!quiz&&s.step>=2&&<Tag position={add(centerOf(diagonal.slice(0,2)),[0,.12,0])} color="#a85b00">{m.diagonalLabel}</Tag>}
    </>}
    {s.section&&m.crossPlane&&<>
      <Polygon points={m.crossPlane} color="#29bca9" opacity={.23} order={5}/>
      <Line points={[...m.crossPlane,m.crossPlane[0]]} color="#1caa94" lineWidth={2} dashed dashSize={.09} gapSize={.05}/>
      <Tag position={add(m.crossPlane[2],[0,.14,0])}>z = {s.slice}</Tag>
    </>}
    {anglePoints&&<>
      <Polygon points={[[0,0,0],...anglePoints]} color="#e98a54" opacity={.16}/>
      <Line points={anglePoints} color="#e98a54" lineWidth={2.2} depthTest={false} renderOrder={8}/>
      {!quiz&&<Tag position={mul(anglePoints[16],1.3)}>{m.holeAngle}°</Tag>}
      {m.holeAngle===90&&m.polyVertices&&<>
        <Line points={arc(m.polyVertices[0],m.polyVertices[2],.67)} color="#b291f3" lineWidth={1.8}
          dashed dashSize={.04} gapSize={.03} depthTest={false} renderOrder={8}/>
        {!quiz&&<Tag position={mul(arc(m.polyVertices[0],m.polyVertices[2],.77)[16],1.2)}>180°</Tag>}
      </>}
    </>}
    {s.radii&&hole&&<>
      <Line points={[[0,0,0],hole.end]} color="#f0a326" lineWidth={3} depthTest={false} renderOrder={9}/>
      <Line points={[hole.outer,m.polyVertices![0]]} color="#28bfa7" lineWidth={3} depthTest={false} renderOrder={9}/>
      {!quiz&&<Tag position={add(hole.end,[0,.12,0])}>r⁺ / r⁻ = {s.ratio.toFixed(3)}</Tag>}
    </>}
    {s.radii&&!hole&&radiusAtom&&radiusEnd&&<>
      <Line points={[radiusAtom.pos,radiusEnd]} color="#f1a532" lineWidth={3} depthTest={false} renderOrder={9}/>
      {!quiz&&<Tag position={add(radiusEnd,[0,.12,0])}>r</Tag>}
    </>}
    <CameraRig command={command} auto={auto} sync={sync} orthographic={orthographic} reduced={reduced}/>
    {!compare&&<Orientation svg={orientation}/>}
  </>
}

class CanvasBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){ return this.state.failed?<div className="viewer-fallback" role="status">เปิดใช้งาน WebGL ในเบราว์เซอร์เพื่อดูโมเดล 3D</div>:this.props.children }
}
export default function CrystalCanvas(props:Omit<Parameters<typeof Scene>[0],'orientation'>){
  const layer=useRef<HTMLDivElement>(null)
  const orientation=useRef<SVGSVGElement>(null)
  return <CanvasBoundary><Canvas key={String(props.orthographic)} orthographic={props.orthographic}
    camera={props.orthographic?{position:iso,zoom:100,near:.01,far:80}:{position:iso,fov:35,near:.05,far:80}}
    dpr={[1,1.65]} frameloop={props.sync||props.auto?'always':'demand'}
    gl={{alpha:true,antialias:true,powerPreference:'high-performance',localClippingEnabled:true}}
    onCreated={({camera,scene,size})=>{
      if(camera instanceof OrthographicCamera) {
        // Move zoom to the projection planes so reset keeps comparable framing.
        camera.zoom=Math.min(size.height,size.width/1.06)/4.18
        camera.updateProjectionMatrix()
      }
      scene.environmentIntensity=.65
    }}
    onPointerMissed={e=>{if(e.type==='click') props.onPick(null)}}>
    <LabelLayer.Provider value={layer}><Scene {...props} orientation={orientation}/></LabelLayer.Provider>
  </Canvas><div className="annotation-layer" ref={layer}/>
    {!props.compare&&<svg ref={orientation} className="orientation" viewBox="0 0 46 46" role="img" aria-label="ทิศของแกนคาร์ทีเซียน">
      {['X','Y','Z'].map((axis,i)=><g key={axis} fill={axesColors[i]}><line x1="23" y1="23" stroke={axesColors[i]} strokeWidth="1.4"/><circle r="2.5"/><text dominantBaseline="central" textAnchor="middle">{axis}</text></g>)}
      <circle cx="23" cy="23" r="2" fill="#9690a8"/>
    </svg>}
  </CanvasBoundary>
}

