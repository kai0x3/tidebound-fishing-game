// The shoal itself: one keeper, one jetty, a day that runs from first
// light to lantern dark, and everything that swims under the line.
// This module owns state and rules; render.js only paints it and
// main.js only feeds it input and time.

import { SPECIES, SPOTS, WEATHERS, TACKLE, ORDER_TEMPLATES, speciesById } from './species.js';

export const DAY_START = 6;    // 06:00, first light
export const DAY_END = 21;     // 21:00, lantern dark, stall closes
export const WATER_TOP = 0.42; // fraction of the view that is sky

export function makeWorld(rng) {
  const world = {
    rng,
    day: 1,
    hour: DAY_START,
    weather: WEATHERS[1],
    spotIndex: 0,
    coins: 40,
    tackle: { rod: 0, line: 0, bait: 0, lamp: 0 },
    creel: [],            // today's unsold catch: {speciesId, kg, value}
    log: [],              // every catch ever: {day, speciesId, kg, value}
    journal: {},          // speciesId -> {count, bestKg}
    orders: [],           // {speciesId, need, have, bonusPer, text, done}
    totalEarned: 0,
    totalCaught: 0,
    bestCatch: null,
    phase: 'title',       // title|aim|charge|flight|wait|bite|fight|caught|shop|journal|dayend|help
    returnPhase: 'aim',
    aimX: 0.62,           // cast target, fraction across the water
    charge: 0,
    chargeDir: 1,
    cast: null,           // {x, y, vx, vy, landed, bobPhase}
    hooked: null,         // the fish on the line during bite/fight
    fight: null,          // {distance, tension, stamina, runTimer, reelHeld}
    lastCatch: null,
    message: '',
    messageTimer: 0,
    fish: [],             // ambient swimmers {species, x, depth, dir, speed, phase, size}
    ripples: [],
    particles: [],
    clouds: [],
    birds: [],
    time: 0,
    biteTimer: 0,
    nibbleTimer: 0,
    shopTab: 'sell',
    shopCursor: 0,
    daySummary: null,
    stats: { casts: 0, bites: 0, hookedCount: 0, escaped: 0, snapped: 0 },
  };

  for (let i = 0; i < 7; i++) {
    world.clouds.push({ x: rng.next(), y: rng.range(0.04, 0.30), s: rng.range(0.6, 1.6), v: rng.range(0.002, 0.006) });
  }
  rollWeather(world);
  rollOrders(world);
  stockShoal(world);
  return world;
}

export function spot(world) { return SPOTS[world.spotIndex]; }
export function tacklePower(world, id) {
  const track = TACKLE.find((t) => t.id === id);
  return track.tiers[world.tackle[id]].power;
}

function rollWeather(world) {
  const r = world.rng.next();
  world.weather = r < 0.30 ? WEATHERS[0] : r < 0.62 ? WEATHERS[1] : r < 0.85 ? WEATHERS[2] : WEATHERS[3];
}

function rollOrders(world) {
  const { rng } = world;
  const pool = SPECIES.filter((s) => s.rarity <= 1 && s.id !== 'boot');
  world.orders = [];
  const used = new Set();
  for (let i = 0; i < 3; i++) {
    let sp = rng.pick(pool);
    let guard = 0;
    while (used.has(sp.id) && guard++ < 12) sp = rng.pick(pool);
    used.add(sp.id);
    const tpl = rng.pick(ORDER_TEMPLATES);
    const need = rng.int(2, 4);
    world.orders.push({
      speciesId: sp.id, need, have: 0, done: false,
      bonusPer: tpl.bonusPer,
      text: tpl.text.replace('{n}', String(need)).replace('{name}', sp.name),
    });
  }
}

