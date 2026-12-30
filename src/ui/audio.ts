function clip(name:string,volume:number){
 const path='audio/'+name+'.mp3'
 const audio=new Audio((globalThis as typeof globalThis & {ldbModels?:Record<string,string>}).ldbModels?.[path]??'/'+path)
 audio.volume=volume
 return audio
}
export function courtAudio(){
 const bed=clip('ambiente',.24),net=clip('red',.56),fans=clip('tribuna',.22)
 bed.loop=true
 const play=(a:HTMLAudioElement)=>{if(localStorage.sound!=='off')void a.play().catch(()=>{})}
 return {
  active(on:boolean){if(on)play(bed);else for(const a of [bed,net,fans])a.pause()},
  score(){for(const a of [net,fans]){a.currentTime=0;play(a)}}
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
