const legacy = [
    ['Argentina', 'Liga del Sur', 'Cóndores|Lobos|Bahía Azul|Ferroviarios|Tigres|Huracán Rojo|Titanes|Quimsa Norte'],
    ['Estados Unidos', 'Liga Mayor', 'Chicago Surge|LA Orbit|Miami Sparks|Boston Knights|Phoenix Dust|Seattle Rain|Dallas Ranch|Brooklyn Steel'],
    ['Estados Unidos', 'Liga de Desarrollo', 'Austin Five|Ohio Storm|Utah Fire|Tampa Run'],
    ['Estados Unidos', 'Universitaria', 'Campus West|Delta Tech|East College|Central State'],
    ['España', 'Liga Ibérica', 'Madrid Sol|Sevilla Oro|Catalanes|Valencia Mar'],
    ['Brasil', 'Liga Tropical', 'Rio Ondas|Paulistas|Porto Sul|Bahia Raios'],
    ['Italia', 'Lega del Sole', 'Torino Re|Roma Lupi|Milano Blu|Firenze'],
    ['Francia', 'Liga Gala', 'Paris Nuit|Lyon Force|Bleu Nice|Lille Nord'],
    ['Grecia', 'Liga Helénica', 'Atenas Faro|Delfos|Creta|Olimpo'],
    ['Turquía', 'Liga del Bósforo', 'Ankara Sol|Estambul|Esmirna|Bursa'],
    ['Australia', 'Liga Austral', 'Sydney Reef|Perth Gold|Hobart Bay|Melbourne'],
    ['China', 'Liga del Este', 'Pekín Fuego|Cantón|Shanghái Río|Shenzhen']
];
export const legacyTeams=legacy.flatMap(([, , list],l)=>list.split('|').map((name,slot)=>({name,l,slot})))
