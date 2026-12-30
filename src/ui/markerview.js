/*
 * The marker and its connectors, after BSP 958-110-100 Fig. 3.
 *
 * The block diagram draws the marker as a single bar running the whole width
 * of the office, with a row of connectors standing between it and everything
 * it touches. That shape is the point of the drawing, so it is the shape here:
 * frames and circuits along the top, their connectors beneath them, and the
 * marker underneath all of it.
 *
 * A marker is not wired permanently to any frame. There are too many frames
 * and too few markers for that, so it reaches one frame at a time through a
 * connector, does its work, and lets go:
 *
 *   "The marker then releases the associated connectors and itself."
 *
 * Click a column to see what passes over that connector, or run the sequence
 * to watch a marker work one intraoffice call from seizure to release.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* Columns are in the order Fig. 3 draws them, left to right. */
  var COLUMNS = [
    {
      key: 'orig', unit: ['ORIGINATING', 'REGISTER'], conn: ['ORIG REG', 'MKR CONN'],
      ref: 'BSP 3.13',
      text: 'Where the call comes from. The customer has dialled, the register is ' +
            'holding the digits, and it seizes a completing marker through this ' +
            'connector. The marker did not go looking for the call; the call came ' +
            'and got it.'
    },
    {
      key: 'llmk', unit: ['LINE LINK', 'FRAME'], conn: ['LINE LINK', 'MKR CONN'],
      ref: 'BSP 3.13 (a)',
      text: 'Who is calling. Over this connector the marker learns the calling ' +
            'line\u2019s equipment location and its class of service, which is what ' +
            'decides whether the call is allowed, whether it is a coin line, and how ' +
            'it should be billed.'
    },
    {
      key: 'ngrp', unit: ['NUMBER GROUP', 'FRAME'], conn: ['NUMBER', 'GROUP CONN'],
      ref: 'BSP 3.13 (e)',
      text: 'The translation. A dialled number says nothing about where the line is ' +
            'wired, so the marker connects to the number group frame for the called ' +
            'number\u2019s exact line link location and its ringing code. One frame ' +
            'per thousand numbers.'
    },
    {
      key: 'tlf', unit: ['TRUNK LINK', 'FRAME'], conn: ['TRUNK LINK', 'CONN'],
      ref: 'BSP 2.34, 4.29',
      text: 'The hunt. The marker picks a trunk link frame with an idle trunk of the ' +
            'kind it needs, then tests channels ten at a time until one is idle at ' +
            'both ends. If nothing is free it recycles once onto another outlet, ' +
            'preferring a different frame.'
    },
    {
      key: 'llf', unit: ['LINE LINK', 'FRAME'], conn: ['LINE LINK', 'CONN'],
      ref: 'BSP 4.26',
      text: 'The closing. The marker operates the crosspoints that make the path ' +
            'real. The terminating end is built first, so that a called line which ' +
            'turns out to be busy can be sent straight to a tone trunk without ' +
            'having wasted the originating end.'
    },
    {
      key: 'ogs', unit: ['OUTGOING', 'SENDER'], conn: ['OG SENDER', 'CONN'],
      ref: 'BSP 3.13 (c)',
      text: 'For calls leaving the building. When the dialled digits say the call is ' +
            'for another office, the marker selects an outgoing sender of the type ' +
            'that office wants and passes it the digits and the trunk, for the ' +
            'sender to pulse onward.'
    },
    {
      key: 'incr', unit: ['INCOMING', 'REGISTER'], conn: ['INC REG', 'MKR CONN'],
      ref: 'BSP 3.13 (b)',
      text: 'For calls arriving from elsewhere. An incoming register takes the digits ' +
            'off the incoming trunk and seizes a marker through this connector. The ' +
            'marker then connects a trunk to a customer rather than a customer to a ' +
            'trunk.'
    },
    {
      key: 'trbl', unit: ['TROUBLE', 'RECORDER'], conn: null,
      ref: 'BSP 3.13 (g)',
      text: 'When something goes wrong. On an abnormally delayed operation or a ' +
            'trouble condition the marker starts the trouble recorder, which punches ' +
            'a card recording the state of the call so that maintenance can find the ' +
            'fault afterwards. One recorder per frame.'
    }
  ];

  /* One intraoffice call, in the order the marker actually does it. */
  var SEQUENCE = [
    { label: 'Idle', cols: [],
      text: 'No call in hand. The marker is idle and so are its connectors. A ' +
            'handful of markers sit under an office of thousands of lines, doing ' +
            'nothing at all most of the time.' },
    { label: 'Seized', cols: ['orig'],
      text: 'A customer has finished dialling. The originating register holding the ' +
            'digits seizes a completing marker through the originating register ' +
            'marker connector.' },
    { label: 'Who is calling', cols: ['llmk'],
      text: 'The marker connects to the calling line\u2019s line link frame and reads ' +
            'the line\u2019s equipment location and class of service.' },
    { label: 'Translate', cols: ['ngrp'],
      text: 'The dialled number is not an address. The marker connects to the number ' +
            'group frame, which returns where that line is actually wired and what ' +
            'ringing code it takes.' },
    { label: 'Choose and test', cols: ['tlf'],
      text: 'Now the marker knows both ends. It seizes a trunk link frame with an ' +
            'idle intraoffice trunk and tests channels ten at a time, looking for one ' +
            'idle along its whole length.' },
    { label: 'Close the path', cols: ['tlf', 'llf'],
      text: 'Crosspoints operate. The terminating half of the connection is built ' +
            'first, then the originating half, and the trunk takes over the call.' },
    { label: 'Release', cols: [],
      text: 'And that is the whole of the marker\u2019s involvement. It releases its ' +
            'connectors and itself, and is free for the next call before this one has ' +
            'even started ringing.' }
  ];

  function markerBoard(mount, opts) {
    opts = opts || {};
    var N = COLUMNS.length;
    var W = 1000, H = 470;
    var MX = 30, usable = W - MX * 2, CW = usable / N;
    var UNIT = { y: 116, h: 78, w: 104 };
    var CONN = { y: 300, h: 40, w: 104 };
    var BAR = { y: 404, h: 44 };

    function cx(i) { return MX + CW * i + CW / 2; }

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'The marker, the connectors above it, and the frames each connector reaches'
    });

    root.appendChild(svg('text', {
      x: MX, y: 36, class: 'lbl', text: 'THE FRAMES AND CIRCUITS A MARKER TOUCHES'
    }));
    root.appendChild(svg('text', {
      x: MX, y: 286, class: 'lbl', text: 'CONNECTORS \u2014 ONE FRAME AT A TIME, THEN RELEASED'
    }));

    var cols = COLUMNS.map(function (spec, i) {
      var g = svg('g', null);
      var x = cx(i);

      // the leader from unit down to connector, and connector down to the bar
      var lead = svg('path', {
        d: 'M' + x + ' ' + (UNIT.y + UNIT.h) + ' V' + (spec.conn ? CONN.y : BAR.y),
        stroke: 'var(--rule)', 'stroke-width': 1, fill: 'none'
      });
      g.appendChild(lead);
      var lead2 = null;
      if (spec.conn) {
        lead2 = svg('path', {
          d: 'M' + x + ' ' + (CONN.y + CONN.h) + ' V' + BAR.y,
          stroke: 'var(--rule)', 'stroke-width': 1, fill: 'none'
        });
        g.appendChild(lead2);
      }

      function box(y, h, w, lines, bold) {
        var bg = svg('g', null);
        bg.appendChild(svg('rect', {
          x: x - w / 2, y: y, width: w, height: h, rx: 2,
          fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1
        }));
        var start = y + h / 2 - (lines.length - 1) * 6;
        lines.forEach(function (ln, k) {
          bg.appendChild(svg('text', {
            x: x, y: start + k * 12 + 4, 'text-anchor': 'middle',
            class: bold ? 'lbl-b' : null, 'font-size': 9, text: ln
          }));
        });
        g.appendChild(bg);
        return bg;
      }

      var unitBox = box(UNIT.y, UNIT.h, UNIT.w, spec.unit, true);
      var connBox = spec.conn ? box(CONN.y, CONN.h, CONN.w, spec.conn, false) : null;

      g.style.cursor = 'pointer';
      root.appendChild(g);
      return {
        spec: spec, node: g, unitBox: unitBox, connBox: connBox,
        leads: lead2 ? [lead, lead2] : [lead]
      };
    });

    // the marker bar itself, drawn last so it sits on top of the leaders
    var bar = svg('g', null);
    bar.appendChild(svg('rect', {
      x: MX, y: BAR.y, width: usable, height: BAR.h, rx: 2,
      fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.6
    }));
    bar.appendChild(svg('text', {
      x: W / 2, y: BAR.y + 20, 'text-anchor': 'middle', class: 'lbl-b',
      'font-size': 12, text: 'MARKER'
    }));
    var barNote = svg('text', {
      x: W / 2, y: BAR.y + 34, 'text-anchor': 'middle', 'font-size': 8,
      text: 'COMMON EQUIPMENT \u00B7 SEIZED, USED, RELEASED'
    });
    bar.appendChild(barNote);
    root.appendChild(bar);

    // ---- highlighting -----------------------------------------------------
    function paint(activeKeys, dimRest) {
      cols.forEach(function (c) {
        var on = activeKeys.indexOf(c.spec.key) >= 0;
        var rects = c.node.querySelectorAll('rect');
        rects.forEach(function (r) {
          r.style.stroke = on ? 'var(--signal)' : 'var(--rule)';
          r.style.strokeWidth = on ? 2 : 1;
          r.style.fill = on ? 'var(--signal-wash)' : 'var(--paper-2)';
        });
        c.leads.forEach(function (l) {
          l.style.stroke = on ? 'var(--signal)' : 'var(--rule)';
          l.style.strokeWidth = on ? 2 : 1;
        });
        c.node.style.opacity = (dimRest && !on) ? 0.45 : 1;
      });
      var live = activeKeys.length > 0;
      bar.querySelector('rect').style.stroke = live ? 'var(--signal)' : 'var(--rule)';
      bar.querySelector('rect').style.fill = live ? 'var(--signal-wash)' : 'var(--paper-2)';
      barNote.textContent = live
        ? 'MARKER SEIZED'
        : 'COMMON EQUIPMENT \u00B7 SEIZED, USED, RELEASED';
    }

    cols.forEach(function (c) {
      c.node.addEventListener('click', function () {
        if (opts.onPick) opts.onPick(c.spec);
        paint([c.spec.key], true);
      });
    });

    d.mount(mount, root);
    paint([], false);

    return {
      columns: COLUMNS,
      sequence: SEQUENCE,
      show: function (keys, dim) { paint(keys, dim !== false); },
      clear: function () { paint([], false); }
    };
  }

  /* ------------------------------------------------------------------ *
   * What the marker does when there is no path (BSP 4.29, 4.39).
   *
   * The marker gets its chosen outlet and exactly one recycle. The practice
   * is specific about both halves of it:
   *
   *   "If there is no idle channel available, the marker recycles by
   *    releasing the intraoffice trunk it was holding and selecting
   *    another one."
   *   "If there is no idle channel on this recycle, the marker reroutes the
   *    call to a tone trunk."
   * ------------------------------------------------------------------ */

  var ROUTES = {
    first: {
      btn: 'FIRST TRY',
      label: 'Path found first time',
      text: 'The usual case. The marker seizes a frame with an idle trunk of the ' +
            'kind the call needs, tests channels ten at a time, finds one idle from ' +
            'end to end, closes it, and lets go.'
    },
    recycle: {
      btn: 'RECYCLE',
      label: 'Path found on the recycle',
      text: 'The trunk was idle but no channel to it was. Rather than fail, the ' +
            'marker releases that trunk, takes another one, and tries again. It gets ' +
            'exactly one of these.'
    },
    fail: {
      btn: 'NO PATH',
      label: 'No path either time',
      text: 'Both attempts came up empty, so the marker gives up on the call and ' +
            'routes it to a tone trunk. The caller hears overflow tone, which is the ' +
            'office admitting it is full rather than anything being broken.'
    }
  };

  function markerRecycle(mount) {
    var W = 880, H = 228;
    var BOXY = 142, BOXH = 66;
    var A = { x: 24, w: 232 }, B = { x: 320, w: 232 }, T = { x: 616, w: 240 };
    var OKY = 42, OKH = 54;

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'What the marker does when no channel is idle: one recycle, then a tone trunk'
    });

    function box(spec, lines, strong) {
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: spec.x, y: spec.y === undefined ? BOXY : spec.y,
        width: spec.w, height: spec.h === undefined ? BOXH : spec.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)',
        'stroke-width': strong ? 1.4 : 1
      }));
      var y0 = (spec.y === undefined ? BOXY : spec.y) +
               ((spec.h === undefined ? BOXH : spec.h) / 2) - (lines.length - 1) * 7;
      lines.forEach(function (ln, k) {
        g.appendChild(svg('text', {
          x: spec.x + spec.w / 2, y: y0 + k * 13 + 4, 'text-anchor': 'middle',
          class: k === 0 ? 'lbl-b' : null, 'font-size': k === 0 ? 10 : 9, text: ln
        }));
      });
      root.appendChild(g);
      return g;
    }

    function arrow(x1, y1, x2, y2) {
      var g = svg('g', null);
      g.appendChild(svg('path', {
        d: 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2,
        stroke: 'var(--rule)', 'stroke-width': 1.4, fill: 'none'
      }));
      var ang = Math.atan2(y2 - y1, x2 - x1);
      g.appendChild(svg('path', {
        d: 'M' + x2 + ' ' + y2 +
           ' L' + (x2 - 8 * Math.cos(ang - 0.4)) + ' ' + (y2 - 8 * Math.sin(ang - 0.4)) +
           ' L' + (x2 - 8 * Math.cos(ang + 0.4)) + ' ' + (y2 - 8 * Math.sin(ang + 0.4)) + ' Z',
        fill: 'var(--rule)', stroke: 'none'
      }));
      root.appendChild(g);
      return g;
    }

    var okBox = box({ x: 150, w: 420, y: OKY, h: OKH },
      ['CLOSE THE PATH', 'then release the connectors and itself'], true);

    var aUp = arrow(A.x + A.w / 2, BOXY - 4, A.x + A.w / 2, OKY + OKH + 8);
    var bUp = arrow(B.x + B.w / 2, BOXY - 4, B.x + B.w / 2, OKY + OKH + 8);

    var aBox = box(A, ['FIRST CHOICE', 'seize a trunk, then test', 'channels ten at a time']);
    var bBox = box(B, ['ONE RECYCLE', 'release that trunk, take', 'another, prefer another frame']);
    var tBox = box(T, ['TONE TRUNK', 'overflow tone back to the caller']);

    var aToB = arrow(A.x + A.w + 4, BOXY + BOXH / 2, B.x - 8, BOXY + BOXH / 2);
    var bToT = arrow(B.x + B.w + 4, BOXY + BOXH / 2, T.x - 8, BOXY + BOXH / 2);

    root.appendChild(svg('text', {
      x: (A.x + A.w + B.x) / 2, y: BOXY - 10, 'text-anchor': 'middle',
      'font-size': 8, text: 'NO IDLE CHANNEL'
    }));
    root.appendChild(svg('text', {
      x: (B.x + B.w + T.x) / 2, y: BOXY - 10, 'text-anchor': 'middle',
      'font-size': 8, text: 'NONE ON THE RECYCLE'
    }));

    var parts = { okBox: okBox, aUp: aUp, bUp: bUp, aBox: aBox, bBox: bBox,
                  tBox: tBox, aToB: aToB, bToT: bToT };

    var ROUTE_PARTS = {
      first:   ['aBox', 'aUp', 'okBox'],
      recycle: ['aBox', 'aToB', 'bBox', 'bUp', 'okBox'],
      fail:    ['aBox', 'aToB', 'bBox', 'bToT', 'tBox']
    };

    function show(route) {
      var live = ROUTE_PARTS[route] || [];
      Object.keys(parts).forEach(function (k) {
        var on = live.indexOf(k) >= 0;
        var node = parts[k];
        node.style.opacity = on ? 1 : 0.42;
        node.querySelectorAll('rect, path').forEach(function (n) {
          var isFill = n.tagName === 'path' && n.getAttribute('fill') &&
                       n.getAttribute('fill') !== 'none';
          if (isFill) { n.style.fill = on ? 'var(--signal)' : 'var(--rule)'; return; }
          n.style.stroke = on ? 'var(--signal)' : 'var(--rule)';
          if (n.tagName === 'rect') n.style.fill = on ? 'var(--signal-wash)' : 'var(--paper-2)';
        });
      });
    }

    d.mount(mount, root);
    show('first');
    return { show: show, routes: ROUTES };
  }

  XB.ui = XB.ui || {};
  XB.ui.markerBoard = markerBoard;
  XB.ui.markerRecycle = markerRecycle;
})(window.XB = window.XB || {});
