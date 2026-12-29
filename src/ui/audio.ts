let context: AudioContext | undefined;
export function sound(type = 'pick') {
    if (localStorage.getItem('sound') === 'off' || !window.AudioContext)
        return;
    const ctx = context ??= new AudioContext();
    if (ctx.state === 'suspended')
        void ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type === 'win' ? 'triangle' : 'sine';
    o.frequency.value = type === 'bounce' ? 145 : type === 'win' ? 310 : 540;
    o.frequency.exponentialRampToValueAtTime(type === 'win' ? 1120 : 60, t + .12);
    g.gain.setValueAtTime(.085, t);
    g.gain.exponentialRampToValueAtTime(.001, t + (type === 'win' ? .48 : .125));
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(t + .5);
}
