// The survey ship SS Wayfarer: thrust, drift and autopilot.
(function () {
  'use strict';
  var WF = window.WF || (window.WF = {});
  var MAX_SPEED = 260;
  var THRUST = 240;
  var TURN = 3.4;
  var FUEL_DRAIN = 1.8;
  var BRAKE = 0.94;
  function createShip(x, y) {
    return { x: x, y: y, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: 100, thrusting: false, target: null };
  }
  function angleDiff(a, b) {
    var d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function dist(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }
  // One physics step: manual thrust, braking, autopilot and drift.
  function updateShip(ship, input, dt) {
    var turning = 0;
    if (input.left) turning -= 1;
    if (input.right) turning += 1;
    ship.angle += turning * TURN * dt;
    ship.thrusting = false;
    if (ship.target) {
      var d = dist(ship.x, ship.y, ship.target.x, ship.target.y);
      if (d < 40) {
        ship.target = null;
        ship.vx *= 0.2;
        ship.vy *= 0.2;
      }
      else {
        var want = Math.atan2(ship.target.y - ship.y, ship.target.x - ship.x);
        var diff = angleDiff(want, ship.angle);
        ship.angle += Math.max(-TURN * dt, Math.min(TURN * dt, diff));
        // Ease off as the target nears, so the ship settles beside it.
        if (d < 200) { ship.vx *= (1 - 1.2 * dt); ship.vy *= (1 - 1.2 * dt); }
        if (Math.abs(diff) < 0.35 && ship.fuel > 0) {
          ship.vx += Math.cos(ship.angle) * THRUST * dt;
          ship.vy += Math.sin(ship.angle) * THRUST * dt;
          ship.thrusting = true;
          ship.fuel = Math.max(0, ship.fuel - FUEL_DRAIN * dt);
        }
      }
    }
    if (!ship.target) {
      if (input.thrust && ship.fuel > 0) {
        ship.vx += Math.cos(ship.angle) * THRUST * dt;
        ship.vy += Math.sin(ship.angle) * THRUST * dt;
        ship.thrusting = true;
        ship.fuel = Math.max(0, ship.fuel - FUEL_DRAIN * dt);
      }
      if (input.brake) { ship.vx *= BRAKE; ship.vy *= BRAKE; }
    }
    var sp = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    if (sp > MAX_SPEED) {
      ship.vx = ship.vx / sp * MAX_SPEED;
      ship.vy = ship.vy / sp * MAX_SPEED;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Keep the Wayfarer inside the survey area.
    ship.x = Math.max(40, Math.min(2560, ship.x));
    ship.y = Math.max(40, Math.min(1760, ship.y));
  }
  WF.createShip = createShip;
  WF.updateShip = updateShip;
  WF.dist = dist;
})();

