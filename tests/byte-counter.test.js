import test from 'node:test'
import assert from 'node:assert/strict'
import {createByteCounter} from '../src/byteCounter.js'
const harness=(adapter)=>{
 let state
 const callbacks=[]
 const tally=createByteCounter({adapter,changed:v=>state=v,schedule:fn=>{callbacks.push(fn);return callbacks.length},cancel:()=>{}})
 return {tally,get state(){return state}}
}
test('confirmed counter batches count exactly 100 feeds, no account',async()=>{
 let total=12,adds=[]
 const h=harness({read:async()=>total,add:async n=>{adds.push(n);total+=n}})
 await h.tally.refresh();assert.equal(h.state.total,12)
 for(let i=0;i<100;i++)h.tally.add()
 assert.equal(h.state.total,12);assert.equal(h.state.pending,100)
 await h.tally.flush();assert.deepEqual(adds,[100]);assert.equal(h.state.total,112)
})
test('unavailable counter never pretends zero or blocks a feed',async()=>{
 const h=harness({read:async()=>{throw Error('offline')},add:async()=>{throw Error('offline')}})
 await h.tally.refresh();assert.equal(h.state.total,null)
 h.tally.add();await h.tally.flush();assert.equal(h.state.unavailable,true);assert.equal(h.state.pending,0)
})
test('explicit rejection can retry; ambiguous failure is not retried',async()=>{
 let calls=0
 const h=harness({read:async()=>0,add:async()=>{calls++;if(calls===1)throw {code:'permission-denied'};throw Error('timeout')}})
 h.tally.add();await h.tally.flush();assert.equal(h.state.pending,1)
 await h.tally.flush();assert.equal(h.state.pending,0);assert.equal(calls,2)
})
test('snapshot values cannot move backward or display invalid values',async()=>{
 let n=50
 const h=harness({read:async()=>n,add:async()=>{}})
 await h.tally.refresh();n=40;await h.tally.refresh();assert.equal(h.state.total,50)
 n=-1;await h.tally.refresh();assert.equal(h.state.total,50);assert.equal(h.state.unavailable,true)
})
