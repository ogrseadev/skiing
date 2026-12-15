import test from 'node:test'
import assert from 'node:assert/strict'
import {landscape} from '../src/landscape.mjs'

test('portrait host menu becomes left margin and gesture edge becomes bottom',()=>{
  assert.deepEqual(landscape(390,844,{top:71,bottom:34,left:16,right:4}),
    {w:844,h:390,turn:true,left:71,right:34,bottom:16,top:4})
})
test('landscape host keeps its original safe edges',()=>{
  const safe={top:47,bottom:12,left:16,right:32}
  assert.deepEqual(landscape(844,390,safe),{w:844,h:390,turn:false,...safe})
})
