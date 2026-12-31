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

test('J y K conservan su acción hasta soltar aunque cambie la posesión',()=>{
 let attack=false
 const c=new Controls(()=>attack)
 const press=(key,code)=>c.keydown({key,code,preventDefault(){}})
 press('j','KeyJ');press('k','KeyK');press(' ','Space')
 assert.deepEqual([...c.down],['e','mark',' '])
 attack=true
 for(const code of ['KeyJ','KeyK','Space'])c.keyup({code})
 assert.ok(!c.released&&!c.down.size)
 press('j','KeyJ');press('k','KeyK')
 assert.deepEqual([...c.down],['j','k'])
 attack=false;c.keyup({code:'KeyJ'})
 assert.ok(c.released)
 press('Shift','ShiftRight');assert.ok(!c.down.has('shift'))
 press('Shift','ShiftLeft');assert.ok(c.down.has('shift'))
 c.keyup({code:'ShiftLeft'});press('Shift','ShiftLeft');assert.ok(c.turbo)
})
