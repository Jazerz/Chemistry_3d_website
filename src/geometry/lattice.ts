export type Vec = [number, number, number]
export type Basis = [Vec, Vec, Vec]
export type Params = [number, number, number, number, number, number]
export type Centering = 'P' | 'C' | 'I' | 'F' | 'R'
export const add = (a: Vec, b: Vec): Vec => [a[0]+b[0], a[1]+b[1], a[2]+b[2]]
export const sub = (a: Vec, b: Vec): Vec => [a[0]-b[0], a[1]-b[1], a[2]-b[2]]
export const mul = (v: Vec, n: number): Vec => [v[0]*n, v[1]*n, v[2]*n]
export const dot = (a: Vec,b: Vec) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross = (a: Vec,b: Vec): Vec => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const len = (a: Vec) => Math.hypot(...a)
export const norm = (a: Vec) => mul(a,1/len(a))
export const rad = (n: number) => n*Math.PI/180
export const vecAngle = (a: Vec,b: Vec) => Math.acos(Math.max(-1,Math.min(1,dot(norm(a),norm(b)))))
export const point = ([a,b,c]: Basis,[x,y,z]: Vec): Vec => add(add(mul(a,x),mul(b,y)),mul(c,z))
export const volume = ([a,b,c]: Basis) => Math.abs(dot(a,cross(b,c)))
export const world = ([x,y,z]: Vec): Vec => [x,z,-y]

export function lattice([a,b,c,alpha,beta,gamma]: Params): Basis | null {
  if (![a,b,c,alpha,beta,gamma].every(Number.isFinite) || Math.min(a,b,c)<=0 ||
      [alpha,beta,gamma].some(angle=>angle<=0 || angle>=180)) return null
  const [ca,cb,cg] = [alpha,beta,gamma].map(angle=>Math.cos(rad(angle)))
  const sg = Math.sin(rad(gamma)), cy = (ca-cb*cg)/sg
  const heightSquared = 1-cb*cb-cy*cy
  if (heightSquared < 1e-8) return null
  return [[a,0,0],[b*cg,b*sg,0],[c*cb,c*cy,c*Math.sqrt(heightSquared)]]
}
export const cornerFractions: Vec[] = Array.from({length:8},(_,i)=>[i&1,(i>>1)&1,(i>>2)&1])
export const cubeEdges = cornerFractions.flatMap((_,i)=>[1,2,4].filter(bit=>!(i&bit)).map(bit=>[i,i|bit] as const))
export const centers: Record<Centering,Vec[]> = {
  P:[[0,0,0]], R:[[0,0,0]], C:[[0,0,0],[.5,.5,0]], I:[[0,0,0],[.5,.5,.5]],
  F:[[0,0,0],[0,.5,.5],[.5,0,.5],[.5,.5,0]],
}
export const octahedral: Vec[] = [[.5,.5,.5],[.5,0,0],[0,.5,0],[0,0,.5]]
export const tetrahedral: Vec[] = cornerFractions.map(v=>v.map(n=>.25+n*.5) as Vec)
export const boundaryAxes = (f: Vec) => f.flatMap((n,i)=>Math.abs(n)<1e-7||Math.abs(n-1)<1e-7?[i]:[])
export const share = (f: Vec) => 1/2**boundaryAxes(f).length
export const translations = (low: number,high: number): Vec[] => {
  const values = Array.from({length:high-low+1},(_,i)=>i+low)
  return values.flatMap(x=>values.flatMap(y=>values.map(z=>[x,y,z] as Vec)))
}
export const periodicBoundary = (f: Vec): Vec[] => f.reduce<Vec[]>((list,n,i)=>
  list.flatMap(v=>(n===0?[0,1]:[n]).map(value=>v.map((old,j)=>j===i?value:old) as Vec)),[[0,0,0]])
