// Screenshot scenes (?shot=cover|bite|catch|dawn): the game posed at its
// best moments, exactly as it plays — same state, same renderer, so the
// screenshots are real frames of the game, never mock-ups.

import { SPECIES } from './species.js';

const byId = (id) => SPECIES.find((s) => s.id === id);
const entry = (id, kg, value, perfect = false) =>
  ({ species: byId(id), kg, value, perfect });

export function applyShot(g, shot) {
  g.time = 12.4;
  if (shot === 'cover') {
    // Mid-fight at dusk: a sturgeon running, line singing, the day's
    // ledger already full beside the river.
    g.clock = 0.69;
    g.spot = 'channel';
    g.baitIndex = 1;
    g.coins = 246;
    g.day = 3;
    g.log = [
      entry('perch', 0.84, 18),
      entry('koi', 1.32, 73, true),
      entry('pike', 2.9, 87),
      entry('ember', 1.74, 111),
      entry('catfish', 2.41, 43),
    ];
    g.caughtToday = 5;
    g.dayWorth = 332;
    g.gear = { rod: 1, line: 1, net: 0, lantern: 1 };
    g.state = 'fighting';
    g.holding = false;
    g.fight = {
      species: byId('sturgeon'), kg: 9.6, distance: 27,
      stamina: 1.55, staminaMax: 2.4, tension: 74,
      phase: 'run', phaseT: 0.4, phaseLen: 1.6, snapT: 0, reelClickT: 0, strainT: 0,
    };
    g.message = { text: 'Hooked!', sub: 'Something heavy is on…', color: '#bfe8c9' };
    g.messageT = 2.0;
  } else if (shot === 'bite') {
    // Bright day at the reeds: the bobber just shouted.
    g.clock = 0.38;
    g.spot = 'reeds';
    g.coins = 118;
    g.day = 3;
    g.log = [entry('minnow', 0.22, 3), entry('perch', 0.61, 13), entry('ember', 1.1, 70)];
    g.caughtToday = 3;
    g.dayWorth = 86;
    g.castDist = 31;
    g.state = 'bite';
    g.biteT = 0.1;
    g.nibbles = [];
    g.waitT = 3;
  } else if (shot === 'catch') {
    // Night: a moonfish in hand, glow moths paid for themselves.
    g.clock = 0.88;
    g.spot = 'dock';
    g.baitIndex = 2;
    g.coins = 389;
    g.day = 3;
    g.log = [
      entry('eel', 1.48, 71),
      entry('koi', 1.05, 58),
      entry('moonfish', 1.92, 163, true),
    ];
    g.caughtToday = 6;
    g.dayWorth = 451;
    g.gear = { rod: 1, line: 0, net: 1, lantern: 1 };
    g.state = 'caught';
    g.lastCatch = entry('moonfish', 1.92, 163, true);
  } else if (shot === 'dawn') {
    // First light, charging a deep cast toward the channel rings.
    g.clock = 0.1;
    g.spot = 'channel';
    g.baitIndex = 1;
    g.coins = 164;
    g.day = 4;
    g.log = [entry('perch', 0.95, 21), entry('pike', 3.6, 108)];
    g.caughtToday = 2;
    g.dayWorth = 129;
    g.gear = { rod: 1, line: 1, net: 0, lantern: 0 };
    g.state = 'charging';
    g.power = 78;
    g.powerDir = 1;
  }
}
