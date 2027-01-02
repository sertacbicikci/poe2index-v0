import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const load = path => JSON.parse(readFileSync(new URL(path+'.json',import.meta.url)))
const planners = load('./src/components/guide/planner-tabs')
const plans = load('./src/components/guide/stages')
import {byLevel,exampleAt,guideUrl} from './src/components/guide/variant.js'
const skills=load('./src/components/guide/source-skills')
const counts={"fubgun-lightning-arrow-endgame":4,"ronarray-whirling-martial-artist":7,"fubgun-lightning-arrow-leveling":5,"deadrabb1t-ed-contagion-lich":6,"animeprincess-spark-comet-stormweaver":8,"ronarray-cyclone-master-at-arms":9,"deadrabb1t-ed-contagion-infernalist":6,"screamheart-shadow-daggers":7,"fubgun-shadow-leveling":5,"fgkorbyn-eviscerate-duelist":11,"ice-strike-invoker":4,"sandblast-master-at-arms":3,"spark-comet-endgame":3}
for(const build of load('../../packages/core/src/data/builds')){
  test(build.id+' matches source stages and selects valid examples',()=>{
    const plan=planners[build.id]
    const labels=plan.variants.map(v=>v.label)
    assert.equal(labels.length, counts[build.id])
    assert.equal(new Set(labels).size,labels.length)
    for(const [name,rows] of Object.entries(skills[build.id])){
      assert.ok(labels.includes(name))
      assert.ok(rows.length && rows.every(row=>row[0] && row.length>=2 && row.length<=7))
    }
    for (const v of plan.variants){
      const url=new URL(guideUrl(build.sourceUrl,v.sourceId))
      if(v.sourceId) assert.equal([...url.searchParams.values()][0],'activeVariantId,'+v.sourceId)
      assert.ok(v.level>=plan.route[0][0] && v.level<=100)
      if(v.example!==null) assert.ok(plans[build.id][exampleAt(build.id,v,v.level)]?.skills.length)
      else assert.ok(v.tip)
    }
    for(let lv=plan.route[0][0];lv<=100;lv++){
      const v=plan.variants[byLevel(plan,lv)]
      assert.ok(v)
      if(v.example!==null) assert.ok(plans[build.id][exampleAt(build.id,v,lv)])
    }
  })
}
test('Cyclone level transitions and separate Speed variants',()=>{
 const id='ronarray-cyclone-master-at-arms'
 const p=planners[id]
 assert.deepEqual(p.variants.map(v=>v.label),["Speed (NO JEWEL)","Speed (High-end)","Lvl 1-23","Lvl 23-46","Lvl 46-65","Early Endgame","Endgame","Late Endgame (Full screen)","My Character Ninja Link"])
 assert.deepEqual([1,22,23,45,46,65,66,73,85,95].map(l=>byLevel(p,l)),[2,2,3,3,4,4,5,5,6,7])
 assert.deepEqual([23,30,31,45].map(l=>exampleAt(id,p.variants[3],l)),[2,2,3,3])
 assert.equal(skills[id]['Lvl 23-46'][0][0],'Charged Slash')
 assert.equal(skills[id]['Lvl 46-65'][0][0],'Cyclone')
 assert.equal(p.variants[5].sourceId,'7')
})
const trace = load('./src/components/guide/cyclone-46-65')
const examples = load('./src/components/guide/allocations')
const roots = load('./public/guides/tree/routes')
const [nodes] = load('./public/guides/tree/nodes')
const edges = load('./public/guides/tree/edges')
function connected(ids,kind){
  const unique = new Set(ids)
  assert.equal(unique.size,ids.length)
  assert.equal(ids[0],roots[kind][0])
  for (const id of ids) assert.ok(nodes[id],id)
  const reached = new Set([ids[0]])
  for(let count=0;count!==reached.size;){
    count=reached.size
    for(const [a,b] of edges){
      if(unique.has(a) && unique.has(b) && (reached.has(a)||reached.has(b))){
        reached.add(a);reached.add(b)
      }
    }
  }
  assert.equal(reached.size,unique.size)
}
test('Cyclone paths are connected independently and the focus pins match each set',()=>{
  connected(trace.gold,'Duelist')
  connected([...trace.gold,...trace.red],'Duelist')
  connected([...trace.gold,...trace.blue],'Duelist')
  connected(Object.values(trace).flat(),'Duelist')
  assert.ok(trace.red.includes('51867') && trace.blue.includes('33400'))
})
test('All other build previews use connected paths',()=>{
  for(const b of load('../../packages/core/src/data/builds')){
    connected(examples[b.id],b.class)
    for(const stage of plans[b.id]) connected(examples[b.id].slice(0,stage.treeLevel),b.class)
  }
})
