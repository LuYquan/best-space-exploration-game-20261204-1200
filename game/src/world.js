// The Veyra Reach: star, planets, station, belt and starfield.
(function () {
  'use strict';
  var WF = window.WF || (window.WF = {});
  // One fixed seed: the Reach never reshuffles between runs.
  var SYSTEM_SEED = 20261204;
  // The survey area, in world units. The star Aurelia sits at its centre.
  var WORLD = { w: 2600, h: 1800, cx: 1300, cy: 900 };
  // Six worlds, each with its own look, resource and story.
  var PLANETS = [
    { name: 'Emberfall', kind: 'lava', orbit: 300, size: 34,
      colors: ['#ff7a2f', '#c22e12', '#ffd23f'], resource: 'Magma Crystal',
      amount: 3, angle: 0.6, speed: 0.021,
      blurb: 'Rivers of molten basalt. The crystals grow in the cooling flows.' },
    { name: 'Thalassa', kind: 'ocean', orbit: 470, size: 40,
      colors: ['#2f7fd0', '#123a6e', '#7fd4ff'], resource: 'Abyssal Sample',
      amount: 3, angle: 2.4, speed: 0.016,
      blurb: 'One endless ocean. Something glows in the deep trenches.' },
    { name: 'Veyra Prime', kind: 'garden', orbit: 640, size: 44,
      colors: ['#3fae5a', '#1d5c33', '#bfe08a'], resource: 'Biosignature',
      amount: 3, angle: 4.1, speed: 0.013,
      blurb: 'Green continents under white cloud. Life, almost certainly.' },
    { name: 'Kestrel', kind: 'gas', orbit: 830, size: 62,
      colors: ['#d8a45a', '#8a5a28', '#f2d8a0'], resource: 'Helium-3',
      amount: 4, angle: 5.3, speed: 0.010, moons: 2,
      blurb: 'A banded giant. Its moons shepherd the helium scoops.' },
    { name: 'Nyx', kind: 'ice', orbit: 1010, size: 38,
      colors: ['#bfe8f2', '#5a8fa8', '#ffffff'], resource: 'Glacial Core',
      amount: 3, angle: 1.2, speed: 0.008,
      blurb: 'Cracked ice over a black sea. The cores sing when struck.' },
    { name: 'Solmira', kind: 'ruin', orbit: 1160, size: 36,
      colors: ['#c98a6b', '#7a4a38', '#e8c9a0'], resource: 'Relic Data',
      amount: 4, angle: 3.0, speed: 0.007,
      blurb: 'Desert ruins of a vanished survey crew. Their charts survived.' },
  ];
  // Haven Station: home base, refuel dock, mission start.
  var STATION = { x: WORLD.cx + 260, y: WORLD.cy, r: 26 };
  function buildWorld() {
    var rng = WF.makeRng(SYSTEM_SEED);
    var stars = [], nebulae = [], rocks = [];
    var i, a, r;
    for (i = 0; i < 420; i++) {
      stars.push({ x: rng.range(-400, WORLD.w + 400),
        y: rng.range(-300, WORLD.h + 300),
        size: rng.pick([1, 1, 1, 2, 2, 3]), a: rng.range(0.35, 1),
        par: rng.pick([0.15, 0.3, 0.5]),
        color: rng.pick(['#ffffff', '#cfe0ff', '#ffe9c4', '#ffb0a0']) });
    }
    for (i = 0; i < 7; i++) {
      a = rng.range(0, Math.PI * 2);
      nebulae.push({ x: WORLD.cx + Math.cos(a) * rng.range(200, 1100),
        y: WORLD.cy + Math.sin(a) * rng.range(150, 800),
        r: rng.range(180, 420),
        color: rng.pick(['rgba(90, 60, 160, 0.20)', 'rgba(30, 90, 140, 0.18)',
          'rgba(160, 50, 90, 0.16)', 'rgba(40, 120, 110, 0.16)']) });
    }
    for (i = 0; i < 90; i++) {
      a = rng.range(0, Math.PI * 2);
      r = rng.range(700, 780);
      rocks.push({ x: WORLD.cx + Math.cos(a) * r,
        y: WORLD.cy + Math.sin(a) * r * 0.72,
        size: rng.range(2, 7), spin: rng.range(-0.4, 0.4), angle: rng.range(0, 6.28) });
    }
    return { planets: PLANETS, station: STATION, stars: stars,
      nebulae: nebulae, rocks: rocks };
  }
  WF.WORLD = WORLD;
  WF.buildWorld = buildWorld;
  WF.SYSTEM_SEED = SYSTEM_SEED;
  WF.STATION = STATION;
})();

