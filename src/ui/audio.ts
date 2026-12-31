function clip(name:string,volume:number){
 const path='audio/'+name+'.mp3'
 const audio=new Audio((globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.[path]??'/'+path)
 audio.volume=volume
 return audio
}
export function courtAudio(){
 const beds=[clip('murmullo',0),clip('murmullo',0)]
 const net=clip('red',.4),fans=[clip('tribuna',.2),clip('ovacion',.3),clip('grada',.3)]
 const camera=clip('camara',.1),horn=clip('corneta',.12)
 const defense=clip('defense',.24),clap=clip('palmas',.14)
 const whistle=clip('silbato',.14),blast=clip('bocina',.105)
 const all=[...beds,net,...fans,camera,horn,defense,clap,whistle,blast]
 let chantAt=0,replyAt=Infinity,started=false
 let active=false,age=0,swap=0,idx=0,hornAt=0,shutterAt=Infinity,last=0
 function play(a:HTMLAudioElement,volume:number,start=0){
  if(!active||localStorage.sound==='off')return
  a.volume=volume
  a.currentTime=start
  a.playbackRate=.94+Math.random()*.13
  a.preservesPitch=false
  void a.play().catch(()=>{})
 }
 return {
  active(on:boolean){
   active=on
   if(!on){for(const a of all)a.pause();return}
   age=swap=0;hornAt=15+Math.random()*12;shutterAt=replyAt=Infinity;chantAt=3+Math.random()*4
  },
  tick(dt:number,finale:number,defending:boolean){
   if(!active)return
   if(!started){started=true;play(whistle,.14)}
   age+=dt
   if(!defending)replyAt=Infinity
   if(defending&&age>=chantAt){
    play(defense,.24+.08*finale)
    replyAt=age+1.35
    chantAt=age+14+Math.random()*12
    hornAt=Math.max(hornAt,age+5)
   }
   if(age>=replyAt){play(clap,.15);replyAt=Infinity}
   if(age>=swap){
    idx=1-idx
    play(beds[idx],0,Math.random()*4)
    swap=age+9+Math.random()*3
   }
   const volume=.105+.09*finale
   for(const [i,a] of beds.entries()){
    a.volume=Math.max(0,Math.min(volume,a.volume+(i===idx?1:-1)*dt*.09))
    if(i!==idx&&!a.volume&&!a.paused)a.pause()
   }
   if(age>=hornAt&&!defending){
    play(horn,.1+.07*finale)
    chantAt=Math.max(chantAt,age+2)
    hornAt=age+19+Math.random()*20
   }
   if(age>=shutterAt){play(camera,.15);shutterAt=Infinity}
  },
  score(power:number,dunk:boolean){
   play(net,.37)
   const choice=power<.4?0:last===1?2:1
   if(choice)last=choice
   for(const a of fans)if(!a.paused)a.volume*=.36
   play(fans[choice],.13+.42*power)
   if(power>.4||Math.random()<.25)play(camera,.055+.15*power)
   shutterAt=dunk?age+1.16:Infinity
  },
  finish(){play(blast,.105);play(fans[2],.51)}
 }
}
let context: AudioContext | undefined;
export function sound(type = 'pick') {
    if (localStorage.getItem('sound') === 'off' || !window.AudioContext)
        return;
    if(type==='win'){
        const net=clip('red',.48)
        void net.play().catch(()=>{})
        return
    }
    const ctx = context ??= new AudioContext();
    if (ctx.state === 'suspended')
        void ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'sine';
    o.frequency.value = type === 'bounce' ? 145 : 540;
    o.frequency.exponentialRampToValueAtTime(60, t + .12);
    g.gain.setValueAtTime(.085, t);
    g.gain.exponentialRampToValueAtTime(.001, t + .125);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(t + .5);
}
