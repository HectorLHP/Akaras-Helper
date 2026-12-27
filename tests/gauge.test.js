import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluateRareRing} from '../src/components/logic.js'
import {gaugeSegments} from '../src/components/rollGauge.js'
test('gauge maps exact legacy 0, half, three, six scores to twelve equal half-step cells',()=>{
 const cases=[[{life:1},0],[{life:20},.5],[{fcr:10,strength:20,dexterity:15},3],[{fcr:10,strength:20,life:40,mana:90,allRes:11,lightningRes:30},6]]
 for(const [stats,expected] of cases){
  const result=evaluateRareRing(stats)
  assert.equal(result.ok,true)
  assert.equal(result.score,expected)
  assert.equal(result.scoreMax,expected)
  const seg=gaugeSegments(result.score,result.scoreMax,result.ok)
  assert.equal(seg.length,12)
  assert.equal(seg.filter(s=>s==='confirmed').length,expected*2)
 }
})
test('uncertain gauge retains exact lower and possible upper scores, not a midpoint',()=>{
 assert.deepEqual(gaugeSegments(1.5,2.5),[...Array(3).fill('confirmed'),...Array(2).fill('possible'),...Array(7).fill('empty')])
})
test('invalid/no result and out-of-range gauge input do not show a value',()=>{
 const invalid=evaluateRareRing({life:100})
 assert.equal(invalid.ok,false)
 assert.deepEqual(gaugeSegments(invalid.score,invalid.scoreMax,invalid.ok),[])
 assert.deepEqual(gaugeSegments(0,0,false),[])
 assert.deepEqual(gaugeSegments(.3,1),[])
 assert.deepEqual(gaugeSegments(3,2),[])
})
