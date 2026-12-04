// Drawing the Reach: space, worlds, ship and effects.
(function () {
  'use strict';
  var WF = window.WF || (window.WF = {});
  var TAU = Math.PI * 2;
  // Canvas-space helper: round a number for crisp pixel lines.
  function rr(n) { return Math.round(n) + 0.5; }
  // The deep-space backdrop: gradient, nebulae, then stars.
  function drawBackdrop(ctx, cam, world) {
    var g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, '#050914');
    g.addColorStop(0.55, '#0a1030');
    g.addColorStop(1, '#120a24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 720);
    var i, s, sx, sy;
    for (i = 0; i < world.nebulae.length; i++) {
      var nb = world.nebulae[i];
      var ng = ctx.createRadialGradient(nb.x - cam.x, nb.y - cam.y, 0,
        nb.x - cam.x, nb.y - cam.y, nb.r);
      ng.addColorStop(0, nb.color);
      ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ng;
      ctx.fillRect(nb.x - cam.x - nb.r, nb.y - cam.y - nb.r, nb.r * 2, nb.r * 2);
    }
    for (i = 0; i < world.stars.length; i++) {
      s = world.stars[i];
      sx = s.x - cam.x * s.par;
      sy = s.y - cam.y * s.par;
      if (sx < -4 || sx > 1284 || sy < -4 || sy > 724) continue;
      ctx.globalAlpha = s.a;
      ctx.fillStyle = s.color;
      ctx.fillRect(sx, sy, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }
  // Orbit rings, the star, then every world in its place.
  function drawSystem(ctx, state, cam, world, t) {
    var i, p, pos;
    ctx.strokeStyle = 'rgba(120, 150, 220, 0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 8]);
    for (i = 0; i < world.planets.length; i++) {
      ctx.beginPath();
      ctx.ellipse(WF.WORLD.cx - cam.x, WF.WORLD.cy - cam.y,
        world.planets[i].orbit, world.planets[i].orbit * 0.72, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Aurelia, the system's star: a bright core with a warm halo.
    var sx = WF.WORLD.cx - cam.x, sy = WF.WORLD.cy - cam.y;
    var glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 130);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    glow.addColorStop(0.25, 'rgba(255, 190, 90, 0.55)');
    glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 130, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(sx, sy, 46, 0, TAU);
    ctx.fill();
    // Every world, drawn by kind, with its label and scan state.
    for (i = 0; i < world.planets.length; i++) {
      p = world.planets[i];
      pos = { x: WF.WORLD.cx + Math.cos(p.angle) * p.orbit,
        y: WF.WORLD.cy + Math.sin(p.angle) * p.orbit * 0.72 };
      drawPlanet(ctx, state, p, pos, cam, t);
    }
    drawStation(ctx, world.station, cam, t);
    drawRocks(ctx, world.rocks, cam, t);
  }
  // One world: base disc, kind-specific surface, ring for Kestrel.
  function drawPlanet(ctx, state, p, pos, cam, t) {
    var x = pos.x - cam.x, y = pos.y - cam.y;
    if (x < -120 || x > 1400 || y < -120 || y > 840) return;
    var g = ctx.createRadialGradient(x - p.size * 0.35, y - p.size * 0.35, 2,
      x, y, p.size * 1.05);
    g.addColorStop(0, p.colors[2]);
    g.addColorStop(0.45, p.colors[0]);
    g.addColorStop(1, p.colors[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, TAU);
    ctx.clip();
    if (p.kind === 'gas') {
      ctx.strokeStyle = 'rgba(242, 216, 160, 0.75)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y, p.size * 1.5, p.size * 0.42, -0.35, 0, TAU);
      ctx.stroke();
    }
    if (p.kind === 'lava') {
      ctx.fillStyle = 'rgba(255, 210, 63, 0.85)';
      ctx.beginPath();
      ctx.arc(x - p.size * 0.3, y + p.size * 0.2, p.size * 0.22, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + p.size * 0.35, y - p.size * 0.3, p.size * 0.14, 0, TAU);
      ctx.fill();
    }
    if (p.kind === 'ice' || p.kind === 'ruin') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.5;
      var craters = p.kind === 'ice' ? 5 : 3;
      for (var ci = 0; ci < craters; ci++) {
        ctx.beginPath();
        ctx.arc(x - p.size * 0.5 + ci * p.size * 0.28,
          y + p.size * 0.3 - (ci % 2) * p.size * 0.25, p.size * 0.12, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Kestrel's two moons ride their own small orbits.
    if (p.kind === 'gas') {
      for (var mi = 0; mi < 2; mi++) {
        var ma = t * 0.6 + mi * 2.1;
        var mr = p.size + 26 + mi * 16;
        ctx.fillStyle = '#d8c8a8';
        ctx.beginPath();
        ctx.arc(x + Math.cos(ma) * mr, y + Math.sin(ma) * mr * 0.9, 5, 0, TAU);
        ctx.fill();
      }
    }
    // Label: name above, resource below, a tick once charted.
    // Kept on screen, and hidden when it would fall under a HUD panel.
    var ly = y - p.size - 24;
    var lx = Math.max(72, Math.min(1208, x));
    var blocked = (lx + 70 > 12 && lx - 70 < 652 && ly + 24 > 10 && ly < 66) ||
      (lx + 70 > 1000 && lx - 70 < 1268 && ly + 24 > 86 && ly < 296) ||
      (lx + 70 > 12 && lx - 70 < 432 && ly + 24 > 640 && ly < 708) ||
      (lx + 70 > 1080 && lx - 70 < 1248 && ly + 24 > 640 && ly < 684);
    if (!blocked) {
      ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.name + (state.scanned[p.name] ? ' ✓' : ''), lx, y - p.size - 22);
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#9fd0ff';
      ctx.fillText(p.resource + ' +' + p.amount, lx, y - p.size - 6);
      ctx.textAlign = 'left';
    }
  }
  // Haven Station: a ring dock with a beacon light.
  function drawStation(ctx, station, cam, t) {
    var x = station.x - cam.x, y = station.y - cam.y;
    ctx.strokeStyle = '#7fd4ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, station.r, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, station.r * 0.55, 0, TAU);
    ctx.stroke();
    var blink = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.fillStyle = 'rgba(255, 210, 63, ' + (0.4 + 0.6 * blink) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, TAU);
    ctx.fill();
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7fd4ff';
    ctx.fillText('HAVEN STATION', x, y - station.r - 10);
    ctx.textAlign = 'left';
  }
  // The asteroid belt: slow grey rocks between the inner worlds.
  function drawRocks(ctx, rocks, cam, t) {
    ctx.fillStyle = '#8a94a8';
    rocks.forEach(function (r) {
      var x = r.x - cam.x, y = r.y - cam.y;
      if (x < -12 || x > 1292 || y < -12 || y > 732) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r.angle);
      ctx.fillRect(-r.size / 2, -r.size / 2, r.size, r.size * 0.7);
      ctx.restore();
    });
  }
  // The Wayfarer: a dart hull, a gold stripe, a live engine flame.
  function drawShip(ctx, ship, cam, t) {
    var x = ship.x - cam.x, y = ship.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      var flick = 10 + Math.sin(t * 40) * 4;
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(0, 10 + flick + 8);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8f0ff';
    ctx.strokeStyle = '#7fa8e0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 10);
    ctx.lineTo(4, 7);
    ctx.lineTo(-4, 7);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, -4, 3.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // Discovery bursts and the scan ring around a world being surveyed.
  function drawParticles(ctx, particles, cam) {
    particles.forEach(function (pt) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - cam.x - 2, pt.y - cam.y - 2, 4, 4);
    });
    ctx.globalAlpha = 1;
  }
  function drawWaypoint(ctx, ship, cam) {
    if (!ship.target) return;
    var x = ship.target.x - cam.x, y = ship.target.y - cam.y;
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, TAU);
    ctx.stroke();
  }
  function drawScanRing(ctx, scan, planetPosFn, cam, t) {
    if (!scan) return;
    var pos = planetPosFn(scan.planet);
    var x = pos.x - cam.x, y = pos.y - cam.y;
    var r = scan.planet.size + 18 + Math.sin(t * 5) * 3;
    ctx.strokeStyle = '#4ad07a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(74, 208, 122, 0.5)';
    ctx.beginPath();
    ctx.arc(x, y, r + 10, -Math.PI / 2, -Math.PI / 2 + TAU * scan.progress);
    ctx.stroke();
  }
  // One entry point: draw the whole scene for a game state.
  WF.render = { drawBackdrop: drawBackdrop, drawSystem: drawSystem,
    drawStation: drawStation, drawRocks: drawRocks, drawShip: drawShip,
    drawParticles: drawParticles, drawWaypoint: drawWaypoint,
    drawScanRing: drawScanRing };
})();

