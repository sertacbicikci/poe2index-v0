// Run with node --test apps/web/passives.test.mjs from the repository root.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const load = path => JSON.parse(readFileSync(new URL(path+'.json',import.meta.url)))
const paths = load('./src/components/guide/allocations')
const plans = load('./src/components/guide/stages')
const roots = load('./public/guides/tree/routes')
const [nodes] = load('./public/guides/tree/nodes')
const neighbors = new Map()
for(const [a,b] of load('./public/guides/tree/edges')){
  for(const [from,to] of [[a,b],[b,a]]){
    if(!neighbors.has(from)) neighbors.set(from,new Set())
    neighbors.get(from).add(to)
  }
}
for(const build of load('../../packages/core/src/data/builds')){
  test(build.id+' has a connected progression through level 100',()=>{
    const [root,...route]=paths[build.id]
    assert.equal(root,roots[build.class][0])
    assert.equal(route.length,99+24+2)
    const seen=new Set([root])
    for(const id of route){
      assert.ok(!seen.has(id),'duplicate '+id)
      assert.ok([34,49,69].includes(nodes[id][2]),'invalid passive '+id)
      assert.ok([...neighbors.get(id)].some(x=>seen.has(x)),'disconnected '+id)
      seen.add(id)
    }
    let level=0
    for(const stage of plans[build.id]){
      assert.ok(Number.isInteger(stage.treeLevel) && stage.treeLevel>level && stage.treeLevel<=100)
      level=stage.treeLevel
      const range=stage.label.match(/^Lv\. (\d+)–(\d+)$/)
      if(range) assert.equal(level,Number(range[2]))
    }
  })
}