// Fill the water with visible swimmers. What you see is roughly what you
// can catch: species are drawn from the same weights the bite roll uses,
// so a channel full of deep shadows really is worth casting into.
export function stockShoal(world) {
  const { rng } = world;
  world.fish = [];
  const count = 16;
  for (let i = 0; i < count; i++) {
    const sp = pickSpecies(world, rng.next());
    world.fish.push({
      species: sp,
      x: rng.range(0.30, 0.98),
      depth: clamp(rng.range(sp.depth[0], sp.depth[1]), 0.04, 0.97),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(0.008, 0.03) * (1.3 - sp.fight * 0.3),
      phase: rng.range(0, Math.PI * 2),
      size: rng.range(0.7, 1.25),
      interest: 0,
    });
  }
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }

// How much a species wants to bite right now: its hours, the spot's depth
// bias against its home band, the weather, the lantern after dark, and
// how far out the bobber landed (farther casts reach deeper water).
export function biteWeight(world, sp, castDepth) {
  const hour = world.hour;
  const [h0, h1] = sp.hours;
  let hourFactor;
  if (hour >= h0 && hour <= h1) hourFactor = 1;
  else {
    const dist = hour < h0 ? h0 - hour : hour - h1;
    hourFactor = Math.max(0.02, 0.35 - dist * 0.12);
  }
  const mid = (sp.depth[0] + sp.depth[1]) / 2;
  const depthFactor = Math.max(0.05, 1 - Math.abs(mid - castDepth) * 1.7);
  const rarityBase = [10, 4.2, 1.5, 0.38][sp.rarity];
  let w = rarityBase * hourFactor * depthFactor;
  if (sp.rarity >= 2) w *= world.weather.rareBoost;
  if (hour >= 18.5 && sp.rarity >= 1) w *= tacklePower(world, 'lamp') * 0.9;
  if (sp.id === 'boot') w = 0.55 * depthFactor;
  return w;
}

export function pickSpecies(world, castDepth) {
  const rows = SPECIES.map((sp) => ({ sp, weight: biteWeight(world, sp, castDepth) }));
  return world.rng.weighted(rows).sp;
}

export function rollWeight(world, sp) {
  const t = world.rng.bell();
  return +(sp.kg[0] + (sp.kg[1] - sp.kg[0]) * Math.pow(t, 1.35)).toFixed(2);
}

export function catchValue(sp, kg) {
  return Math.max(1, Math.round(sp.price * kg * (1 + sp.rarity * 0.25)));
}

// ---- the cast -----------------------------------------------------------

export function beginCharge(world) {
  world.phase = 'charge';
  world.charge = 0;
  world.chargeDir = 1;
}

export function releaseCast(world, audio) {
  const power = 0.25 + world.charge * 0.75;
  const reach = power * tacklePower(world, 'rod');
  // The keeper stands at x=0.20; a full-power cast with the best rod
  // lands near the far edge. aimX nudges the landing spot sideways.
  const landX = clamp(0.30 + reach * 0.52 + (world.aimX - 0.62) * 0.35, 0.30, 0.97);
  world.cast = {
    x: 0.215, y: WATER_TOP - 0.16,
    tx: landX, t: 0, dur: 0.55 + reach * 0.35,
    landed: false, bobPhase: world.rng.range(0, 6),
    depth: clamp((landX - 0.30) / 0.67 * 0.75 + spot(world).depthBias * 0.45, 0.08, 0.98),
  };
  world.phase = 'flight';
  world.stats.casts++;
  advanceTime(world, 0.10);
  if (audio) audio.castWhoosh();
}

export function advanceTime(world, hours) {
  world.hour += hours;
  if (world.hour >= 13 && world.hour - hours < 13 && world.rng.chance(0.5)) {
    rollWeather(world);
    say(world, `The weather turns: ${world.weather.name.toLowerCase()}.`);
  }
}

export function say(world, text, seconds = 3.2) {
  world.message = text;
  world.messageTimer = seconds;
}

// A fish has found the bait. The bite window is short; the rarer and
// stronger the fish, the faster the keeper must strike.
export function startBite(world, audio) {
  const sp = pickSpecies(world, world.cast.depth);
  const kg = rollWeight(world, sp);
  world.hooked = { species: sp, kg, value: catchValue(sp, kg) };
  world.phase = 'bite';
  world.biteTimer = clamp(1.15 - sp.fight * 0.28, 0.55, 1.1);
  world.stats.bites++;
  splashAt(world, world.cast.tx, 14);
  if (audio) audio.bite();
}

