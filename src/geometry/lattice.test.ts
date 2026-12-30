import { describe, expect, it } from 'vitest'
import { adjustSystem } from '../data/lesson'
import { bravais, cubicCells, hcpParams, hcpSites, holeModels, ionic, packingFactor, sitesOf, systems, systemParams } from '../data/models'
import { angleAxes, arc, centers, density, lattice, layerPosition, len, nearest, periodicBoundary, radiusFactor, share, sharingCells, sub, vecAngle, volume, type Params, type Vec } from './lattice'
import { buildScene, defaults, occupancyData, startingParams } from './scene'

describe('crystallographic geometry',()=>{
  it.each(systems)('renders $en with all three specified lengths and angles',s=>{
    const p=systemParams(s), basis=lattice(p)!
    basis.forEach((v,i)=>expect(len(v)).toBeCloseTo(p[i],10))
    angleAxes.forEach(([i,j],k)=>expect(vecAngle(basis[i],basis[j])*180/Math.PI).toBeCloseTo(p[k+3],10))
    expect(volume(basis)).toBeGreaterThan(0)
  })
  it('rejects impossible and degenerate triplets',()=>{
    expect(lattice([1,1,1,35,35,120])).toBeNull()
    expect(lattice([1,1,1,90,90,180])).toBeNull()
    expect(lattice([0,1,1,90,90,90])).toBeNull()
  })
  it('uses the actual plane and radius for an oblique angular arc',()=>{
    const [a,b]=lattice([1,1,1,90,90,120])!
    const points=arc(a,b,2)
    points.forEach(p=>{expect(len(p)).toBeCloseTo(2,10);expect(p[2]).toBeCloseTo(0,10)})
    expect(vecAngle(points[0],points.at(-1)!)*180/Math.PI).toBeCloseTo(120,10)
  })
  it('finds neighbors beyond adjacent cells in an oblique basis',()=>{
    const basis=lattice([1,1,3.05,90,2,90])!
    const contacts=nearest(basis,[{f:[0,0,0],species:0}],[0,0,0])
    expect(contacts.map(a=>a.f)).toEqual([[3,0,-1],[-3,0,1]])
  })
  it('preserves length ties and constrained right angles',()=>{
    expect(adjustSystem(systems[0],systemParams(systems[0]),0,1.4,false)).toEqual([1.4,1.4,1.4,90,90,90])
    expect(adjustSystem(systems[5],systemParams(systems[5]),3,78,false)?.slice(3)).toEqual([78,78,78])
    expect(adjustSystem(systems[3],systemParams(systems[3]),4,90,false)).toBeNull()
  })
  it('counts 14 Bravais lattices and all expected centerings',()=>{
    expect(new Set(bravais.map(b=>b.id)).size).toBe(14)
    expect(Object.fromEntries(Object.entries(centers).map(([c,fs])=>[c,fs.flatMap(periodicBoundary).reduce((n,f)=>n+share(f),0)]))).toEqual({P:1,C:2,I:2,F:4,R:1})
  })
  it.each([[0,0,0,8],[.5,0,0,4],[.5,.5,0,2],[.5,.5,.5,1]])('computes the shared cells at (%s,%s,%s)',(x,y,z,n)=>{
    const f:Vec=[x,y,z]
    expect(sharingCells(f).length).toBe(n)
    expect(share(f)).toBe(1/n)
  })
})

describe('packing and density',()=>{
  const cube=lattice([1,1,1,90,90,90])!
  it.each(cubicCells)('uses the contact radius, periodic CN, and packing fraction of $id',c=>{
    const sites=centers[c.c].map(f=>({f,species:0}))
    const contacts=nearest(cube,sites,[0,0,0])
    expect(contacts).toHaveLength(c.cn)
    expect(contacts[0].distance).toBeCloseTo(2*radiusFactor[c.id],10)
    expect(packingFactor(c)*100).toBeCloseTo({SC:52.36,BCC:68.02,FCC:74.05}[c.id],2)
  })
  it('matches the ideal HCP neighbor shell and layer separation',()=>{
    const sites=hcpSites.map(f=>({f,species:0}))
    expect(nearest(lattice(hcpParams)!,sites,[0,0,0])).toHaveLength(12)
    expect(len(sub(layerPosition(0,0,1,1),layerPosition(0,0,0,0)))).toBeCloseTo(1,10)
    const s=defaults('packing')
    expect(buildScene('packing','CCP',startingParams('packing','CCP'),s,'0/0/1').contacts.length).toBe(12)
  })
  it('converts pm, nm, and angstrom to the same calcium density',()=>{
    expect(density(4,40.078,558.8,'pm')).toBeCloseTo(1.526,3)
    expect(density(4,40.078,.5588,'nm')).toBeCloseTo(density(4,40.078,5.588,'Å'),10)
  })
})

describe('ionic structures and site occupation',()=>{
  it.each(ionic)('matches periodic neighbors and conventional-cell multiplicities for $en',ion=>{
    const basis=lattice(ion.p)!, basisSites=sitesOf(ion)
    ion.sites.forEach((species,i)=>{
      expect(species.flatMap(periodicBoundary).reduce((n,f)=>n+share(f),0)).toBe(ion.z[i])
      for(const f of species) expect(nearest(basis,basisSites,f,s=>s.species!==i)).toHaveLength(ion.cn[i])
    })
  })
  it.each(holeModels)('fits a central ion into the $en limiting radius',h=>{
    for(const v of h.vertices)expect(len(v)-1).toBeCloseTo(h.limit,10)
  })
  it.each(['FCC','HCP'] as const)('fills all requested fractions exactly in a %s supercell',host=>{
    for(const type of ['tetra','octa'] as const){
      for(const fraction of [0,1/3,.5,2/3,1]){
        const p:Params=startingParams('occupancy','occupancy')
        const s={...defaults('occupancy'),hostType:host,holeType:type,fraction,holes:true}
        const expected=occupancyData(host,type,fraction)
        const m=buildScene('occupancy','occupancy',p,s,null)
        expect(expected.filled/expected.total).toBeCloseTo(fraction,10)
        expect(m.atoms.filter(a=>a.species===1)).toHaveLength(expected.filled)
        expect(m.atoms.filter(a=>a.species===0)).toHaveLength(expected.hosts)
      }
    }
    expect(occupancyData(host,'octa',2/3).formula).toBe('B2A3')
    expect(occupancyData(host,'tetra',.5).formula).toBe('BA')
  })
})

