/*
 * The selection elements of a crossbar switch.
 *
 * Redrawn from BSP 958-110-100 Fig. 2, "Selection Elements of a Crossbar
 * Switch", with the parts it names: the selecting bar and its finger, the
 * damping spring, the stops, the operating card, the holding bar and the
 * contact multiple.
 *
 * The practice describes the action in two sentences, and they are worth
 * having in front of you while reading the code:
 *
 *   "The selecting fingers, in the released position, lie horizontally
 *    between two groups of contacts. When a selecting magnet operates, the
 *    associated selecting bar is rotated and the selecting fingers lie in
 *    front of a group of contacts of each vertical unit."          (BSP 2.07)
 *
 *   "The holding magnet of the vertical path to be connected to this
 *    horizontal path then operates its holding bar. Using the selecting
 *    finger as a wedge, the holding bar causes the group of contacts in front
 *    of the selecting finger to operate."                          (BSP 2.08)
 *
 * Everything is interpolated frame by frame rather than cut between states,
 * because the one thing a still drawing cannot show is the moment in phase 3
 * where the bar goes home and the finger does not: it bows, because it is
 * pinched between the holding bar and the card, and that bow is the whole
 * reason a crossbar office works the way it does.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Geometry
   * ------------------------------------------------------------------ */

  /*
   * Laid out so the parts are genuinely in contact: the finger tip sits in the
   * 8px of air between the holding bar's face and the operating card, which is
   * the gap the whole mechanism works in.
   */
  var BAR = { x: 168, y: 180, r: 17 };
  var FINGER = { rootX: 185, tipX: 456, restY: 180, upY: 132 };
  var HOLD = { x: 432, y: 92, w: 16, h: 176, throw: 14 };
  var CARD = { x: 464, w: 30, upY: 108, loY: 216, h: 44 };
  var SPRING = { x0: 498, x1: 672, up: [118, 128, 138], lo: [226, 236, 246], gap: 7 };

  var PHASES = [
    {
      name: 'Normal',
      text: 'The finger lies horizontally in the gap between two groups of ' +
            'contacts, touching neither of them. The holding bar is back. Nothing ' +
            'on this crosspoint is carrying anything.',
      bar: 0, tip: 0, bow: 0, hold: 0
    },
    {
      name: 'Selecting magnet operates',
      text: 'The bar turns a few degrees and the finger comes up out of the gap, ' +
            'so that it now lies in front of the upper group of contacts. Every ' +
            'other finger on this bar has moved with it. Still nothing has closed.',
      bar: 1, tip: 1, bow: 0, hold: 0
    },
    {
      name: 'Holding magnet operates',
      text: 'The holding bar comes forward and finds the finger in its way. ' +
            'Using the finger as a wedge, it drives the operating card into the ' +
            'contact group behind it, and three pairs of contacts close: tip, ' +
            'ring and sleeve.',
      bar: 1, tip: 1, bow: 0, hold: 1
    },
    {
      name: 'Selecting magnet releases',
      text: 'The bar goes back to normal and the finger does not. It is pinched ' +
            'between the holding bar and the card, so it simply bows, and the ' +
            'contacts stay closed. The bar and all its other fingers are free to ' +
            'go and set up somebody else’s call.',
      bar: 0, tip: 1, bow: 1, hold: 1
    },
    {
      name: 'Holding magnet releases',
      text: 'At the end of the call the holding bar goes back. The finger springs ' +
            'out of the gap it was wedged in, the contact springs open, and the ' +
            'crosspoint is idle again.',
      bar: 0, tip: 0, bow: 0, hold: 0
    }
  ];

  function lerp(a, b, t) { return a + (b - a) * t; }

  function mechanism(mount, opts) {
    opts = opts || {};
    var compact = !!opts.compact;
    var root = svg('svg', {
      viewBox: compact ? '158 84 566 204' : '0 0 800 470',
      role: 'img',
      'aria-label': 'Selection elements of a crossbar switch, animated through five phases'
    });

    function line(d2, cls, w) {
      return svg('path', { d: d2, class: cls || 'svg-rule', 'stroke-width': w || 1, fill: 'none' });
    }
    function label(x, y, text, anchor) {
      return svg('text', { x: x, y: y, 'text-anchor': anchor || 'start', text: text });
    }
    function leader(x1, y1, x2, y2) {
      return svg('path', { d: 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2, class: 'svg-soft' });
    }

    /* ---- static structure ---- */

    // selecting magnet
    var selMag = svg('g', null, [
      svg('rect', { x: 28, y: 220, width: 96, height: 44, class: 'svg-fill svg-rule' }),
      line('M44 220v44M60 220v44M76 220v44M92 220v44M108 220v44', 'svg-soft', 0.8),
      line('M124 242 H152 L168 ' + (BAR.y + 14), 'svg-rule', 1.2)
    ]);
    var chrome = [];
    root.appendChild(selMag); chrome.push(selMag);
    var selMagLabel = label(76, 280, 'SELECTING MAGNET', 'middle');
    root.appendChild(selMagLabel); chrome.push(selMagLabel);

    // holding magnet
    var holdMag = svg('g', null, [
      svg('rect', { x: 382, y: 302, width: 116, height: 42, class: 'svg-fill svg-rule' }),
      line('M398 302v42M414 302v42M430 302v42M446 302v42M462 302v42M478 302v42', 'svg-soft', 0.8),
      line('M440 302 V268', 'svg-rule', 1.2)
    ]);
    root.appendChild(holdMag); chrome.push(holdMag);
    var holdMagLabel = label(440, 360, 'HOLDING MAGNET', 'middle');
    root.appendChild(holdMagLabel); chrome.push(holdMagLabel);

    // the two contact groups: fixed springs and their terminals
    function group(ys) {
      var g = svg('g', null);
      ys.forEach(function (y) {
        g.appendChild(line('M' + (SPRING.x0 + 8) + ' ' + y + ' H' + SPRING.x1, 'svg-rule', 1.6));
        g.appendChild(line('M' + SPRING.x1 + ' ' + y + ' h18', 'svg-soft', 1));
      });
      return g;
    }
    root.appendChild(group(SPRING.up));
    root.appendChild(group(SPRING.lo));

    // moving springs, one per pair, carried by the operating card
    function movers(ys) {
      return ys.map(function (y) {
        var p = line('M' + SPRING.x0 + ' ' + (y + SPRING.gap) + ' H' + SPRING.x1, 'svg-rule', 1.6);
        return { node: p, y: y };
      });
    }
    var upMovers = movers(SPRING.up), loMovers = movers(SPRING.lo);
    upMovers.concat(loMovers).forEach(function (m) { root.appendChild(m.node); });

    // contact dots, lit when a pair is closed
    function dots(ys) {
      return ys.map(function (y) {
        var c = svg('circle', { cx: 584, cy: y + 3, r: 3.4, fill: 'var(--rule-soft)' });
        root.appendChild(c);
        return c;
      });
    }
    var upDots = dots(SPRING.up), loDots = dots(SPRING.lo);

    // the talking path, lit only while the upper group is closed
    var talk = line('M' + (SPRING.x0 + 8) + ' 118 H690 M' + (SPRING.x0 + 8) +
                    ' 128 H690 M' + (SPRING.x0 + 8) + ' 138 H690', 'wire--live', 2.4);
    talk.setAttribute('opacity', 0);
    talk.style.transition = 'opacity 200ms ease';
    root.appendChild(talk);

    // stops for the selecting finger
    root.appendChild(svg('rect', { x: 220, y: 165, width: 12, height: 5, class: 'svg-fill svg-rule' }));
    root.appendChild(svg('rect', { x: 220, y: 191, width: 12, height: 5, class: 'svg-fill svg-rule' }));

    /* ---- moving parts ---- */

    // operating cards
    var upCard = svg('rect', {
      x: CARD.x, y: CARD.upY, width: CARD.w, height: CARD.h, rx: 2,
      class: 'svg-fill svg-rule'
    });
    var loCard = svg('rect', {
      x: CARD.x, y: CARD.loY, width: CARD.w, height: CARD.h, rx: 2,
      class: 'svg-fill svg-rule'
    });
    root.appendChild(upCard);
    root.appendChild(loCard);

    // holding bar
    var holdBar = svg('rect', {
      x: HOLD.x, y: HOLD.y, width: HOLD.w, height: HOLD.h, rx: 2,
      class: 'svg-panel svg-rule'
    });
    root.appendChild(holdBar);

    // selecting bar, seen end on, with a keyway so its rotation is visible
    var barGroup = svg('g', null, [
      svg('circle', { cx: BAR.x, cy: BAR.y, r: BAR.r, class: 'svg-fill svg-rule' }),
      svg('rect', { x: BAR.x - 3, y: BAR.y - BAR.r, width: 6, height: 9, class: 'svg-panel svg-rule' }),
      line('M' + (BAR.x - 11) + ' ' + BAR.y + ' H' + (BAR.x + 11), 'svg-soft', 0.8)
    ]);
    root.appendChild(barGroup);

    // rotation indicator
    var arc = svg('path', {
      d: 'M' + (BAR.x - 26) + ' ' + (BAR.y - 14) + ' A 30 30 0 0 1 ' + (BAR.x - 14) + ' ' + (BAR.y - 26),
      class: 'svg-soft', 'stroke-width': 1.2, fill: 'none'
    });
    root.appendChild(arc);

    // damping spring at the root of the finger
    var damper = svg('path', { d: '', class: 'svg-rule', 'stroke-width': 1, fill: 'none' });
    root.appendChild(damper);

    // The other horizontal this same bar can reach, dashed, as the practice
    // draws it. Turning the bar the other way puts the finger here instead.
    var ghost = svg('path', {
      d: 'M' + FINGER.rootX + ' ' + FINGER.restY + ' Q' +
         (FINGER.rootX + (FINGER.tipX - FINGER.rootX) * 0.52) + ' ' + (FINGER.restY + 25) +
         ' ' + FINGER.tipX + ' ' + (FINGER.restY + 48),
      stroke: 'var(--rule)', 'stroke-width': 1.6, fill: 'none',
      'stroke-dasharray': '5 4', opacity: 0.75
    });
    root.appendChild(ghost); chrome.push(ghost);
    [leader(424, 222, 392, 278),
     label(388, 290, 'THE OTHER HORIZONTAL', 'end'),
     label(388, 301, 'THIS BAR CAN REACH', 'end')].forEach(function (n) {
      root.appendChild(n); chrome.push(n);
    });

    // the finger itself
    var finger = svg('path', {
      d: '', stroke: 'var(--ink-2)', 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round'
    });
    root.appendChild(finger);
    var hook = svg('path', {
      d: '', stroke: 'var(--ink-2)', 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round'
    });
    root.appendChild(hook);

    // ring marking the wedge point
    var wedge = svg('circle', {
      cx: 0, cy: 0, r: 15, fill: 'none', stroke: 'var(--signal)', 'stroke-width': 1.8, opacity: 0
    });
    wedge.style.transition = 'opacity 240ms ease';
    root.appendChild(wedge);

    /* ---- labels ---- */
    var labels = svg('g', null, [
      leader(176, 164, 150, 120), label(146, 116, 'SELECTING BAR', 'end'),
      leader(206, 186, 176, 248), label(172, 260, 'DAMPING SPRING', 'end'),
      leader(232, 194, 274, 250), label(278, 262, 'STOPS'),
      leader(300, 180, 300, 152), label(300, 144, 'SELECTING FINGER', 'middle'),
      leader(438, 96, 400, 68), label(396, 64, 'HOLDING BAR', 'end'),
      leader(478, 106, 520, 74), label(524, 70, 'OPERATING CARD'),
      leader(620, 118, 648, 82), label(652, 78, 'CONTACT MULTIPLE'),
      leader(520, 150, 556, 188), label(560, 200, 'OPERATING SPRING'),
      label(696, 122, 'TIP'), label(696, 132, 'RING'), label(696, 142, 'SLEEVE')
    ]);
    root.appendChild(labels); chrome.push(labels);

    // The close-up in the hero drops the callouts and the apparatus either
    // side, so that the action itself is big enough to read.
    if (compact) chrome.forEach(function (n) { n.style.display = 'none'; });

    /* ------------------------------------------------------------------ *
     * One bar, three of its twenty fingers
     * ------------------------------------------------------------------ */

    var strip = svg('g', null);
    if (!compact) root.appendChild(strip);
    strip.appendChild(line('M40 372 H760', 'svg-soft', 1));
    strip.appendChild(label(40, 390, 'ONE SELECTING BAR · THREE OF ITS TWENTY FINGERS'));

    var stripFingers = [];
    for (var i = 0; i < 3; i++) {
      var sy = 410 + i * 18;
      var sx = 150;
      strip.appendChild(svg('circle', { cx: sx, cy: sy, r: 6, class: 'svg-fill svg-rule' }));
      // each finger's own holding bar and card
      var hb = svg('rect', { x: 400, y: sy - 13, width: 7, height: 26, class: 'svg-panel svg-rule' });
      var cd = svg('rect', { x: 412, y: sy - 15, width: 12, height: 11, class: 'svg-fill svg-rule' });
      strip.appendChild(hb);
      strip.appendChild(cd);
      var f = svg('path', {
        d: '', stroke: 'var(--ink-3)', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round'
      });
      strip.appendChild(f);
      strip.appendChild(label(438, sy + 3, i === 1 ? 'HOLD MAGNET OPERATED' : 'hold magnet not operated'));
      stripFingers.push({ y: sy, x: sx, path: f, bar: hb, card: cd, ours: i === 1 });
    }

    /* ------------------------------------------------------------------ *
     * Drawing one frame
     * ------------------------------------------------------------------ */

    function draw(s) {
      // s: { bar, tip, bow, hold } each 0..1
      var angle = lerp(0, -10.2, s.bar) * Math.PI / 180;
      var tipY = lerp(FINGER.restY, FINGER.upY, s.tip);
      var holdX = s.hold * HOLD.throw;

      // The finger leaves the bar at the bar's angle and arrives at the tip.
      // When the bar has gone home but the tip is still held, the two
      // disagree, and the finger bows to make up the difference.
      var span = FINGER.tipX - FINGER.rootX;
      var ctrlX = FINGER.rootX + span * (0.52 + 0.14 * s.bow);
      var ctrlY = FINGER.restY + Math.tan(angle) * (ctrlX - FINGER.rootX) + 20 * s.bow;
      var tipX = FINGER.tipX + holdX;

      finger.setAttribute('d',
        'M' + FINGER.rootX + ' ' + FINGER.restY +
        ' Q' + ctrlX + ' ' + ctrlY + ' ' + tipX + ' ' + tipY);
      hook.setAttribute('d',
        'M' + tipX + ' ' + tipY + ' l10 ' + (s.tip > 0.5 ? 6 : 0));

      // bar rotation, shown by the keyway
      barGroup.setAttribute('transform',
        'rotate(' + (lerp(0, -16, s.bar)) + ' ' + BAR.x + ' ' + BAR.y + ')');

      // damping spring: a short coil between bar and finger
      var coil = '';
      for (var c = 0; c <= 8; c++) {
        var cx3 = FINGER.rootX + 8 + c * 4.5;
        var cy3 = FINGER.restY + Math.tan(angle) * (cx3 - FINGER.rootX) + (c % 2 ? -5 : 5);
        coil += (c === 0 ? 'M' : ' L') + cx3 + ' ' + cy3;
      }
      damper.setAttribute('d', coil);

      // holding bar and whichever card it is driving
      holdBar.setAttribute('x', HOLD.x + holdX);
      var drive = s.hold * s.tip;      // the card only moves if the finger is there
      upCard.setAttribute('x', CARD.x + drive * HOLD.throw);
      loCard.setAttribute('x', CARD.x);

      // contact springs close as the card advances
      function closeGroup(ms, dots2, amount) {
        ms.forEach(function (m, idx) {
          var y = lerp(m.y + SPRING.gap, m.y + 1.5, amount);
          m.node.setAttribute('d',
            'M' + (SPRING.x0 + drive * HOLD.throw) + ' ' + y + ' H' + SPRING.x1);
          dots2[idx].setAttribute('fill', amount > 0.8 ? 'var(--signal)' : 'var(--rule-soft)');
        });
      }
      closeGroup(upMovers, upDots, drive);
      closeGroup(loMovers, loDots, 0);
      talk.setAttribute('opacity', drive > 0.8 ? 1 : 0);

      // the wedge ring, shown while the finger is doing its job
      wedge.setAttribute('cx', tipX + 4);
      wedge.setAttribute('cy', tipY + 2);
      wedge.setAttribute('opacity', (s.hold > 0.6 && s.tip > 0.6) ? 1 : 0);

      // the strip: every finger on the bar tilts together, and only the one
      // whose holding bar came forward stays behind.
      /*
       * Every finger on the bar tilts together. The one whose holding bar came
       * forward is pinned there; when the bar goes home in phase 3, the other
       * two drop back into their gaps and that one does not.
       */
      stripFingers.forEach(function (sf) {
        var pinned = sf.ours && s.hold > 0.5;
        var tilt = pinned ? s.tip : s.bar;
        var bow = pinned ? Math.max(0, s.tip - s.bar) : 0;
        var ty = sf.y - 13 * tilt;
        var ang = lerp(0, -10.2, s.bar) * Math.PI / 180;
        var cx2 = sf.x + (396 - sf.x) * (0.52 + 0.14 * bow);
        var cy2 = sf.y + Math.tan(ang) * (cx2 - sf.x) + 6 * bow;
        var hx = pinned ? 5 : 0;
        sf.path.setAttribute('d',
          'M' + sf.x + ' ' + sf.y + ' Q' + cx2 + ' ' + cy2 + ' ' + (394 + hx) + ' ' + ty);
        sf.bar.setAttribute('x', 400 + (sf.ours ? s.hold * 5 : 0));
        sf.card.setAttribute('x', 412 + (sf.ours ? s.hold * s.tip * 5 : 0));
        sf.card.style.fill = pinned && s.tip > 0.6 ? 'var(--signal-wash)' : '';
        sf.path.style.stroke = pinned && s.tip > 0.6 ? 'var(--signal)' : 'var(--ink-3)';
        sf.path.setAttribute('stroke-width', pinned && s.tip > 0.6 ? 2.8 : 2.2);
      });
    }

    /* ------------------------------------------------------------------ *
     * Phase machine with interpolation
     * ------------------------------------------------------------------ */

    var from = PHASES[0], to = PHASES[0], t = 1, index = 0;

    function state() {
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;  // ease in out
      return {
        bar: lerp(from.bar, to.bar, e),
        tip: lerp(from.tip, to.tip, e),
        bow: lerp(from.bow, to.bow, e),
        hold: lerp(from.hold, to.hold, e)
      };
    }

    function goTo(next, instant) {
      index = (next + PHASES.length) % PHASES.length;
      from = instant ? PHASES[index] : state0();
      to = PHASES[index];
      t = instant ? 1 : 0;
      draw(state());
    }

    function state0() {
      var s = state();
      return { bar: s.bar, tip: s.tip, bow: s.bow, hold: s.hold };
    }

    function advance(dt) {
      if (t >= 1) return false;
      t = Math.min(1, t + dt / 620);
      draw(state());
      return true;
    }

    goTo(0, true);
    d.mount(mount, root);

    return {
      phases: PHASES,
      goTo: goTo,
      advance: advance,
      get index() { return index; },
      get settled() { return t >= 1; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.mechanism = mechanism;
})(window.XB = window.XB || {});