export function strikeHook(world, audio) {
  const sp = world.hooked.species;
  world.phase = 'fight';
  world.fight = {
    distance: 26 + sp.fight * 22 + world.hooked.kg * 1.6,
    maxDistance: 90,
    tension: 0.25,
    stamina: 0.55 + sp.fight * 0.75 + world.hooked.kg * 0.05,
    runTimer: world.rng.range(0.8, 1.8),
    running: 0,
    reelHeld: false,
    fishX: world.cast.tx,
    fishDepth: clamp((sp.depth[0] + sp.depth[1]) / 2, 0.1, 0.95),
    jump: 0,
  };
  world.stats.hookedCount++;
  splashAt(world, world.cast.tx, 22);
  if (audio) { audio.hookSet(); audio.splash(sp.fight > 1); }
  say(world, `Hooked! Something ${sp.rarity >= 2 ? 'rare' : 'strong'} is on the line…`, 2.2);
}

export function missBite(world) {
  world.hooked = null;
  world.phase = 'aim';
  world.cast = null;
  say(world, 'Too slow — the bobber settles, empty.');
}

export function landCatch(world, audio) {
  const { species: sp, kg, value } = world.hooked;
  const entry = { day: world.day, speciesId: sp.id, kg, value };
  world.creel.push(entry);
  world.log.push(entry);
  world.totalCaught++;
  const j = world.journal[sp.id] || { count: 0, bestKg: 0 };
  const isNew = j.count === 0;
  const isBest = kg > j.bestKg;
  j.count++;
  j.bestKg = Math.max(j.bestKg, kg);
  world.journal[sp.id] = j;
  if (!world.bestCatch || value > world.bestCatch.value) world.bestCatch = entry;
  for (const order of world.orders) {
    if (!order.done && order.speciesId === sp.id) {
      order.have = Math.min(order.need, order.have + 1);
      if (order.have >= order.need) order.done = true;
    }
  }
  world.lastCatch = { ...entry, isNew, isBest };
  world.hooked = null;
  world.fight = null;
  world.cast = null;
  world.phase = 'caught';
  advanceTime(world, 0.25);
  if (audio) audio.land();
}

export function loseFish(world, audio, snapped) {
  const sp = world.hooked ? world.hooked.species : null;
  world.hooked = null;
  world.fight = null;
  world.cast = null;
  world.phase = 'aim';
  if (snapped) {
    world.stats.snapped++;
    say(world, 'The line sings — then snaps. Gone.');
    if (audio) audio.snap();
  } else {
    world.stats.escaped++;
    say(world, sp && sp.rarity >= 2 ? 'It shakes the hook and is gone. So close.' : 'It slips the hook at the jetty edge.');
    if (audio) audio.splash(false);
  }
  advanceTime(world, 0.15);
}

// ---- the stall ----------------------------------------------------------

export function creelValue(world) {
  return world.creel.reduce((sum, e) => sum + e.value, 0);
}

export function orderBonus(world) {
  return world.orders.reduce((sum, o) => sum + (o.done ? o.bonusPer * o.need : 0), 0);
}

export function sellCreel(world, audio) {
  const fish = creelValue(world);
  const bonus = orderBonus(world);
  if (fish === 0 && bonus === 0) {
    say(world, 'The creel is empty. The stall cat is unimpressed.');
    if (audio) audio.denied();
    return 0;
  }
  const total = fish + bonus;
  world.coins += total;
  world.totalEarned += total;
  world.creel = [];
  for (const o of world.orders) if (o.done) { o.done = false; o.have = 0; o.bonusPer = 0; }
  say(world, bonus > 0
    ? `Sold for ${fish} coins, plus ${bonus} in order bonuses.`
    : `Sold the day's catch for ${fish} coins.`);
  if (audio) audio.coin();
  return total;
}

