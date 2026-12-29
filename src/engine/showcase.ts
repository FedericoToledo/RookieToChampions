import type {MatchConfig} from '../core/model'
import {defaultProfile} from '../core/model'
import type {World} from './world'
export const exhibitConfig:MatchConfig={id:'exhibit',mode:0,team:'Plantel 06',foe:'Visitante',profile:{...defaultProfile,first:'Julián',last:'Costa',age:25,height:195,weight:91,number:8,gear:0},attrs:Array(30).fill(94),level:94,difficulty:1,score:[102,104],seconds:8.4,seed:142,archetype:4}
export const takes=['Cancha','Primer plano','Lanzamiento','Volcada','Festejo']
export function setup(w:World,take:number){
 w.reset(0);w.air=0;w.time=8.4;w.done=false;w.score=[102,104];w.seed=142
 w.net=w.slow=w.flash=w.ttl=w.freeze=w.hot=w.charge=0
 const positions=take===3||take===4?[[10.96,.45],[8,-2.6],[11.95,-.76],[9.5,-2.1]]:[[6.65,1.8],[9.26,-3.1],[8.23,1],[10.62,-2.16]]
 w.players.forEach((a,i)=>{
 a.x=positions[i][0];a.z=positions[i][1];a.dir=i<2?1:-1
 a.action=i===0?'pique':'defensa';a.pose=0;a.cool=2;a.think=1;a.tx=a.x;a.tz=a.z
 })
 w.sync(w.me)
 if(take===2){w.players[2].z=w.players[2].tz=.2;w.jump(w.players[2],'tapa');w.shoot(w.me,.02)}
 if(take===3){w.hot=5;w.shoot(w.me,.01)}
 if(take===4){w.score=[105,104];w.net=.49;w.flash=.34;w.side=1;w.pose(w.me,'celebra',1.5);w.owner=-1;w.freeze=1.4;w.b.x=12.45;w.b.y=2.6;w.b.z=0}
}