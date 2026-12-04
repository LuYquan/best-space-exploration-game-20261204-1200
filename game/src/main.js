// Game loop, input, state machine and the survey itself.
(function () {
  'use strict';
  var WF = window.WF || (window.WF = {});
  var SOL_SECONDS = 30;
  var MAX_SOL = 12;
  var SCAN_SECONDS = 3;
  var LOG_MAX = 5;
  var SCAN_RANGE = 120;
  var DOCK_RANGE = 150;
  var RESCUE_FUEL = 60;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var world = WF.buildWorld();
  function newGame() {
    return {
      phase: 'title', sol: 1, solClock: 0, score: 0,
      resources: { 'Magma Crystal': 0, 'Abyssal Sample': 0, Biosignature: 0,
        'Helium-3': 0, 'Glacial Core': 0, 'Relic Data': 0 },
      log: [], scanned: {}, ship: WF.createShip(1560, 900),
      target: null, scan: null, particles: [], message: '',
      messageT: 0, stranded: false, endReason: '',
    };
  }
  var state = newGame();
  var keys = {};
  var mouse = { x: 0, y: 0, clicked: false };
  function planetPos(p) {
    return { x: WF.WORLD.cx + Math.cos(p.angle) * p.orbit,
      y: WF.WORLD.cy + Math.sin(p.angle) * p.orbit * 0.72 };
  }
  function nearestPlanet(x, y, maxD) {
    var best = null, bestD = maxD;
    world.planets.forEach(function (p) {
      var pos = planetPos(p);
      var d = WF.dist(x, y, pos.x, pos.y) - p.size;
      if (d < bestD) { bestD = d; best = p; }
    });
    return best;
  }
  function addLog(msg) {
    state.log.unshift(msg);
    if (state.log.length > LOG_MAX) state.log.pop();
  }
  function showMessage(msg, secs) {
    state.message = msg;
    state.messageT = secs || 4;
  }
  function totalResources() {
    var total = 0;
    Object.keys(state.resources).forEach(function (k) { total += state.resources[k]; });
    return total;
  }
  // Begin a scan when the ship is close enough to an uncharted world.
  function tryStartScan() {
    if (state.scan || state.phase !== 'play') return;
    var p = nearestPlanet(state.ship.x, state.ship.y, SCAN_RANGE);
    if (!p || state.scanned[p.name]) return;
    state.scan = { planet: p, progress: 0 };
    WF.audio.ping();
    showMessage('Scanning ' + p.name + '… hold steady.');
  }
  // A finished scan: resources, score and a log line.
  function completeScan() {
    var p = state.scan.planet;
    state.scanned[p.name] = true;
    state.resources[p.resource] += p.amount;
    state.score += 100;
    state.scan = null;
    addLog('Sol ' + state.sol + ' — ' + p.name + ': ' + p.resource +
      ' +' + p.amount + ' (' + p.blurb + ')');
    WF.audio.chime();
    burst(state.ship.x, state.ship.y, p.colors[0]);
    if (Object.keys(state.scanned).length === 6) {
      finishMission();
    }
  }
  function burst(x, y, color) {
    for (var i = 0; i < 26; i++) {
      var a = (i / 26) * Math.PI * 2;
      state.particles.push({ x: x, y: y,
        vx: Math.cos(a) * (40 + (i % 5) * 22),
        vy: Math.sin(a) * (40 + (i % 5) * 22),
        life: 0.9, color: color });
    }
  }
  function finishMission() {
    var solsLeft = MAX_SOL - state.sol;
    state.score += solsLeft * 50 + Math.round(state.ship.fuel);
    state.phase = 'complete';
    state.endReason = 'All six worlds charted with ' + solsLeft +
      ' sols to spare. The Reach is mapped.';
    WF.audio.chime();
    addLog('Sol ' + state.sol + ' — Survey complete. The Reach is mapped.');
  }
  function update(dt) {
    if (state.phase !== 'play') return;
    state.solClock += dt;
    if (state.solClock >= SOL_SECONDS) {
      state.solClock = 0;
      state.sol += 1;
      addLog('Sol ' + state.sol + ' begins. ' +
        (MAX_SOL - state.sol + 1) + ' sols left in the survey window.');
      if (state.sol > MAX_SOL) {
        state.phase = 'timeup';
        state.endReason = 'The survey window closed with ' +
          Object.keys(state.scanned).length + ' of 6 worlds charted.';
      }
    }
    // Orbit the worlds, drift the rocks, age the particles.
    world.planets.forEach(function (p) { p.angle += p.speed * dt; });
    world.rocks.forEach(function (r) { r.angle += r.spin * dt; });
    state.particles.forEach(function (pt) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    });
    state.particles = state.particles.filter(function (pt) { return pt.life > 0; });
    // Docking at Haven Station refuels the Wayfarer.
    var st = world.station;
    if (WF.dist(state.ship.x, state.ship.y, st.x, st.y) < DOCK_RANGE) {
      state.ship.fuel = Math.min(100, state.ship.fuel + 30 * dt);
      if (state.ship.fuel > 99) showMessage('Tanks full. The Reach is waiting.', 2);
    }
    // A scan in progress: hold position, or it breaks off.
    if (state.scan) {
      var p = state.scan.planet;
      var pos = planetPos(p);
      // The survey array brakes the ship so the scan can hold.
      state.ship.vx *= (1 - 2.5 * dt);
      state.ship.vy *= (1 - 2.5 * dt);
      var d = WF.dist(state.ship.x, state.ship.y, pos.x, pos.y) - p.size;
      state.scan.progress += dt / SCAN_SECONDS;
      if (d > SCAN_RANGE + 40 || state.ship.fuel <= 0) {
        state.scan = null;
        showMessage('Scan broken off — hold position near the world.');
      } else if (state.scan.progress >= 1) {
        completeScan();
      }
    }
    // Out of fuel: drift, and call the rescue tug with R.
    if (state.ship.fuel <= 0 && !state.stranded) {
      state.stranded = true;
      showMessage('Out of fuel! Press R — the rescue tug costs 1 sol.', 8);
    }
    if (state.messageT > 0) state.messageT -= dt;
    var input = {
      left: keys.ArrowLeft || keys.KeyA,
      right: keys.ArrowRight || keys.KeyD,
      thrust: keys.ArrowUp || keys.KeyW,
      brake: keys.ArrowDown || keys.KeyS,
    };
    // A planet target drifts along its orbit: keep following it, holding
    // off at scanning distance instead of flying into the world.
    if (state.ship.target && state.ship.target.planet) {
      var pl = state.ship.target.planet;
      var pp = planetPos(pl);
      var pa = Math.atan2(state.ship.y - pp.y, state.ship.x - pp.x);
      state.ship.target.x = pp.x + Math.cos(pa) * (pl.size + 70);
      state.ship.target.y = pp.y + Math.sin(pa) * (pl.size + 70);
    }
    WF.updateShip(state.ship, input, dt);
    WF.audio.setThrust(state.ship.thrusting);
  }
  // Rescue tug: back to Haven Station, one sol poorer.
  function rescue() {
    if (!state.stranded || state.phase !== 'play') return;
    state.ship.x = world.station.x + 80;
    state.ship.y = world.station.y;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.fuel = RESCUE_FUEL;
    state.ship.target = null;
    state.stranded = false;
    state.sol += 1;
    addLog('Sol ' + state.sol + ' — Rescue tug towed the Wayfarer home.');
    showMessage('Towed back to Haven Station. Fuel 60%. One sol spent.', 5);
    if (state.sol > MAX_SOL) {
      state.phase = 'timeup';
      state.endReason = 'The survey window closed with ' +
        Object.keys(state.scanned).length + ' of 6 worlds charted.';
    }
  }
  // Keyboard: fly, scan, rescue, restart, mute.
  window.addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    WF.audio.init();
    if (state.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      startGame();
    } else if (state.phase === 'play' && e.code === 'KeyE') {
      tryStartScan();
    } else if (state.phase === 'play' && e.code === 'KeyH') {
      state.ship.target = { x: world.station.x, y: world.station.y, planet: null };
      showMessage('Autopilot: flying home to Haven Station.');
    } else if (state.phase === 'play' && /^Digit[1-6]$/.test(e.code)) {
      targetPlanet(world.planets[Number(e.code.slice(5)) - 1]);
    } else if (state.phase === 'play' && e.code === 'KeyR') {
      rescue();
    } else if ((state.phase === 'complete' || state.phase === 'timeup') &&
      e.code === 'KeyR') {
      restart();
    } else if (e.code === 'KeyM') {
      WF.audio.setMuted(!WF.audio.isMuted());
    }
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  // Mouse: click a world to fly there, or the SCAN button to survey.
  canvas.addEventListener('click', function (e) {
    WF.audio.init();
    var rect = canvas.getBoundingClientRect();
    var cx = (e.clientX - rect.left) * (1280 / rect.width);
    var cy = (e.clientY - rect.top) * (720 / rect.height);
    if (state.phase === 'title') { startGame(); return; }
    if (state.phase !== 'play') return;
    var b = WF.ui.SCAN_BUTTON;
    if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
      tryStartScan();
      return;
    }
    // Clicking a world sets the autopilot; anywhere else is a waypoint.
    var cam = camera();
    var wx = cx + cam.x, wy = cy + cam.y;
    var p = nearestPlanet(wx, wy, 60);
    if (p) {
      targetPlanet(p);
    } else {
      state.ship.target = { x: wx, y: wy, planet: null };
    }
    WF.audio.click();
  });
  // Target a world by number key (1-6) or by clicking it.
  function targetPlanet(p) {
    state.ship.target = { x: planetPos(p).x, y: planetPos(p).y, planet: p };
    showMessage('Autopilot: flying to ' + p.name + '.');
  }
  // The camera follows the ship, clamped to the survey area.
  function camera() {
    var x = state.ship.x - 640;
    var y = state.ship.y - 360;
    return { x: Math.max(0, Math.min(1320, x)),
      y: Math.max(0, Math.min(1080, y)) };
  }
  function startGame() {
    state.phase = 'play';
    WF.audio.init();
    WF.audio.click();
    addLog('Sol 1 — Wayfarer launched from Haven Station. Chart all 6 worlds.');
    showMessage('Click a world to fly there, or steer with WASD.', 6);
  }
  function restart() {
    state = newGame();
    world = WF.buildWorld();
    state.phase = 'play';
    addLog('Sol 1 — Wayfarer launched from Haven Station. Chart all 6 worlds.');
  }
  // One frame: the Reach, the ship, then the HUD and the screens.
  function frame(t) {
    var cam = camera();
    WF.render.drawBackdrop(ctx, cam, world);
    WF.render.drawSystem(ctx, state, cam, world, t);
    WF.render.drawWaypoint(ctx, state.ship, cam);
    WF.render.drawShip(ctx, state.ship, cam, t);
    WF.render.drawParticles(ctx, state.particles, cam);
    WF.render.drawScanRing(ctx, state.scan, planetPos, cam, t);
    if (state.phase === 'play') {
      WF.ui.drawTopBar(ctx, state);
      WF.ui.drawLog(ctx, state);
      WF.ui.drawObjectives(ctx, state, world.planets);
      var near = state.phase === 'play' &&
        nearestPlanet(state.ship.x, state.ship.y, SCAN_RANGE) &&
        !state.scanned[nearestPlanet(state.ship.x, state.ship.y, SCAN_RANGE).name];
      WF.ui.drawScanButton(ctx, state, !!near);
      if (state.messageT > 0 && state.message) {
        WF.ui.text(ctx, state.message, 640, 90, '#ffe9a8',
          'bold 16px "Segoe UI", system-ui, sans-serif', 'center');
      }
    } else if (state.phase === 'title') {
      WF.ui.drawTitle(ctx);
    } else {
      WF.ui.drawTopBar(ctx, state);
      WF.ui.drawLog(ctx, state);
      WF.ui.drawEnd(ctx, state);
    }
  }
  // The loop: fixed-step-ish updates, render every animation frame.
  var last = 0;
  function loop(ts) {
    var dt = Math.min(0.05, last === 0 ? 0.016 : (ts - last) / 1000);
    last = ts;
    update(dt);
    frame(ts / 1000);
    requestAnimationFrame(loop);
  }
  // A read-only handle for playtests: state, without touching the game.
  window.__wayfarer = {
    state: function () {
      return { phase: state.phase, sol: state.sol, score: state.score,
        fuel: Math.round(state.ship.fuel), scanned: Object.keys(state.scanned),
        resources: state.resources, log: state.log.slice(),
        ship: { x: state.ship.x, y: state.ship.y },
        scan: state.scan ? state.scan.planet.name : null };
    },
    planetPos: planetPos,
    screenPos: function (name) {
      var p = world.planets.find(function (pl) { return pl.name === name; });
      if (!p) return null;
      var pos = planetPos(p);
      var cam = camera();
      return { x: pos.x - cam.x, y: pos.y - cam.y };
    },
    stationScreenPos: function () {
      var cam = camera();
      return { x: world.station.x - cam.x, y: world.station.y - cam.y };
    },
    worlds: function () { return world.planets.map(function (p) { return p.name; }); },
  };
  requestAnimationFrame(loop);
})();