export const sharingCells = (f: Vec): Vec[] => {
  const axes = boundaryAxes(f)
  return Array.from({length:2**axes.length},(_,bits)=>
    axes.reduce<Vec>((v,axis,i)=>{v[axis]=(bits&(1<<i))?(f[axis]<.5?-1:1):0;return v},[0,0,0]))
}
export type Site = { f: Vec; species: number }
export function nearest(basis: Basis, sites: Site[], f: Vec, filter?: (site: Site)=>boolean) {
  const eligible=sites.filter(s=>!filter||filter(s))
  if(!eligible.length) return []
  const offsets=translations(-1,1)
  let best=Infinity
  for(const site of eligible){
    const delta=sub(site.f,f)
    const seed=delta.map(n=>-Math.round(n)) as Vec
    for(const offset of offsets){
      const d2=dotSquare(point(basis,add(delta,add(seed,offset))))
      if(d2>1e-14) best=Math.min(d2,best)
    }
  }
  // Put the basis in triangular form so each partial distance bounds the remaining search.
  const [a,b,c]=basis
  const xAxis=norm(a),yAxis=norm(sub(b,mul(xAxis,dot(xAxis,b)))),zAxis=cross(xAxis,yAxis)
  const ax=len(a),bx=dot(b,xAxis),by=dot(b,yAxis),cx=dot(c,xAxis),cy=dot(c,yAxis),cz=dot(c,zAxis)
  const tolerance=(1+1e-5)**2
  const contacts:(Site&{distance:number})[]=[]
  const limits=(center:number,halfWidth:number)=>[Math.ceil(center-halfWidth-1e-9),Math.floor(center+halfWidth+1e-9)]
  for(const site of eligible){
    const [u,v,w]=sub(f,site.f)
    const [zLow,zHigh]=limits(w,Math.sqrt(best*tolerance)/Math.abs(cz))
    for(let z=zLow;z<=zHigh;z++){
      const dz=z-w, gz=cz*dz, planeBudget=best*tolerance-gz*gz
      if(planeBudget<0) continue
      const [yLow,yHigh]=limits(v-cy*dz/by,Math.sqrt(planeBudget)/by)
      for(let y=yLow;y<=yHigh;y++){
        const dy=y-v,gy=by*dy+cy*dz,lineBudget=best*tolerance-gz*gz-gy*gy
        if(lineBudget<0) continue
        const [xLow,xHigh]=limits(u-(bx*dy+cx*dz)/ax,Math.sqrt(lineBudget)/ax)
        for(let x=xLow;x<=xHigh;x++){
          const gx=ax*(x-u)+bx*dy+cx*dz, d2=gx*gx+gy*gy+gz*gz
          if(d2<=1e-14||d2>best*tolerance) continue
          if(d2*tolerance<best) contacts.length=0
          best=Math.min(d2,best)
          contacts.push({f:add(site.f,[x,y,z]),species:site.species,distance:Math.sqrt(d2)})
        }
      }
    }
  }
  return contacts.filter(site=>site.distance**2<=best*tolerance)
}
const dotSquare=(v:Vec)=>dot(v,v)
export const angleAxes = [[1,2],[0,2],[0,1]] as const
export function arc(first: Vec,second: Vec,radius: number,steps=32): Vec[] {
  const u=norm(first), angle=vecAngle(u,second)
  const transverse=sub(norm(second),mul(u,Math.cos(angle)))
  const v=len(transverse)>1e-9?norm(transverse):norm(cross(u,Math.abs(u[0])<.8?[1,0,0]:[0,1,0]))
  return Array.from({length:steps+1},(_,i)=>{
    const t=angle*i/steps
    return add(mul(u,radius*Math.cos(t)),mul(v,radius*Math.sin(t)))
  })
}
export const radiusFactor = {SC:1/2,BCC:Math.sqrt(3)/4,FCC:Math.SQRT2/4}
export const apf = (count:number,radius:number,cellVolume=1) => count*4*Math.PI*radius**3/(3*cellVolume)
export const cmUnits = {pm:1e-10,nm:1e-7,'Å':1e-8,cm:1} as const
export const avogadro = 6.02214076e23
export const density = (z:number,mass:number,edge:number,unit:keyof typeof cmUnits) => z*mass/(avogadro*(edge*cmUnits[unit])**3)
export const packingHeight = Math.sqrt(2/3)
export const layerPosition = (q:number,r:number,layer:number,registry:number,gap=0):Vec =>
  [q+r/2+registry/2,(r+registry/3)*Math.sqrt(3)/2,layer*(packingHeight+gap)]
export const gcd = (a: number,b: number): number => b===0?Math.abs(a):gcd(b,a%b)
export const fKey = (f:Vec) => f.map(v=>v.toFixed(6)).join(',')

