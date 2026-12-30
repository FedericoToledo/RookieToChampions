import test from 'node:test'
import assert from 'node:assert/strict'
import {actions,defaults,assign} from '../src/engine/bindings.ts'
import {Controls} from '../src/engine/controls.ts'

test('teclas reasignadas, combinaciones, flechas y soltar tiro',()=>{
 const c=new Controls()
 c.keys=assign(defaults(),'j','k')
 assert.equal(c.keys.k,'j')
 assert.equal(new Set(Object.values(c.keys)).size,actions.length)
 for(const key of ['K','Shift','ArrowRight'])c.keydown({key,preventDefault(){}})
 assert.equal(c.move().x,1)
 assert.ok(c.down.has('j')&&c.down.has('shift'))
 c.keyup({key:'k'})
 assert.ok(c.released)
 c.clear()
 assert.equal(c.down.size,0)
})
