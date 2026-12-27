import {test} from 'node:test';
import assert from 'node:assert/strict';
import {convert,change,mirrorProgress,slug,rate,trendPercent} from './model.ts';
const divine={id:'divine',name:'Divine',lowPerDivine:1,highPerDivine:1};
const exalt={id:'exalted',name:'Exalted',lowPerDivine:290,highPerDivine:310,averagePerDivine:300};
test('correct quote direction',()=>{assert.equal(convert(2,divine,exalt),600);assert.equal(convert(600,exalt,divine),2);assert.equal(convert(-1,divine,exalt),null);assert.equal(convert(1,divine,undefined),null);assert.equal(rate(exalt),300);});
test('relative changes and missing points',()=>{const item={id:1,name:'Test',type:'Unique',price:10,count:1,series:[0,100]};assert.equal(change(item),100);assert.equal(change({...item,series:[null,100]}),null);assert.equal(change({...item,series:[-100,100]}),null);});
test('mirror goal',()=>{assert.deepEqual(mirrorProgress(25,100),{percent:25,remaining:75});assert.deepEqual(mirrorProgress(110,100),{percent:100,remaining:0});assert.equal(mirrorProgress(2,null),null);});
test('same unique URL as web',()=>assert.equal(slug("Ventor's Gamble"),'ventors-gamble'));

test('currency trend change uses real period endpoints',()=>{assert.ok(Math.abs(trendPercent([100, null, 120])!-20)<1e-9);assert.ok(Math.abs(trendPercent([100,80])!+20)<1e-9);assert.equal(trendPercent([100,100]),0);assert.equal(trendPercent([null,100]),null);assert.equal(trendPercent([100,null]),null);assert.equal(trendPercent([0,100]),null);assert.equal(trendPercent([]),null);});
