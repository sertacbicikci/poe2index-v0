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
