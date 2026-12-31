import test from 'node:test'
import assert from 'node:assert/strict'
import {courtAudio} from '../src/ui/audio.ts'

test('la tribuna canta dos veces después de anotar y corta al recuperar',()=>{
 const heard=[]
 globalThis.localStorage={sound:'on'}
 globalThis.Audio=class{
  constructor(url){this.url=url}
  async play(){heard.push(this.url)}
  pause(){}
 }
 const audio=courtAudio()
 audio.active(true)
 const advance=(n,defense,attack)=>{for(let i=0;i<n;i++)audio.tick(.05,0,defense,attack)}
 const chants=()=>heard.filter(x=>x==='/audio/defense.mp3').length
 advance(30,false,true)
 assert.equal(chants(),0)
 audio.score(.6,false,true)
 advance(30,false,false)
 assert.equal(chants(),1)
 advance(45,true,false)
 assert.equal(chants(),2)
 advance(450,false,true)
 assert.equal(chants(),2)
 assert.ok(heard.includes('/audio/palmas.mp3'))
 audio.score(.6,false,false)
 advance(30,false,false)
 assert.equal(chants(),2)
 audio.active(false)
})
