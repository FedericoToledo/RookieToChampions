import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.route(/src\/engine\/player\.ts(\?.*)?$/,async route=>{
  const res=await route.fetch()
  const body=(await res.text()).replace(/(\s+)constrainPose\(bones, root, scale\);/g,'$1constrainPose(bones, root, scale);window.audit(bones,root,scale);')
  await route.fulfill({response:res,body})
 })
 await p.addInitScript(()=>{
  window.stats={frames:0}
  window.audit=(bones,root,k)=>{
   const pt=n=>bones[n].getWorldPosition(root.position.clone())
   const left=pt('LeftArm'),right=pt('RightArm'),mid=left.clone().lerp(right,.5)
   const x=left.clone().sub(right).normalize(),y=mid.clone().sub(pt('Hips')).normalize()
   const z=x.clone().cross(y).normalize()
   y.crossVectors(z,x)
   const check=(key,fail)=>{if(fail)stats[key]=(stats[key]||0)+1}
   stats.frames++
   for(const s of [1,-1]){
    const name=s===1?'Left':'Right'
    for(const arm of [true,false]){
     const [a,b,c]=(arm?['Arm','ForeArm','Hand']:['UpLeg','Leg','Foot']).map(n=>pt(name+n))
     const axis=c.clone().sub(a).normalize(),first=b.clone().sub(a),second=c.clone().sub(b)
     check('nonfinite',!Number.isFinite(first.length()+second.length()))
     check('overbend',first.angleTo(second)>(arm?2.53:2.63))
     const bend=first.clone().addScaledVector(axis,-first.dot(axis))
     const pole=arm?x.clone().multiplyScalar(.79*s).addScaledVector(z,-.84).addScaledVector(y,-.54):axis.clone().cross(x.clone().set(1,0,-.15*s).applyQuaternion(root.quaternion))
     check(arm?'elbow':'knee',bend.dot(pole)<-.0001)
     if(!arm)continue
     check('shoulder',first.dot(z)<-.88*first.length())
     const local=p=>{const r=p.clone().sub(mid);return r.clone().set(r.dot(x)/(.21*k),(r.dot(y)+.235*k)/(.275*k),r.dot(z)/(.175*k))}
     for(const [start,end] of [[a,b],[b,c]]){
      const u=local(start),d=local(end).sub(u)
      const near=u.clone().addScaledVector(d,Math.min(1,Math.max(0,-u.dot(d)/d.lengthSq())))
      check('chest',near.lengthSq()<.999)
     }
    }
   }
  }
 })
 await p.goto('http://127.0.0.1:5173/lab.html')
 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('pts'))
 const results=await p.evaluate(all=>{
  const data=[]
  const person=document.querySelector('#person'),move=document.querySelector('#move')
  for(const opt of [...person.options].slice(0,all?4:1)){
   person.selectedIndex=opt.index;person.dispatchEvent(new Event('change'))
   for(const m of move.options){
    window.stats={frames:0};move.value=m.value;move.dispatchEvent(new Event('change'))
    data.push([m.value,stats])
   }
  }
  return data
 },process.argv.includes('--all'))
 const sum={}
 for(const [,r] of results)for(const [k,n] of Object.entries(r))sum[k]=(sum[k]||0)+n
 console.log(results.length,sum,results.filter(([,r])=>Object.keys(r).length>1).slice(0,5))
 assert.deepEqual(errors,[])
 assert.ok(results.every(([,r])=>r.frames>0&&Object.keys(r).length===1))
}finally{await browser.close()}
