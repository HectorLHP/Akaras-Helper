import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeNumericEntry} from '../src/components/numericEntry.js'
test('manual entry respects exact numeric caps while allowing partial digits and clearing',()=>{
 for(const cap of [0,2,10,11,20,25,41,50,60,110,150]){
  assert.equal(normalizeNumericEntry('1000000',cap),String(cap))
  assert.equal(normalizeNumericEntry('1,000,000',cap),String(cap))
  assert.equal(normalizeNumericEntry(String(cap),cap),String(cap))
  assert.equal(normalizeNumericEntry('',cap), '')
 }
 assert.equal(normalizeNumericEntry('1',10),'1')
 assert.equal(normalizeNumericEntry('10',10),'10')
 assert.equal(normalizeNumericEntry('9'.repeat(1000),10),'10')
})
test('invalid manual decimal, sign, exponent or text keeps previous value without inventing stats',()=>{
 for(const raw of ['1.5','-1','1e6','a','1,2','2 3'])assert.equal(normalizeNumericEntry(raw,10,'5'),'5')
 assert.equal(normalizeNumericEntry(' 012 ',20),'12')
 assert.equal(normalizeNumericEntry('invalid',10,''),'')
})
