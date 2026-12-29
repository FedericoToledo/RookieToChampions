// Interpretaciones vectoriales locales para el catálogo y las camisetas.
export function Insignia({code}:{code:string}){
 const ball=<g stroke="#421d17" fill="none" strokeWidth="1.8"><circle cx="50" cy="50" r="40" fill="#e87627"/><path d="M10 50H90M50 10V90M23 20Q54 50 23 80M77 20Q46 50 77 80"/></g>
 if(code==='LAL')return <g fill="#552583" stroke="#552583" fontFamily="Georgia,serif" fontWeight="bold" fontStyle="italic" textAnchor="middle">
 <circle cx="55" cy="51" r="41" fill="#fdb927" strokeWidth="3"/>
 <path fill="none" d="M15 48Q55 54 95 36M48 11L62 91M26 22Q71 43 39 89M73 14Q42 54 86 78"/>
 <path d="M2 46H59M0 53H59M3 61H59M9 66H59" strokeWidth="1.8"/>
 <g stroke="white" strokeWidth="2" paintOrder="stroke"><text x="54" y="39" fontSize="10" textLength="66" lengthAdjust="spacingAndGlyphs">LOS ANGELES</text>
 <text x="49" y="65" fontSize="28" textLength="96" lengthAdjust="spacingAndGlyphs">LAKERS</text></g></g>
 if(code==='CHI')return <g stroke="#080808" strokeWidth="2.4" strokeLinejoin="round" fill="#ce1141">
 <text x="50" y="16" textAnchor="middle" fill="white" fontFamily="Impact,sans-serif" fontSize="16" paintOrder="stroke">CHICAGO</text>
 <text x="50" y="36" textAnchor="middle" fill="white" fontFamily="Impact,sans-serif" fontSize="23" paintOrder="stroke">BULLS</text>
 {['','translate(100)scale(-1 1)'].map(a=><g key={a} transform={a}><path d="M35 42Q10 48 5 19Q-3 55 27 56" fill="white"/><path d="M28 56L10 56Q13 68 31 65L43 87L50 88V40L28 39Z"/><path d="M28 54L46 64L31 62Z" fill="white"/><path d="M33 45L44 53L34 50Z" fill="black"/></g>)}
 <path d="M32 87L37 77L63 77L68 87L60 96H40Z"/><circle cx="42" cy="86" r="2.7" fill="black"/><circle cx="58" cy="86" r="2.7" fill="black"/></g>
 if(code==='BOS')return <g fill="#00864a"><circle cx="50" cy="50" r="47" stroke="#fff" strokeWidth="3"/><circle cx="50" cy="50" r="32" fill="white"/>
 {[0,120,240].map(n=><path key={n} transform={'rotate('+n+' 50 49)'} d="M50 49Q23 35 39 25Q46 20 50 29Q56 20 62 25Q77 35 50 49Z"/>)}<path d="M50 47Q46 69 59 74" stroke="#00864a" fill="none" strokeWidth="4"/>
 <g fontFamily="Impact,sans-serif" fill="white" fontSize="11" textAnchor="middle" letterSpacing="1"><text x="50" y="17">BOSTON</text><text x="50" y="91">CELTICS</text></g></g>
 if(code==='GSW')return <g stroke="#ffc72c" strokeWidth="3" fill="#1d428a"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="39"/><path d="M16 62L87 52M31 75V41M39 71V25M39 36Q57 50 85 42M39 34L18 56M50 41V57M62 45V56M74 46V54" fill="none"/><text x="51" y="80" stroke="none" fill="#ffc72c" fontFamily="Impact,sans-serif" fontSize="14" textAnchor="middle">GSW</text></g>
 if(code==='NYK')return <g><path d="M8 20L50 95L92 20Z" fill="#c7cbd0" stroke="#006bb6" strokeWidth="5"/><g transform="translate(19 26) scale(.62)">{ball}</g><text x="50" y="38" fontFamily="Impact,sans-serif" fontSize="32" stroke="#006bb6" strokeWidth="5" paintOrder="stroke" fill="#ff7518" textAnchor="middle">KNICKS</text></g>
 return null
}