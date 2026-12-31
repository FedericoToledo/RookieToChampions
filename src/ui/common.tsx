import { createElement, type ReactNode, useEffect, useState } from 'react';
import { UserRound, ClipboardList, BriefcaseBusiness, Gamepad2, CalendarDays, BookOpen, Trophy, ShoppingBag, Volume2, VolumeX, Settings, ChevronRight, ArrowLeft, X, Download, Upload, Save, Maximize, Minimize, Star, Shirt, Play, SkipForward, Pause, Activity, Users, ChartColumn, Flame, Target, Dumbbell, ArrowRightLeft, Handshake, Clock, Medal, ChevronLeft, History, NotebookPen, Dices, Shield, Zap, Coins, Check, Lock, FolderOpen } from 'lucide';
import { type Card, rarity, colors, skills } from '../data/catalog';
import { deckArt } from './cardArt';

import {Streak,dialogArt} from './Streak'
import { sound } from './audio';
const icons = {
    user: UserRound, coach: ClipboardList, manager: BriefcaseBusiness, pad: Gamepad2, day: CalendarDays, book: BookOpen, trophy: Trophy, shop: ShoppingBag, on: Volume2, off: VolumeX, settings: Settings, next: ChevronRight, back: ArrowLeft, x: X, download: Download, upload: Upload, save: Save, max: Maximize, min: Minimize, star: Star, shirt: Shirt, play: Play, skip: SkipForward, pause: Pause, pulse: Activity, users: Users, chart: ChartColumn, fire: Flame, target: Target, gym: Dumbbell, trade: ArrowRightLeft, agent: Handshake, clock: Clock, medal: Medal, prev: ChevronLeft, history: History, note: NotebookPen, dice: Dices, shield: Shield, zap: Zap, coin: Coins, check: Check, lock: Lock, folder: FolderOpen
};
export type IconName = keyof typeof icons;
export function Icon({ name, size = 22 }: {
    name: IconName;
    size?: number;
}) {
    return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icons[name].map(([tag, attrs], i) => createElement(tag, { ...attrs, key: i }))}</svg>;
}
export const money = (n: number) => '$' + Math.round(n).toLocaleString('es-AR');
export {Crest,Jersey} from './Uniform'
export function Bar({ name, n }: {
    name: string;
    n: number;
}) { return <div className="bar"><small>{name}<b>{Math.round(n)}</b></small><div><i style={{ width: n + '%' }}/></div></div>; }
export function Modal({ title, close, children }: {
    title: string;
    close: () => void;
    children: ReactNode;
}) {
    useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape')
        close(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [close]);
    return <div className="veil" onClick={e => { if (e.target === e.currentTarget)
        close(); }}><section role="dialog" aria-label={title} className="modal panel"><header className="fxTitle"><Streak art={dialogArt(title)}/><h2>{title}</h2><button className="square" aria-label="Cerrar" onClick={close}><Icon name="x"/></button></header>{children}</section></div>;
}
function Illustration({ art }: { art: ReturnType<typeof deckArt>[number] }) {
    return <div className="illustration" style={{'--crop': art.crop + '%'} as React.CSSProperties}>
        <div className={art.columns === 4 ? 'art12' : undefined} style={{ backgroundPosition: art.position }}/>
    </div>;
}
export function Cards({ cards, variant, choose }: {
    cards: Card[];
    variant: number;
    choose: (i: number) => void;
}) {
    const art = deckArt(cards, variant);
    const [selected, set] = useState(-1);
    useEffect(() => { sound('win'); }, []);
    return <div className="deck">{cards.map((card, i) => <button key={card.name} className={'card ' + (selected < 0 ? '' : selected === i ? 'chosen' : 'fade')} style={{ '--accent': colors[card.level], animationDelay: i * .14 + 's' } as React.CSSProperties} disabled={selected >= 0} onClick={() => { set(i); sound('win'); setTimeout(() => choose(i), document.body.dataset.motion === 'Completa' ? 500 : 0); }}>
 <div className="face"><small>{rarity[card.level]} · {'★'.repeat(card.level + 1)}</small><Illustration art={art[i]}/><h3>{card.name}</h3><p>{card.desc}</p>{card.boost.map(([a, v]) => <strong key={a} className={v < 0 ? 'neg' : 'pos'}>{v > 0 ? '+' : ''}{v} {skills[a]}{v < 0 ? ' por un año' : ''}</strong>)}<span className="choose">Elegir <Icon name="next" size={16}/></span></div></button>)}</div>;
}
export function Embers() { return <div className="embers">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ left: (i * 37 % 100) + '%', animationDelay: -(i * 7 % 13) + 's', animationDuration: 8 + i % 7 + 's' }}/>)}</div>; }