export function buyTackle(world, trackId, audio) {
  const track = TACKLE.find((t) => t.id === trackId);
  const tier = world.tackle[trackId];
  if (tier >= track.tiers.length - 1) {
    say(world, `The ${track.name.toLowerCase()} is already the finest on the shoal.`);
    if (audio) audio.denied();
    return false;
  }
  const next = track.tiers[tier + 1];
  if (world.coins < next.cost) {
    say(world, `${next.name} costs ${next.cost} coins — you hold ${world.coins}.`);
    if (audio) audio.denied();
    return false;
  }
  world.coins -= next.cost;
  world.tackle[trackId] = tier + 1;
  say(world, `Bought the ${next.name}. The shoal feels smaller already.`);
  if (audio) audio.buy();
  return true;
}

export function endDay(world, audio) {
  const sold = creelValue(world) + orderBonus(world);
  const todays = world.log.filter((e) => e.day === world.day);
  world.daySummary = {
    day: world.day,
    caught: todays.length,
    kg: +todays.reduce((s, e) => s + e.kg, 0).toFixed(1),
    unsoldValue: sold,
    best: todays.reduce((best, e) => (!best || e.value > best.value ? e : best), null),
    ordersDone: world.orders.filter((o) => o.done).length,
  };
  world.phase = 'dayend';
  if (audio) audio.dayEnd();
}

export function startNextDay(world) {
  // Anything left in the creel sells at lantern-dark prices.
  const leftover = creelValue(world) + orderBonus(world);
  if (leftover > 0) {
    world.coins += leftover;
    world.totalEarned += leftover;
  }
  world.creel = [];
  world.day++;
  world.hour = DAY_START;
  world.cast = null;
  world.hooked = null;
  world.fight = null;
  rollWeather(world);
  rollOrders(world);
  stockShoal(world);
  world.phase = 'aim';
  say(world, `Day ${world.day}. ${world.weather.name} over the shoal.`, 3.6);
}

// ---- ambience -----------------------------------------------------------

export function splashAt(world, x, count) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x, y: WATER_TOP,
      vx: world.rng.range(-0.06, 0.06),
      vy: world.rng.range(-0.55, -0.18),
      life: world.rng.range(0.35, 0.8),
      size: world.rng.range(1.5, 3.5),
    });
  }
  world.ripples.push({ x, r: 0.004, life: 1 });
}

export function updateAmbience(world, dt) {
  world.time += dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  for (const cloud of world.clouds) {
    cloud.x += cloud.v * dt * (0.4 + world.weather.wind);
    if (cloud.x > 1.25) { cloud.x = -0.25; cloud.y = world.rng.range(0.04, 0.30); }
  }
  if (world.rng.chance(dt * 0.05) && world.birds.length < 3) {
    world.birds.push({ x: -0.05, y: world.rng.range(0.08, 0.24), v: world.rng.range(0.03, 0.055), phase: world.rng.range(0, 6) });
  }
  for (const bird of world.birds) bird.x += bird.v * dt;
  world.birds = world.birds.filter((b) => b.x < 1.1);

  // Ambient fish cruise their depth band and turn at the edges. When a
  // bobber is waiting, the nearest few drift toward it — the visible
  // promise of a bite.
  const bobber = world.phase === 'wait' && world.cast ? world.cast.tx : null;
  for (const f of world.fish) {
    f.phase += dt * (2 + f.speed * 60);
    let vx = f.dir * f.speed;
    if (bobber !== null && Math.abs(f.x - bobber) < 0.22) {
      vx += Math.sign(bobber - f.x) * 0.012;
      f.interest = Math.min(1, f.interest + dt * 0.5);
    } else {
      f.interest = Math.max(0, f.interest - dt * 0.4);
    }
    f.x += vx * dt;
    if (f.x > 0.99) { f.x = 0.99; f.dir = -1; }
    if (f.x < 0.27) { f.x = 0.27; f.dir = 1; }
    const home = clamp((f.species.depth[0] + f.species.depth[1]) / 2, 0.05, 0.96);
    f.depth += (home - f.depth) * dt * 0.15 + Math.sin(f.phase * 0.7) * dt * 0.01;
  }
  for (const r of world.ripples) { r.r += dt * 0.05; r.life -= dt * 0.55; }
  world.ripples = world.ripples.filter((r) => r.life > 0);
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 1.5 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0 && p.y < WATER_TOP + 0.02);
  if (world.rng.chance(dt * 0.35)) {
    world.ripples.push({ x: world.rng.range(0.3, 0.98), r: 0.003, life: 0.8 });
  }
}

