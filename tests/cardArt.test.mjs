import { test } from 'node:test'
import assert from 'node:assert/strict'
import { archetypes, training } from '../src/data/catalog.ts'
import { deckArt } from '../src/ui/cardArt.ts'

test('Las ternas de cartas conservan la ilustración y cubren las 21 escenas sin repetir en la mano', () => {
    const scenes = new Set()
    for (const cards of [training, archetypes]) {
        for (const x of cards) for (const y of cards) for (const z of cards) {
            if (x === y || y === z || x === z) continue
            for (let phase = 0; phase < 3; phase++) {
                const hand = [x, y, z]
                const art = deckArt(hand, phase)
                assert.deepEqual(deckArt(hand, phase), art)
                const ids = art.map(({columns, position, crop}) => {
                    assert.ok(crop >= 0 && crop <= 100)
                    return columns + '/' + position
                })
                assert.equal(new Set(ids).size, 3)
                ids.forEach(id => scenes.add(id))
            }
        }
    }
    assert.equal(scenes.size, 21)
})
