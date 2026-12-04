// Screens, HUD, discovery log and objectives.
(function () {
  'use strict';
  var WF = window.WF || (window.WF = {});
  var LOG_MAX = 5;
  var FONT = '13px "Segoe UI", system-ui, sans-serif';
  function rr(n) { return Math.round(n) + 0.5; }
  var TITLE_FONT = 'bold 15px "Segoe UI", system-ui, sans-serif';
  // The scan button the player clicks (or E) when in range of a world.
  var SCAN_BUTTON = { x: 1080, y: 640, w: 168, h: 44 };
  function panel(ctx, x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(6, 12, 30, ' + alpha + ')';
    ctx.strokeStyle = 'rgba(140, 180, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.rect(rr(x), rr(y), w, h);
    ctx.fill();
    ctx.stroke();
  }
  function text(ctx, str, x, y, color, font, align) {
    ctx.fillStyle = color || '#dfe8ff';
    ctx.font = font || '13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(str, x, y);
  }
  function bar(ctx, x, y, w, h, frac, color) {
    ctx.fillStyle = 'rgba(10, 18, 40, 0.85)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * frac), h - 2);
    ctx.strokeStyle = 'rgba(140, 180, 255, 0.4)';
    ctx.strokeRect(rr(x), rr(y), w, h);
  }
  // The top bar: fuel, time, score and the resource figures.
  function drawTopBar(ctx, state) {
    panel(ctx, 12, 10, 640, 56, 0.72);
    text(ctx, 'SS WAYFARER', 24, 18, '#9fd0ff', TITLE_FONT);
    text(ctx, 'FUEL', 150, 20, '#9fb8e8');
    bar(ctx, 150, 36, 130, 12, state.ship.fuel / 100,
      state.ship.fuel < 25 ? '#ff5a4a' : '#4ad07a');
    text(ctx, Math.round(state.ship.fuel) + '%', 286, 34, '#dfe8ff');
    text(ctx, 'SOL ' + state.sol + ' / ' + 12, 330, 20, '#ffd23f', TITLE_FONT);
    text(ctx, 'SCORE ' + state.score, 420, 20, '#dfe8ff', TITLE_FONT);
    text(ctx, 'CHARTED ' + Object.keys(state.scanned).length + ' / 6',
      520, 20, '#9fd0ff', TITLE_FONT);
    var res = ['Magma Crystal', 'Abyssal Sample', 'Biosignature',
      'Helium-3', 'Glacial Core', 'Relic Data'];
    var x = 24;
    res.forEach(function (name) {
      text(ctx, name + ' ' + state.resources[name], x, 48, '#cfe0ff');
      x += ctx.measureText(name + ' ' + state.resources[name]).width + 18;
    });
  }
  // The discovery log: what was found, and when.
  function drawLog(ctx, state) {
    panel(ctx, 1000, 86, 268, 210, 0.72);
    text(ctx, 'DISCOVERY LOG', 1012, 96, '#9fd0ff', TITLE_FONT);
    if (state.log.length === 0) {
      text(ctx, 'No discoveries yet.', 1012, 122, '#8fa8d0');
      text(ctx, 'Fly to a world and scan it.', 1012, 142, '#8fa8d0');
    }
    var yCursor = 122;
    state.log.forEach(function (line) {
      yCursor += wrapText(ctx, line, 1012, yCursor, 244) * 15 + 6;
    });
  }
  // Word-wrap a log line into at most two lines; returns lines used.
  function wrapText(ctx, str, x, y, maxW) {
    var words = str.split(' ');
    var lines = [''];
    words.forEach(function (w) {
      var last = lines[lines.length - 1];
      if (ctx.measureText(last + ' ' + w).width > maxW && last !== '') {
        lines.push(w);
      } else {
        lines[lines.length - 1] = last === '' ? w : last + ' ' + w;
      }
    });
    var shown = lines.slice(0, 2);
    if (lines.length > 2) shown[1] += ' …';
    shown.forEach(function (ln, idx) {
      text(ctx, ln, x, y + idx * 15, '#dfe8ff', '12px "Segoe UI", system-ui, sans-serif');
    });
    return shown.length;
  }
  // Objectives and controls, bottom-left of the screen.
  function drawObjectives(ctx, state, planets) {
    panel(ctx, 12, 640, 420, 68, 0.72);
    text(ctx, 'OBJECTIVE — chart all 6 worlds before Sol 12 ends', 24, 650,
      '#ffd23f', TITLE_FONT);
    var names = planets.map(function (p) { return p.name; });
    var done = Object.keys(state.scanned).length;
    text(ctx, 'WORLDS  ' + done + ' / 6 charted — ' +
      names.filter(function (n) { return !state.scanned[n]; }).join(', '),
      24, 672, '#cfe0ff');
    text(ctx, 'WASD / arrows thrust · S brake · 1-6 fly to a world · H home · ' +
      'E or SCAN to survey · R rescue tug · M sound', 24, 692, '#8fa8d0');
  }
  function drawScanButton(ctx, state, canScan) {
    var b = SCAN_BUTTON;
    ctx.fillStyle = canScan ? 'rgba(74, 208, 122, 0.9)' : 'rgba(60, 70, 95, 0.7)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#0a1428';
    ctx.lineWidth = 1;
    ctx.strokeRect(rr(b.x), rr(b.y), b.w, b.h);
    text(ctx, canScan ? 'SCAN  [E]' : 'SCAN  [E]', b.x + 52, b.y + 15,
      '#0a1428', TITLE_FONT);
  }
  // The title screen: the fiction, the goal, the controls.
  function drawTitle(ctx) {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    text(ctx, 'STARLIGHT CARTOGRAPHER', 640, 150, '#ffe9a8',
      'bold 54px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'Chart the Veyra Reach', 640, 215, '#9fd0ff',
      '22px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'You are Pilot-Cartographer Ilya Venn, aboard the survey ship',
      640, 270, '#dfe8ff', '17px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'SS Wayfarer. Six uncharted worlds wait in the Reach —',
      640, 296, '#dfe8ff', '17px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'and the survey window closes after Sol 12.',
      640, 322, '#dfe8ff', '17px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'Fly with WASD or arrows — or click a world and the autopilot',
      640, 380, '#cfe0ff', '15px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'flies you there. Scan with E. Mind your fuel: Haven Station refuels.',
      640, 406, '#cfe0ff', '15px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'CLICK OR PRESS ENTER TO LAUNCH', 640, 480, '#ffd23f',
      'bold 20px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'An original game — art, sound and story made for this survey.',
      640, 640, '#8fa8d0', '13px "Segoe UI", system-ui, sans-serif', 'center');
  }
  // The end screen: survey complete, or the window closed.
  function drawEnd(ctx, state) {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.78)';
    ctx.fillRect(0, 0, 1280, 720);
    var title = state.phase === 'complete' ? 'SURVEY COMPLETE' : 'SURVEY WINDOW CLOSED';
    text(ctx, title, 640, 170, state.phase === 'complete' ? '#7be495' : '#ffb0a0',
      'bold 44px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, state.endReason, 640, 235, '#dfe8ff',
      '18px "Segoe UI", system-ui, sans-serif', 'center');
    text(ctx, 'FINAL SCORE  ' + state.score, 640, 285, '#ffd23f',
      'bold 24px "Segoe UI", system-ui, sans-serif', 'center');
    var gathered = 0;
    Object.keys(state.resources).forEach(function (k) { gathered += state.resources[k]; });
    text(ctx, 'RESOURCES GATHERED  ' + gathered + ' units', 640, 325,
      '#cfe0ff', '18px "Segoe UI", system-ui, sans-serif', 'center');
    var yCursor = 375;
    state.log.forEach(function (line) {
      yCursor += wrapText(ctx, line, 440, yCursor, 400) * 15 + 4;
    });
    text(ctx, 'PRESS R TO SURVEY AGAIN', 640, 620, '#ffd23f',
      'bold 18px "Segoe UI", system-ui, sans-serif', 'center');
  }
  WF.ui = { drawTopBar: drawTopBar, drawLog: drawLog,
    drawObjectives: drawObjectives, drawScanButton: drawScanButton,
    drawTitle: drawTitle, drawEnd: drawEnd, SCAN_BUTTON: SCAN_BUTTON,
    panel: panel, text: text, bar: bar };
})();

