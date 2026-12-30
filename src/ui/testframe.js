/*
 * The master test frame, from BSP 958-110-100 6.01-6.11, 6.22-6.25 and
 * 6.32-6.33.
 *
 * 6.01 gives the whole maintenance philosophy in three clauses: testing
 * equipment, "arrangements for providing notice of, and information about,
 * failures occurring on service and test calls", and "means for removing
 * equipment from service". Test it, hear about it, take it out.
 *
 * Two things here are worth drawing.
 *
 * Marginal testing (6.07a, 6.22). The pulse generator produces pulses "at any
 * desired speed and ratio of closed to open periods over a reasonably large
 * range". The question it answers is not whether a register works. It is how
 * far from nominal the signal can drift before that register stops reading it.
 * The practice does not publish where the limits are, so neither does this
 * page: the figure shows what can be varied, which is the real content.
 *
 * The round trip (6.32). The line verification frame checks the number group
 * cross-connections, the class-of-service cross-connections on the line link
 * frame, and the LAMA/ANI translator cross-connections, and can do all three
 * "combined into one test". Sheet 8's translation and Sheet 10's translation
 * point opposite ways, and this is the frame that checks they agree. All of it
 * is wire somebody placed by hand, so all of it can be wrong.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — the pulse generator, and what a marginal test varies
   * ------------------------------------------------------------------ */

  var SPEEDS = [
    { btn: 'SLOW', pps: 7, note: 'slower than a worn dial' },
    { btn: 'NOMINAL', pps: 10, note: 'about what a dial sends' },
    { btn: 'FAST', pps: 14, note: 'faster than any dial could' }
  ];
  var RATIOS = [
    { btn: 'EVEN', open: 0.5, note: 'equal open and closed periods' },
    { btn: 'SKEWED', open: 0.66, note: 'open period twice the closed' },
    { btn: 'EXTREME', open: 0.82, note: 'barely closing at all' }
  ];

  function pulseGenerator(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 288;
    var TRACE = { x: 40, w: 880, hi: 96, lo: 150 };
    var GHOST = { hi: 196, lo: 238 };
    var DIGIT = 7;  // seven pulses, so there is something to count

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A pulse train at adjustable speed and ratio'
    });

    var base = svg('g', null);
    var live = svg('g', null);
    root.appendChild(base);
    root.appendChild(live);

    base.appendChild(svg('text', {
      x: TRACE.x, y: 34, class: 'lbl-b', 'font-size': 10,
      text: 'ELECTRONIC PULSE GENERATOR \u00B7 DIGIT ' + DIGIT
    }));
    var spec = svg('text', { x: TRACE.x, y: 50, 'font-size': 8, text: '' });
    base.appendChild(spec);
    base.appendChild(svg('text', {
      x: TRACE.x, y: GHOST.hi - 14, 'font-size': 8,
      text: 'A SUBSCRIBER DIAL, FOR COMPARISON \u2014 ONE SPEED, ONE RATIO, WHATEVER THE SPRING GIVES'
    }));

    var state = { speed: 1, ratio: 0 };
    var phase = 0;

    // One pulse is a closed period then an open one; the ratio moves the edge.
    function train(x0, w, n, openFrac, hi, lo, dashOffset) {
      var per = w / (n + 1);
      var dsc = ['M' + x0 + ' ' + lo];
      for (var i = 0; i < n; i++) {
        var s = x0 + i * per;
        var edge = s + per * (1 - openFrac);
        dsc.push('L' + s + ' ' + lo, 'L' + s + ' ' + hi, 'L' + edge + ' ' + hi,
                 'L' + edge + ' ' + lo);
      }
      dsc.push('L' + (x0 + w) + ' ' + lo);
      return dsc.join(' ');
    }

    function render() {
      d.clear(live);
      var sp = SPEEDS[state.speed], ra = RATIOS[state.ratio];
      spec.textContent = 'SPEED ' + sp.pps + ' PULSES PER SECOND \u00B7 ' +
        ra.btn + ' RATIO \u2014 ' + ra.note;

      // the generator's train, width scaled so faster really looks faster
      var w = TRACE.w * (10 / sp.pps);
      if (w > TRACE.w) w = TRACE.w;
      live.appendChild(svg('path', {
        d: train(TRACE.x, w, DIGIT, ra.open, TRACE.hi, TRACE.lo),
        fill: 'none', stroke: 'var(--signal)', 'stroke-width': 2.2
      }));

      // a dial, fixed, underneath, so the difference is visible not asserted
      live.appendChild(svg('path', {
        d: train(TRACE.x, TRACE.w, DIGIT, 0.5, GHOST.hi, GHOST.lo),
        fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1.4
      }));

      // a moving marker, so the trace reads as something being sent
      var sweep = TRACE.x + (phase % 1) * w;
      live.appendChild(svg('path', {
        d: 'M' + sweep + ' ' + (TRACE.hi - 12) + ' V' + (TRACE.lo + 12),
        stroke: 'var(--signal)', 'stroke-width': 1, fill: 'none',
        'stroke-dasharray': '2 3'
      }));

      live.appendChild(svg('text', {
        x: TRACE.x, y: GHOST.lo + 24, 'font-size': 7.5,
        text: 'A MARGINAL TEST WALKS BOTH OF THESE UNTIL THE REGISTER STOPS READING ' +
              'THE DIGIT. WHERE IT STOPS IS THE MARGIN;'
      }));
      live.appendChild(svg('text', {
        x: TRACE.x, y: GHOST.lo + 36, 'font-size': 7.5,
        text: 'THIS PRACTICE DOES NOT PUBLISH THE LIMITS, SO NEITHER DOES THIS DRAWING.'
      }));

      if (opts.onChange) opts.onChange(sp, ra, state);
    }

    d.mount(mount, root);
    var tick = d.ticker(root, function (dt) {
      phase += dt / 1800;
      render();
    });
    tick.start();
    render();

    return {
      speeds: SPEEDS, ratios: RATIOS,
      setSpeed: function (i) { state.speed = i; render(); },
      setRatio: function (i) { state.ratio = i; render(); },
      get state() { return state; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — the line verification frame's round trip
   * ------------------------------------------------------------------ */

  var CASES = {
    ok: {
      btn: 'VERIFIED', bad: null,
      text: 'Dial a number in, get the same number back out. The number group sent the ' +
            'marker to an equipment location, the line link frame agreed about the class ' +
            'of service, and the translator turned that location back into the number we ' +
            'started with. Three fields of hand-placed wire, all saying the same thing.'
    },
    ng: {
      btn: 'NUM GROUP', bad: 'ng',
      text: 'A cross-connection in the number group frame goes to the wrong line. ' +
            'Everything downstream is consistent with itself and the round trip still ' +
            'fails, because the number that comes back is the number of whichever line ' +
            'the wire actually reaches.'
    },
    tr: {
      btn: 'TRANSLATOR', bad: 'tr',
      text: 'The number group is right and the translator is wrong. The call would ' +
            'complete perfectly and the bill would carry somebody else\u2019s number. ' +
            'This is the failure that is invisible from the customer\u2019s side, which ' +
            'is exactly why there is a frame whose job is to look for it.'
    }
  };

  var LEGS = [
    { key: 'dn', label: 'DIRECTORY NUMBER', value: '634-1517', sub: 'dialled into the test' },
    { key: 'ng', label: 'NUMBER GROUP FRAME', value: 'LLF 1  VG 04  VF 3  HG 7',
      sub: 'number to location' },
    { key: 'cos', label: 'LINE LINK FRAME', value: 'CLASS OF SERVICE',
      sub: 'cross-connections at the line' },
    { key: 'tr', label: 'LAMA / ANI TRANSLATOR', value: '634-1517',
      sub: 'location back to number' }
  ];

  function verifyView(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 250;
    var BW = 196, BH = 72, GAP = 28;
    var X0 = 30, Y = 64;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A directory number translated out and back to check the wiring'
    });

    var layer = svg('g', null);
    root.appendChild(layer);

    var caseKey = 'ok';

    function render() {
      d.clear(layer);
      var c = CASES[caseKey];

      LEGS.forEach(function (leg, i) {
        var x = X0 + i * (BW + GAP);
        var broken = c.bad === leg.key;
        var value = leg.value;
        if (broken && leg.key === 'ng') value = 'LLF 3  VG 01  VF 2  HG 4';
        if (broken && leg.key === 'tr') value = '634-2208';

        layer.appendChild(svg('rect', {
          x: x, y: Y, width: BW, height: BH, rx: 2,
          fill: broken ? 'var(--signal-wash)' : 'var(--paper-2)',
          stroke: broken ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': broken ? 2.2 : 1.2
        }));
        layer.appendChild(svg('text', {
          x: x + BW / 2, y: Y + 22, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 9, text: leg.label
        }));
        layer.appendChild(svg('text', {
          x: x + BW / 2, y: Y + 42, 'text-anchor': 'middle',
          'font-size': 8.5, text: value
        }));
        layer.appendChild(svg('text', {
          x: x + BW / 2, y: Y + 58, 'text-anchor': 'middle',
          'font-size': 7.5, text: broken ? 'MIS-STRAPPED' : leg.sub
        }));

        if (i < LEGS.length - 1) {
          layer.appendChild(svg('path', {
            d: 'M' + (x + BW) + ' ' + (Y + BH / 2) + ' h' + (GAP - 7),
            stroke: 'var(--rule)', 'stroke-width': 1.6, fill: 'none'
          }));
          layer.appendChild(svg('path', {
            d: 'M' + (x + BW + GAP - 7) + ' ' + (Y + BH / 2) + ' l-6 -4 l0 8 Z',
            fill: 'var(--rule)', stroke: 'none'
          }));
        }
      });

      // the return leg, closing the loop back to where it started
      var lastX = X0 + (LEGS.length - 1) * (BW + GAP) + BW / 2;
      var agree = !c.bad;
      layer.appendChild(svg('path', {
        d: 'M' + lastX + ' ' + (Y + BH) + ' V' + (Y + BH + 44) +
           ' H' + (X0 + BW / 2) + ' V' + (Y + BH),
        fill: 'none', stroke: agree ? 'var(--rule)' : 'var(--signal)',
        'stroke-width': agree ? 1.8 : 2.4
      }));
      layer.appendChild(svg('path', {
        d: 'M' + (X0 + BW / 2) + ' ' + (Y + BH) + ' l-4 8 l8 0 Z',
        fill: agree ? 'var(--rule)' : 'var(--signal)', stroke: 'none'
      }));

      var lampY = Y + BH + 44;
      var lamp = svg('text', {
        x: VW / 2 - 44, y: lampY + 34, 'text-anchor': 'start', class: 'lbl-b',
        'font-size': 13, text: agree ? 'VERIFIED' : 'MISMATCH'
      });
      lamp.style.fill = agree ? 'var(--ink)' : 'var(--signal)';
      layer.appendChild(lamp);
      layer.appendChild(svg('circle', {
        cx: VW / 2 - 58, cy: lampY + 29, r: 7,
        fill: agree ? 'var(--rule)' : 'var(--signal)'
      }));
      layer.appendChild(svg('text', {
        x: VW / 2, y: lampY + 50, 'text-anchor': 'middle', 'font-size': 7.5,
        text: agree ? 'THE NUMBER THAT CAME BACK IS THE NUMBER THAT WENT IN'
                    : 'THE NUMBER THAT CAME BACK IS NOT THE NUMBER THAT WENT IN'
      }));

      if (opts.onCase) opts.onCase(c, caseKey);
    }

    d.mount(mount, root);
    render();

    return {
      cases: CASES,
      show: function (k) { caseKey = k; render(); },
      get caseKey() { return caseKey; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.pulseGenerator = pulseGenerator;
  XB.ui.verifyView = verifyView;
})(window.XB = window.XB || {});
