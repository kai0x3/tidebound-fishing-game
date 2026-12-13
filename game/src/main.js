// Tidebound: The Lantern Shoal — main loop and phase wiring.
// The world holds the rules, render paints, audio sings; this file
// reads input, advances time, and moves between phases.

import { makeRng, seedFromQuery, shotFromQuery } from './rng.js';
import {
  makeWorld, updateAmbience, updateWait, updateFight, beginCharge,
  releaseCast, strikeHook, missBite, sellCreel, buyTackle, endDay,
  startNextDay, say, clamp, DAY_END, WATER_TOP,
} from './world.js';
import { SPOTS, TACKLE } from './species.js';
import { render, VIEW_W, VIEW_H } from './render.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const rng = makeRng(seedFromQuery());
const world = makeWorld(rng);
const audio = makeAudio();
const input = makeInput(canvas);
const staged = stageShot(world, shotFromQuery());

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

let lastPhase = world.phase;
function onPhaseChange() {
  if (world.phase === lastPhase) return;
  lastPhase = world.phase;
  const notes = {
    aim: 'On the jetty. Aim and hold to charge a cast.',
    wait: 'The bobber is out. Waiting for a bite.',
    bite: 'A bite! Strike now!',
    fight: 'Hooked! Hold to reel, ease off in the red.',
    caught: world.lastCatch ? 'Fish landed and into the creel.' : 'Landed.',
    shop: 'The catch log and market stall.',
    journal: 'The shoal journal.',
    dayend: 'Lantern dark. The day is done.',
  };
  if (notes[world.phase]) announce(notes[world.phase]);
}

function openOverlay(phase) {
  world.returnPhase = ['aim', 'wait'].includes(world.phase) ? world.phase : 'aim';
  world.phase = phase;
}
function closeOverlay() {
  world.phase = world.returnPhase === 'wait' && world.cast ? 'wait' : 'aim';
}

function handleKeys() {
  const keys = input.keys;
  if (keys.has('m')) {
    const muted = audio.toggleMute();
    say(world, muted ? 'The water goes quiet.' : 'The water sings again.');
  }
  if (world.phase === 'shop') {
    if (keys.has('arrowup') || keys.has('w')) world.shopCursor = (world.shopCursor + 4) % 5;
    if (keys.has('arrowdown') || keys.has('s')) world.shopCursor = (world.shopCursor + 1) % 5;
    if (keys.has('enter')) activateShopRow();
    if (keys.has('l') || keys.has('escape')) closeOverlay();
    return;
  }
  if (world.phase === 'journal') {
    if (keys.has('j') || keys.has('escape')) closeOverlay();
    return;
  }
  if (world.phase === 'help') {
    if (keys.has('h') || keys.has('escape')) closeOverlay();
    return;
  }
  if (['aim', 'wait'].includes(world.phase)) {
    if (keys.has('l')) { world.shopCursor = 0; openOverlay('shop'); return; }
    if (keys.has('j')) { openOverlay('journal'); return; }
    if (keys.has('h')) { openOverlay('help'); return; }
    for (let i = 0; i < SPOTS.length; i++) {
      if (keys.has(String(i + 1)) && world.spotIndex !== i) {
        world.spotIndex = i;
        world.cast = null;
        world.phase = 'aim';
        say(world, `${SPOTS[i].name}. ${SPOTS[i].blurb}`);
      }
    }
    if (keys.has('arrowleft')) world.aimX = clamp(world.aimX - 0.05, 0.32, 0.96);
    if (keys.has('arrowright')) world.aimX = clamp(world.aimX + 0.05, 0.32, 0.96);
  }
}

function activateShopRow() {
  if (world.shopCursor === 0) {
    sellCreel(world, audio);
  } else {
    buyTackle(world, TACKLE[world.shopCursor - 1].id, audio);
  }
}

function handlePress() {
  if (!input.pressed) return;
  audio.unlock();
  audio.startAmbience();
  switch (world.phase) {
    case 'title':
      world.phase = 'aim';
      say(world, `Day ${world.day}. ${world.weather.name} over the shoal. Cast when ready.`, 4);
      break;
    case 'aim':
      beginCharge(world);
      break;
    case 'wait':
      // Reel in empty and recast.
      world.cast = null;
      world.phase = 'aim';
      say(world, 'Reeled in. The shoal keeps its secrets a little longer.');
      break;
    case 'bite':
      strikeHook(world, audio);
      break;
    case 'caught':
      world.phase = world.hour >= DAY_END ? 'aim' : 'aim';
      if (world.hour >= DAY_END) endDay(world, audio);
      else say(world, 'Back to the water.');
      break;
    case 'dayend':
      startNextDay(world);
      break;
    case 'shop': {
      // Clicking a row selects and activates it.
      const row = shopRowAt(input.mouseY);
      if (row !== null) {
        world.shopCursor = row;
        activateShopRow();
      }
      break;
    }
    default:
      break;
  }
}

function shopRowAt(mouseY) {
  // Rows in design coordinates: sell row near the bottom, tackle above.
  const y = mouseY * VIEW_H;
  if (y > 92 + 540 - 102 && y < 92 + 540 - 54) return 0;
  for (let i = 0; i < TACKLE.length; i++) {
    const yy = 92 + 152 + i * 74;
    if (y > yy - 30 && y < yy + 34) return i + 1;
  }
  return null;
}

function update(dt) {
  updateAmbience(world, dt);
  handleKeys();
  handlePress();

  if (input.anyGesture) {
    audio.unlock();
    audio.startAmbience();
    input.anyGesture = false;
  }

  switch (world.phase) {
    case 'aim': {
      // The aim ring follows the mouse over the water.
      if (input.mouseX > 0.30) world.aimX = clamp(input.mouseX, 0.32, 0.96);
      break;
    }
    case 'charge': {
      world.charge += world.chargeDir * dt * 0.85;
      if (world.charge >= 1) { world.charge = 1; world.chargeDir = -1; }
      if (world.charge <= 0) { world.charge = 0; world.chargeDir = 1; }
      if (input.released || !input.held) releaseCast(world, audio);
      break;
    }
    case 'flight': {
      world.cast.t += dt;
      if (world.cast.t >= world.cast.dur) {
        world.phase = 'wait';
        world.nibbleTimer = 0.8;
        world.ripples.push({ x: world.cast.tx, r: 0.005, life: 1 });
        audio.plop();
      }
      break;
    }
    case 'wait': {
      updateWait(world, dt, audio);
      break;
    }
    case 'bite': {
      world.biteTimer -= dt;
      if (world.biteTimer <= 0) missBite(world);
      break;
    }
    case 'fight': {
      world.fight.reelHeld = input.held;
      updateFight(world, dt, audio);
      break;
    }
    default:
      break;
  }

  // Lantern dark ends the fishing, wherever the keeper stands.
  if (world.hour >= DAY_END && ['aim', 'wait'].includes(world.phase)) {
    world.cast = null;
    endDay(world, audio);
  }
  onPhaseChange();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!staged) update(dt);
  else updateAmbience(world, dt);

  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const ox = (canvas.width - VIEW_W * scale) / 2;
  const oy = (canvas.height - VIEW_H * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a1626';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  render(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A gull now and then, for the harbour of it.
setInterval(() => {
  if (!staged && rng.chance(0.4)) audio.gull();
}, 14000);

export { WATER_TOP };
