/*
 * The line link frame, from BSP 958-110-100 2.12-2.22 (Figs 4, 5, 19, 20).
 *
 * The number 290 is a subtraction, and 2.13 and 2.16 together show the working.
 *
 *   2.13  "One and one-half switches on each level are used as line switches.
 *          Each vertical on a line switch is used for a customer line ...
 *          except one which is used for no-test access to the remaining 29."
 *
 *   2.16  "the basic line link frame has a capacity of 300 line switch
 *          verticals (30 on each level) and 100 line links. However, the
 *          actual number of customer lines ... is 290 because ten line switch
 *          verticals (one on each level) are required for no-test operation,
 *          such as obtaining access to busy lines from the local test desk or
 *          verification of busy lines by DSA operators."
 *
 * One and a half 200-point switches is thirty verticals. Thirty a level, ten
 * levels, three hundred places to put a line -- and ten of them are spent so
 * that a person can get onto a line that is already in use. The remaining half
 * switch on each level gives ten junctor verticals, which is where the
 * hundred junctors come from.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — thirty verticals a level, and where they go
   * ------------------------------------------------------------------ */

  var VIEWS = {
    lines: {
      btn: 'LINES', hi: 'line',
      sum: '29 LINES PER LEVEL \u00D7 10 LEVELS = 290',
      text: 'The customer lines. Twenty-nine on each of the ten levels, because the ' +
            'thirtieth vertical is spoken for. A vertical can hold a customer line, an ' +
            'auxiliary line, a tandem trunk, an intercept line, line link pulsing or a ' +
            'toll trunk; the frame does not care which.'
    },
    notest: {
      btn: 'NO-TEST', hi: 'notest',
      sum: '1 PER LEVEL \u00D7 10 LEVELS = 10 VERTICALS GIVEN UP',
      text: 'One vertical on every level is held back for no-test access to the other ' +
            'twenty-nine. Ten lines\u2019 worth of frame, spent on being able to reach a ' +
            'line that is busy. The second figure is about why that is worth it.'
    },
    junctors: {
      btn: 'JUNCTORS', hi: 'junctor',
      sum: '10 PER LEVEL \u00D7 10 LEVELS = 100 JUNCTORS',
      text: 'The half switch that is left over on each level becomes the junctor switch, ' +
            'giving ten verticals to terminate junctors on. Ten levels of those is the ' +
            'hundred junctions this frame has to the rest of the office.'
    },
    capacity: {
      btn: 'ALL', hi: 'all',
      sum: '30 VERTICALS \u00D7 10 LEVELS = 300 PLACES, 290 OF THEM USABLE',
      text: 'One and a half 200-point switches on each level is thirty verticals, and ' +
            'the remaining half switch is ten more. The whole frame is two bays of ten ' +
            'switches, which is where every number on this sheet comes from.'
    }
  };

  function frameAnatomy(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 348;
    var LEVELS = 10, CELLS = 40;       // 30 line verticals, then 10 junctor
    var LINE_CELLS = 30, NOTEST = 0;   // the no-test vertical, one per level
    var CW = 17.4, CH = 20, GAP = 2;
    var X0 = 104, Y0 = 102;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A line link frame as ten levels of thirty line verticals and ten junctor verticals'
    });

    var base = svg('g', null);
    var cells = svg('g', null);
    root.appendChild(base);
    root.appendChild(cells);

    var rowW = CELLS * CW;

    // brackets naming the switches the verticals actually live on
    function bracket(from, to, y, label, sub) {
      var x1 = X0 + from * CW, x2 = X0 + to * CW;
      base.appendChild(svg('path', {
        d: 'M' + x1 + ' ' + (y + 8) + ' V' + y + ' H' + x2 + ' V' + (y + 8),
        fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1
      }));
      base.appendChild(svg('text', {
        x: (x1 + x2) / 2, y: y - 12, 'text-anchor': 'middle',
        class: 'lbl-b', 'font-size': 8.5, text: label
      }));
      if (sub) base.appendChild(svg('text', {
        x: (x1 + x2) / 2, y: y - 2, 'text-anchor': 'middle',
        'font-size': 7.5, text: sub
      }));
    }
    bracket(0, 30, 44, 'LINE SWITCHES \u2014 ONE AND A HALF PER LEVEL',
            'thirty verticals, and one of them is no-test');
    bracket(0, 20, 72, 'SWITCH 1', 'twenty verticals');
    bracket(20, 30, 72, 'SWITCH 2, FIRST HALF', 'ten more');
    bracket(30, 40, 72, 'SWITCH 2, SECOND HALF', 'the junctor switch');

    var summary = svg('text', {
      x: X0, y: VH - 16, class: 'lbl-b', 'font-size': 11, text: ''
    });
    base.appendChild(summary);

    var key = 'capacity';

    function render() {
      var v = VIEWS[key];
      d.clear(cells);
      summary.textContent = v.sum;

      for (var L = 0; L < LEVELS; L++) {
        var y = Y0 + L * (CH + GAP);
        cells.appendChild(svg('text', {
          x: X0 - 12, y: y + 14, 'text-anchor': 'end', 'font-size': 8,
          text: 'LEVEL ' + L
        }));
        for (var c = 0; c < CELLS; c++) {
          var isJunctor = c >= LINE_CELLS;
          var isNoTest = c === NOTEST;
          var on = v.hi === 'all'
            || (v.hi === 'junctor' && isJunctor)
            || (v.hi === 'notest' && isNoTest)
            || (v.hi === 'line' && !isJunctor && !isNoTest);
          var fill = 'var(--paper)';
          if (on && isNoTest) fill = 'var(--signal)';
          else if (on && isJunctor) fill = 'var(--paper-2)';
          else if (on) fill = 'var(--signal-wash)';
          cells.appendChild(svg('rect', {
            x: X0 + c * CW, y: y, width: CW - 1.6, height: CH, rx: 1,
            fill: fill,
            stroke: on ? (isNoTest ? 'var(--signal)' : 'var(--rule)') : 'var(--rule-soft)',
            'stroke-width': on ? 1.1 : 0.6,
            opacity: on ? 1 : 0.3
          }));
        }
      }

      // the seams between switches, which is what makes "one and a half" real
      [20, 30].forEach(function (c) {
        cells.appendChild(svg('path', {
          d: 'M' + (X0 + c * CW - 0.8) + ' ' + (Y0 - 6) + ' V' +
             (Y0 + LEVELS * (CH + GAP) + 4),
          stroke: 'var(--ink-3)', 'stroke-width': 1.4, fill: 'none'
        }));
      });

      if (opts.onView) opts.onView(v, key);
    }

    d.mount(mount, root);
    render();

    return {
      views: VIEWS,
      show: function (k) { key = k; render(); },
      get key() { return key; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — the vertical that does not test for busy
   * ------------------------------------------------------------------ */

  var CALLERS = {
    ordinary: {
      btn: 'ORDINARY', notest: false,
      who: 'ANOTHER CUSTOMER', sub: 'dialling 634-1517',
      result: 'BUSY SIGNAL',
      text: 'Somebody dials the line while it is in use. The marker tests it, finds it ' +
            'busy, and routes the call to a tone trunk. This is the correct answer and ' +
            'it is the only answer any ordinary vertical can give.'
    },
    testdesk: {
      btn: 'TEST DESK', notest: true,
      who: 'LOCAL TEST DESK', sub: 'obtaining access to a busy line',
      result: 'CONNECTED',
      text: 'The local test desk comes in on the no-test vertical and reaches the line ' +
            'anyway. That is what the name means: this is the path that does not ask ' +
            'whether the line is free before taking it.'
    },
    dsa: {
      btn: 'DSA OPERATOR', notest: true,
      who: 'DSA OPERATOR', sub: 'verification of a busy line',
      result: 'CONNECTED',
      text: 'An operator verifying busy. Somebody has asked whether a line is really in ' +
            'use or merely off the hook, and the only way to know is to listen. The ' +
            'practice lists this as one of the two reasons the vertical exists.'
    }
  };

  function noTestView(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 250;
    var FROM = { x: 36, y: 76, w: 196, h: 74 };
    var VERT = { x: 352, y: 70, w: 150, h: 86 };
    var LINE = { x: 724, y: 76, w: 200, h: 74 };
    var TONE = { x: 600, y: 184, w: 160, h: 48 };

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'An ordinary vertical blocked by the busy test, and a no-test vertical that is not'
    });

    var layer = svg('g', null);
    root.appendChild(layer);

    var key = 'ordinary';

    function box(b, label, sub, hot) {
      layer.appendChild(svg('rect', {
        x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
        fill: hot ? 'var(--signal-wash)' : 'var(--paper-2)',
        stroke: hot ? 'var(--signal)' : 'var(--rule)', 'stroke-width': hot ? 2 : 1.2
      }));
      layer.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + 26, 'text-anchor': 'middle',
        class: 'lbl-b', 'font-size': 10, text: label
      }));
      layer.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + 44, 'text-anchor': 'middle',
        'font-size': 8, text: sub
      }));
    }

    function render() {
      var c = CALLERS[key];
      d.clear(layer);

      box(FROM, c.who, c.sub, true);
      box(VERT, c.notest ? 'NO-TEST VERTICAL' : 'ORDINARY VERTICAL',
          c.notest ? 'one per level' : 'twenty-nine per level', true);
      box(LINE, 'CUSTOMER LINE 634-1517', 'in use \u2014 talking to somebody', false);

      var midY = FROM.y + FROM.h / 2;
      layer.appendChild(svg('path', {
        d: 'M' + (FROM.x + FROM.w) + ' ' + midY + ' H' + VERT.x,
        stroke: 'var(--signal)', 'stroke-width': 2.2, fill: 'none'
      }));

      // the busy test, which one of these paths is allowed to ignore
      var gx = VERT.x + VERT.w + 54;
      if (!c.notest) {
        layer.appendChild(svg('path', {
          d: 'M' + (VERT.x + VERT.w) + ' ' + midY + ' H' + (gx - 30),
          stroke: 'var(--signal)', 'stroke-width': 2.2, fill: 'none'
        }));
        layer.appendChild(svg('rect', {
          x: gx - 30, y: midY - 20, width: 60, height: 40, rx: 2,
          fill: 'var(--paper)', stroke: 'var(--signal)', 'stroke-width': 2
        }));
        layer.appendChild(svg('text', {
          x: gx, y: midY - 4, 'text-anchor': 'middle', class: 'lbl-b', 'font-size': 8,
          text: 'BUSY'
        }));
        layer.appendChild(svg('text', {
          x: gx, y: midY + 7, 'text-anchor': 'middle', class: 'lbl-b', 'font-size': 8,
          text: 'TEST'
        }));
        // stopped here, and sent downwards instead
        var stop = svg('text', {
          x: gx + 46, y: midY + 7, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 20, text: '\u2715'
        });
        stop.style.fill = 'var(--signal)';
        layer.appendChild(stop);
        layer.appendChild(svg('path', {
          d: 'M' + gx + ' ' + (midY + 20) + ' V' + (TONE.y + TONE.h / 2) +
             ' H' + TONE.x,
          stroke: 'var(--signal)', 'stroke-width': 2.2, fill: 'none'
        }));
        box(TONE, 'TONE TRUNK', 'busy signal', true);
      } else {
        // straight through, no gate at all
        layer.appendChild(svg('path', {
          d: 'M' + (VERT.x + VERT.w) + ' ' + midY + ' H' + LINE.x,
          stroke: 'var(--signal)', 'stroke-width': 2.4, fill: 'none'
        }));
        layer.appendChild(svg('text', {
          x: (VERT.x + VERT.w + LINE.x) / 2, y: midY - 10, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 8, text: 'NO BUSY TEST'
        }));
        layer.appendChild(svg('text', {
          x: (VERT.x + VERT.w + LINE.x) / 2, y: midY + 18, 'text-anchor': 'middle',
          'font-size': 7.5, text: 'free or not, it is reached'
        }));
      }

      var res = svg('text', {
        x: VW / 2, y: VH - 10, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 11, text: c.result
      });
      res.style.fill = 'var(--signal)';
      layer.appendChild(res);

      if (opts.onPick) opts.onPick(c, key);
    }

    d.mount(mount, root);
    render();

    return {
      callers: CALLERS,
      show: function (k) { key = k; render(); },
      get key() { return key; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.frameAnatomy = frameAnatomy;
  XB.ui.noTestView = noTestView;
})(window.XB = window.XB || {});
