import { archetypes, training, type Card } from '../data/catalog.ts';

// Índices por fila, en el orden del catálogo. El recorte sigue el foco de cada escena.
const classic = [0, 4, 3, 5, 6, 6, 2, 5, 8, 7, 1, 5, 8, 3];
const newArchetypes = [0, 1, 2, 3, 4, 3, 5, 7, 8, 9, 10, 2, 0, 11];
const newTraining = [9, 10, 6, 11, 1, 3, 4, 0, 8];
const crops = [48, 45, 7, 8, 20, 9, 32, 53, 20];
const newCrops = [41, 18, 12, 17, 26, 0, 13, 0, 0, 65, 78, 14];

export function deckArt(cards: Card[], variant: number) {
    const used = new Set<number>();
    return cards.map((card, slot) => {
        const t = training.indexOf(card);
        const a = archetypes.indexOf(card);
        const original = t >= 0 ? t : classic[a];
        const fresh = crops.length + (t >= 0 ? newTraining[t] : newArchetypes[a]);
        // Alternar sin consumir el azar de la simulación ni cambiar al recargar.
        const options = (variant + slot) % 3 === 0 ? [original, fresh] : [fresh, original];
        const id = options.find(key => !used.has(key)) ?? crops.length + 5;
        used.add(id);
        const extra = id >= crops.length;
        const columns = extra ? 4 : 3;
        const index = extra ? id - crops.length : id;
        const crop = (extra ? newCrops : crops)[index];
        const position = (index % columns) * 100 / (columns - 1) + '% ' + Math.floor(index / columns) * 50 + '%';
        return { columns, crop, position };
    });
}
