// Screenshot staging. A ?shot=<name>&seed=<n> link puts the shoal into
// a composed moment — real game state, real rendering, nothing faked —
// so the four hand-in screenshots show the game as it actually plays:
// the cast at golden hour, a rare fish mid-fight, the stall with a full
// creel, and the journal by lantern light.

import { speciesById } from './species.js';
import { WATER_TOP, say } from './world.js';

export function stageShot(world, name) {
  if (!name) return false;
  const { rng } = world;

  if (name === 'cover') {
    // Golden hour, a cast just landed, fish rising to it.
    world.phase = 'wait';
    world.hour = 18.6;
    world.weather = { id: 'golden', name: 'Golden Hour', biteRate: 1.15, rareBoost: 1.4, wind: 0.15 };
    world.coins = 186;
    world.totalCaught = 23;
    world.cast = { x: 0.215, y: WATER_TOP - 0.16, tx: 0.74, t: 1, dur: 1, landed: true, bobPhase: 1.2, depth: 0.72 };
    world.creel = [
      { day: 1, speciesId: 'perch', kg: 0.84, value: 10 },
      { day: 1, speciesId: 'bream', kg: 1.62, value: 23 },
      { day: 1, speciesId: 'bass', kg: 2.90, value: 75 },
      { day: 1, speciesId: 'koi', kg: 1.74, value: 90 },
    ];
    for (const f of world.fish.slice(0, 6)) {
      f.x = rng.range(0.52, 0.95);
      f.depth = rng.range(0.18, 0.62);
    }
    say(world, 'Golden hour. Something big is circling the bait…', 30);
    return true;
  }

  if (name === 'fight') {
    // A Moon Ray on the line after dark, tension near the red.
    world.phase = 'fight';
    world.hour = 20.2;
    world.weather = { id: 'calm', name: 'Flat Calm', biteRate: 0.85, rareBoost: 1.0, wind: 0 };
    world.coins = 342;
    world.totalCaught = 41;
    const sp = speciesById('ray');
    world.hooked = { species: sp, kg: 6.40, value: 307 };
    world.cast = { x: 0.215, y: WATER_TOP - 0.16, tx: 0.68, t: 1, dur: 1, landed: true, bobPhase: 0.4, depth: 0.82 };
    world.fight = {
      distance: 38, maxDistance: 90, tension: 0.74, stamina: 0.7,
      runTimer: 5, running: 0.8, reelHeld: true,
      fishX: 0.68, fishDepth: 0.34, jump: 0.55,
    };
    world.creel = [
      { day: 2, speciesId: 'sole', kg: 1.20, value: 29 },
      { day: 2, speciesId: 'eel', kg: 1.85, value: 41 },
      { day: 2, speciesId: 'squid', kg: 1.10, value: 42 },
    ];
    world.day = 2;
    say(world, 'It runs for the deep channel!', 30);
    return true;
  }

  if (name === 'stall') {
    // Mid-morning at the stall: full creel, orders nearly filled.
    world.phase = 'shop';
    world.hour = 11.4;
    world.coins = 428;
    world.totalCaught = 57;
    world.day = 3;
    world.tackle = { rod: 1, line: 1, bait: 1, lamp: 0 };
    world.shopCursor = 0;
    world.creel = [
      { day: 3, speciesId: 'mackerel', kg: 0.92, value: 17 },
      { day: 3, speciesId: 'perch', kg: 0.71, value: 9 },
      { day: 3, speciesId: 'bass', kg: 3.40, value: 88 },
      { day: 3, speciesId: 'bream', kg: 1.95, value: 27 },
      { day: 3, speciesId: 'koi', kg: 2.20, value: 114 },
      { day: 3, speciesId: 'perch', kg: 0.98, value: 12 },
    ];
    world.orders = [
      { speciesId: 'perch', need: 3, have: 3, done: true, bonusPer: 9, text: '' },
      { speciesId: 'mackerel', need: 2, have: 1, done: false, bonusPer: 14, text: '' },
      { speciesId: 'bass', need: 2, have: 1, done: false, bonusPer: 11, text: '' },
    ];
    return true;
  }

  if (name === 'journal') {
    // The journal after a good week: most species found, two legends left.
    world.phase = 'journal';
    world.hour = 19.8;
    world.coins = 612;
    world.totalCaught = 118;
    world.totalEarned = 2840;
    world.day = 6;
    const found = {
      sprat: [14, 0.28], mullet: [11, 1.31], perch: [16, 1.04], bream: [9, 2.05],
      mackerel: [8, 1.44], garfish: [5, 0.82], sole: [6, 1.66], bass: [7, 4.12],
      eel: [5, 2.30], squid: [3, 1.72], sturgeon: [2, 11.8], koi: [4, 2.86],
      ray: [2, 7.90], boot: [6, 0.80],
    };
    world.journal = {};
    for (const [id, [count, bestKg]] of Object.entries(found)) {
      world.journal[id] = { count, bestKg };
    }
    return true;
  }

  return false;
}
