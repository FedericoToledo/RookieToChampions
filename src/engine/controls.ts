import {bindings} from './bindings.ts'
export class Controls {
    private offense:()=>boolean
    constructor(offense:()=>boolean=()=>true){this.offense=offense}
    keys=bindings()
    turbo=false
    private lastRun=-Infinity
    private held=new Map<string,string>()
    down = new Set<string>();
    tap = new Set<string>();
    released = false;
    x = 0;
    z = 0;
    pad = new Set<string>();
    press = (key: string, now=performance.now()) => {
        if(key==='shift'&&!this.down.has(key)){
            this.turbo=now-this.lastRun<=340
            this.lastRun=this.turbo?-Infinity:now
        }
        if (!this.down.has(key))
        this.tap.add(key); this.down.add(key); };
    lift = (key: string) => { if(key==='shift')this.turbo=false; if (key === 'j' && this.down.has('j'))
        this.released = true; this.down.delete(key); };
    keydown = (e: KeyboardEvent) => {
        if(e.ctrlKey||e.metaKey||e.altKey)return
        if(e.code==='ShiftRight')return
        const k=e.key.toLowerCase()
        const action=k.startsWith('arrow')?k:Object.keys(this.keys).find(a=>this.keys[a]===k)
        if(!action)return
        e.preventDefault()
        if(e.repeat)return
        // Remember the action at key-down even if possession changes before release.
        const command=this.offense()?action:action==='j'?'e':action==='k'?'mark':action
        this.held.set(e.code||k,command)
        this.press(command)
    }
    keyup = (e: KeyboardEvent) => {
        const code=e.code||e.key.toLowerCase(),action=this.held.get(code)
        this.held.delete(code)
        if(action&&![...this.held.values()].includes(action))this.lift(action)
    }
    bind() { window.addEventListener('keydown', this.keydown); window.addEventListener('keyup', this.keyup); }
    clear() { this.turbo=false; this.lastRun=-Infinity; this.held.clear(); this.down.clear(); this.tap.clear(); this.released = false; this.x = this.z = 0; }
    unbind() { window.removeEventListener('keydown', this.keydown); window.removeEventListener('keyup', this.keyup); }
    poll() {
        const g = navigator.getGamepads?.()[0];
        if (!g)
            return;
        this.x = Math.abs(g.axes[0]) > .16 ? g.axes[0] : 0;
        this.z = Math.abs(g.axes[1]) > .16 ? g.axes[1] : 0;
        ['j', 'k', 'l', ' ', 'e', 'shift', '', '', '', 'escape'].forEach((key, i) => {
            if (g.buttons[i]?.pressed) {
                this.pad.add(key);
                this.press(key);
            }
            else if (this.pad.delete(key))
                this.lift(key);
        });
    }
    move() {
        const k = (a: string, b: string) => +(this.down.has(a) || this.down.has(b));
        return { x: this.x + k('d', 'arrowright') - k('a', 'arrowleft'), z: this.z + k('s', 'arrowdown') - k('w', 'arrowup') };
    }
}
