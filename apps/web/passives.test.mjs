import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const load = path => JSON.parse(readFileSync(new URL(path+'.json',import.meta.url)))
const planners = load('./src/components/guide/planner-tabs')
const plans = load('./src/components/guide/stages')
for(const build of load('../../packages/core/src/data/builds')){
  test(build.id+' has a planner choice for each stage',()=>{
    const {tabs,defaults} = planners[build.id]
    assert.equal(defaults.length,plans[build.id].length)
    assert.equal(new Set(tabs).size,tabs.length)
    assert.ok(build.sourceUrl.startsWith('https://mobalytics.gg/poe-2/'))
    let level=0
    for(const [i,stage] of plans[build.id].entries()){
      assert.ok(tabs[defaults[i]]?.trim())
      assert.ok(Number.isInteger(stage.treeLevel) && stage.treeLevel>level && stage.treeLevel<=100)
      level=stage.treeLevel
    }
  })
}
test('Cyclone uses the guide breakpoints and separate endgame variants',()=>{
  const {tabs,defaults}=planners['ronarray-cyclone-master-at-arms']
  assert.deepEqual(defaults.map(i=>tabs[i]),['Lvl 1-23','Lvl 1-23','Lvl 23-46','Lvl 23-46','Lvl 46-65','Early Endgame','Speed (NO JEWEL)'])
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
    if(b.id==='ronarray-cyclone-master-at-arms') continue
    for(const stage of plans[b.id]) connected(examples[b.id].slice(0,stage.treeLevel),b.class)
  }
})