// The waiting game: nibbles tease, then a real bite arrives at a rate set
// by bait, weather and how deep the cast landed.
export function updateWait(world, dt, audio) {
  advanceTime(world, dt * 0.02);
  const rate = 0.16 * tacklePower(world, 'bait') * world.weather.biteRate
    * (0.7 + world.cast.depth * 0.6);
  world.nibbleTimer -= dt;
  if (world.nibbleTimer <= 0) {
    world.nibbleTimer = world.rng.range(0.7, 2.2);
    if (world.rng.chance(0.55)) {
      world.ripples.push({ x: world.cast.tx, r: 0.004, life: 0.9 });
      if (audio) audio.nibble();
    }
  }
  if (world.rng.chance(rate * dt)) startBite(world, audio);
}

// The fight: hold to reel. Reeling gains line but builds tension; the
// fish runs in bursts that spike tension and steal line back. Keep the
// needle out of the red and the fish tires; let it sit slack too long
// and the hook works loose.
export function updateFight(world, dt, audio) {
  advanceTime(world, dt * 0.015);
  const fight = world.fight;
  const sp = world.hooked.species;
  const linePower = tacklePower(world, 'line');
  const rodPower = tacklePower(world, 'rod');

  fight.runTimer -= dt;
  if (fight.runTimer <= 0) {
    fight.running = world.rng.range(0.5, 1.1) * (0.6 + sp.fight * 0.5);
    fight.runTimer = world.rng.range(1.0, 2.4) / (0.7 + sp.fight * 0.4);
    if (world.rng.chance(0.4)) fight.jump = 1;
    splashAt(world, fight.fishX, 10);
    if (audio) audio.splash(sp.fight > 1);
  }
  const running = fight.running > 0;
  if (running) fight.running -= dt;
  if (fight.jump > 0) fight.jump = Math.max(0, fight.jump - dt * 1.6);

  const tired = clamp(1 - fight.stamina / (0.55 + sp.fight * 0.75), 0, 1);
  if (fight.reelHeld) {
    const gain = (7.5 * rodPower) * (running ? 0.25 : 1) * (0.55 + tired * 0.7);
    fight.distance -= gain * dt;
    fight.tension += dt * (0.34 + sp.fight * 0.30) * (running ? 1.9 : 1) / linePower;
    fight.stamina -= dt * 0.16 * (0.6 + tired);
    if (audio && world.rng.chance(dt * 14)) audio.reelClick(running);
  } else {
    fight.tension -= dt * 0.55;
    fight.stamina -= dt * 0.03;
    if (running) fight.distance += dt * (5 + sp.fight * 6) * (1 - tired * 0.6);
  }
  if (running && !fight.reelHeld) fight.tension += dt * 0.10;
  fight.tension = clamp(fight.tension, 0, 1.15);
  fight.stamina = Math.max(0, fight.stamina);

  // Where the fish shows in the water follows the line that's left.
  const frac = clamp(fight.distance / fight.maxDistance, 0, 1);
  fight.fishX = lerp(0.30, 0.92, frac);
  fight.fishDepth = clamp(fight.fishDepth + Math.sin(world.time * 2.1) * dt * 0.05, 0.08, 0.95);

  if (fight.tension >= 1) { loseFish(world, audio, true); return; }
  if (fight.distance >= fight.maxDistance) { loseFish(world, audio, false); return; }
  if (fight.distance <= 0) { landCatch(world, audio); return; }
  // Slack line for too long lets a lively fish shake free.
  if (fight.tension < 0.04 && sp.fight > 0.6 && world.rng.chance(dt * 0.10)) {
    loseFish(world, audio, false);
  }
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export { speciesById };
