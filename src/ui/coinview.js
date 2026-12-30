/*
 * Coin equipment, from BSP 958-110-100 3.47-3.50 and 4.85-4.96.
 *
 * The spine of this sheet is 4.85 and 4.87 read together. Whether you get
 * charged is a single bit held in the trunk -- the "charge condition" -- and
 * nothing physical happens to your money while you are talking:
 *
 *   4.85  "when the called customer takes the receiver off-hook, the battery
 *          and ground on the trunk pair is reversed. When the receiver off-hook
 *          situation continues for the charge delay interval of 2 to 5 seconds,
 *          the charge condition ... is set in the trunk. This charge delay is
 *          used to prevent an intermittent short creating a false charge
 *          condition."
 *
 *   4.87  "When the calling party disconnects, the trunk used in the talking
 *          channel associates itself with a coin supervisory circuit through a
 *          coin supervisory link. The coin supervisory circuit then tests for
 *          and collects the coin if the charge condition has been set; if it
 *          has not, the coin is returned."
 *
 * A debounced flag, written on answer and read on hangup, with the actual
 * money moved afterwards by a circuit borrowed for the moment it takes. And
 * then 4.88 checks its own work: test for coin ground again, and if the coin
 * is still there, the payphone is out of order.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — what happens to the coin
   * ------------------------------------------------------------------ */

  // Each outcome is the same machinery reaching a different verdict.
  var OUTCOMES = {
    collect: {
      btn: 'COLLECT',
      steps: [0, 1, 2, 3, 4, 5, 6, 7],
      fate: 'COLLECTED',
      text: 'The ordinary ending. The charge condition was set, so the supervisory ' +
            'circuit collects.'
    },
    ret: {
      btn: 'RETURN',
      steps: [0, 1.5, 5, 6, 7.5],
      fate: 'RETURNED',
      text: 'Nobody answered, so the charge condition was never set, so the coin ' +
            'comes back.'
    },
    stuck: {
      btn: 'STUCK',
      steps: [0, 1, 2, 3, 4, 5, 6, 8],
      fate: 'STUCK',
      text: 'The circuit checks its own work and finds the coin still there.'
    }
  };

  // Keyed by step number so the three outcomes can share them.
  var STEPS = {
    0: { name: 'Coin deposited', charge: false, coin: 'held', sup: false,
         text: 'The coin is deposited and held, and the customer dials. Nothing has ' +
               'been decided yet: the coin is sitting in the hopper, and it will stay ' +
               'there for the whole call.' },
    1: { name: 'Called party answers', charge: false, coin: 'held', sup: false,
         reverse: true,
         text: 'The called customer lifts the receiver, and the battery and ground on ' +
               'the trunk pair reverse. That reversal is the only signal the office ' +
               'gets that somebody picked up.' },
    1.5: { name: 'Nobody answers', charge: false, coin: 'held', sup: false,
         text: 'The called line rings and rings. No reversal, so no charge condition, ' +
               'and the trunk stays in the state it started in.' },
    2: { name: 'Charge delay, 2 to 5 seconds', charge: false, coin: 'held', sup: false,
         reverse: true, waiting: true,
         text: 'The office does not act on the reversal straight away. It waits two to ' +
               'five seconds to be sure the off-hook is real, because an intermittent ' +
               'short on the line would otherwise charge somebody for a call that never ' +
               'happened. A debounce, protecting a customer from a twitch in the copper.' },
    3: { name: 'Charge condition set', charge: true, coin: 'held', sup: false,
         reverse: true,
         text: 'The charge condition is set in the trunk. This is the whole of the ' +
               'billing decision for this call: one bit, held in the trunk circuit, for ' +
               'as long as the call lasts.' },
    4: { name: 'Conversation', charge: true, coin: 'held', sup: false, reverse: true,
         text: 'They talk. The coin has still not moved and nothing is counting ' +
               'anything, unless this office has coin overtime, in which case a timer ' +
               'in the trunk is running.' },
    5: { name: 'Calling party disconnects', charge: null, coin: 'held', sup: false,
         text: 'The customer hangs up. Only now does anything happen to the money.' },
    6: { name: 'Supervisory circuit seized', charge: null, coin: 'held', sup: true,
         text: 'The trunk reaches through a coin supervisory link and takes one of the ' +
               'coin supervisory circuits. It reads the charge condition out of the ' +
               'trunk, and that single bit decides which way the coin goes.' },
    7: { name: 'Coin collected', charge: true, coin: 'box', sup: true,
         text: 'Charge condition set, so the circuit operates the coin relay in the ' +
               'booth and the coin drops into the box. Then it tests for coin ground ' +
               'once more, finds none, and lets go.' },
    7.5: { name: 'Coin returned', charge: false, coin: 'chute', sup: true,
         text: 'Charge condition never set, so the coin is returned. The customer hears ' +
               'it land in the chute, which is the only part of this entire sheet they ' +
               'were ever aware of.' },
    8: { name: 'Stuck coin', charge: true, coin: 'held', sup: true, alarm: true,
         text: 'The circuit tests for coin ground after the collect, and the ground is ' +
               'still there, which means the coin never went anywhere. It signals a ' +
               'stuck-coin condition to an operator, who knows from the signal whether ' +
               'the coin should have been collected or returned and tries to shift it. ' +
               'If that fails the line is out of order and goes to maintenance.' }
  };

  function coinView(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 300;
    var PHONE = { x: 40, y: 56, w: 160, h: 196 };
    var TRUNK = { x: 330, y: 86, w: 230, h: 86 };
    var FAR = { x: 760, y: 86, w: 160, h: 86 };
    var SUP = { x: 330, y: 212, w: 230, h: 58 };

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'What happens to a coin during and after a call'
    });

    function box(b, label, sub) {
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.2
      }));
      g.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + 20, 'text-anchor': 'middle',
        class: 'lbl-b', 'font-size': 10, text: label
      }));
      if (sub) g.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + 35, 'text-anchor': 'middle',
        'font-size': 8, text: sub
      }));
      root.appendChild(g);
      return g;
    }

    // the line, drawn first so everything sits on top of it
    var pairG = svg('g', null);
    root.appendChild(pairG);

    var phoneG = box(PHONE, 'PAYPHONE', '');
    var trunkG = box(TRUNK, 'COIN TRUNK', '');
    box(FAR, 'CALLED LINE', '');
    var supG = box(SUP, 'COIN SUPERVISORY CIRCUIT', 'one of ten, serving up to 480 trunks');

    var live = svg('g', null);
    root.appendChild(live);

    var state = { outcome: 'collect', idx: 0 };
    var blink = 0;

    function current() {
      var o = OUTCOMES[state.outcome];
      return STEPS[o.steps[state.idx]];
    }

    function render() {
      var s = current();
      d.clear(live);
      d.clear(pairG);

      // trunk pair, reversed once the far end answers
      var py = PHONE.y + 100;
      pairG.appendChild(svg('path', {
        d: 'M' + (PHONE.x + PHONE.w) + ' ' + py + ' H' + TRUNK.x,
        stroke: 'var(--rule)', 'stroke-width': 1.2, fill: 'none'
      }));
      pairG.appendChild(svg('path', {
        d: 'M' + (TRUNK.x + TRUNK.w) + ' ' + py + ' H' + FAR.x,
        stroke: s.reverse ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': s.reverse ? 2.2 : 1.2, fill: 'none'
      }));
      pairG.appendChild(svg('text', {
        x: (TRUNK.x + TRUNK.w + FAR.x) / 2, y: py - 8, 'text-anchor': 'middle',
        'font-size': 7.5,
        text: s.reverse ? 'BATTERY AND GROUND REVERSED' : 'BATTERY AND GROUND NORMAL'
      }));

      // the charge condition, which is the entire billing decision
      var set = s.charge === true;
      var unknown = s.charge === null;
      live.appendChild(svg('rect', {
        x: TRUNK.x + 24, y: TRUNK.y + 46, width: TRUNK.w - 48, height: 26, rx: 2,
        fill: set ? 'var(--signal-wash)' : 'var(--paper)',
        stroke: set ? 'var(--signal)' : 'var(--rule-soft)',
        'stroke-width': set ? 1.8 : 1,
        'stroke-dasharray': s.waiting && (blink % 1000) < 500 ? '3 3' : 'none'
      }));
      live.appendChild(svg('text', {
        x: TRUNK.x + TRUNK.w / 2, y: TRUNK.y + 63, 'text-anchor': 'middle',
        class: 'lbl-b', 'font-size': 8.5,
        text: unknown ? 'CHARGE CONDITION \u00B7 HELD'
             : set ? 'CHARGE CONDITION \u00B7 SET'
             : (s.waiting ? 'CHARGE CONDITION \u00B7 WAITING' : 'CHARGE CONDITION \u00B7 NOT SET')
      }));

      // the coin
      var coinX = PHONE.x + PHONE.w / 2;
      var coinY = s.coin === 'held' ? PHONE.y + 62 : PHONE.y + PHONE.h - 48;
      if (s.coin === 'chute') coinX = PHONE.x + 28;
      live.appendChild(svg('circle', {
        cx: coinX, cy: coinY, r: 11,
        fill: 'var(--signal)', stroke: 'var(--ink)', 'stroke-width': 0.8
      }));
      var face = svg('text', {
        x: coinX, y: coinY + 3.5, 'text-anchor': 'middle', 'font-size': 7.5,
        text: '10\u00A2'
      });
      face.style.fill = 'var(--paper)';
      live.appendChild(face);
      live.appendChild(svg('text', {
        x: PHONE.x + PHONE.w / 2, y: PHONE.y + PHONE.h - 18, 'text-anchor': 'middle',
        'font-size': 7.5,
        text: s.coin === 'box' ? 'IN THE BOX'
             : s.coin === 'chute' ? 'IN THE CHUTE'
             : 'HELD IN THE HOPPER'
      }));
      // hopper mouth, so the coin has somewhere to be
      live.appendChild(svg('path', {
        d: 'M' + (PHONE.x + 30) + ' ' + (PHONE.y + 80) + ' H' + (PHONE.x + PHONE.w - 30),
        stroke: 'var(--rule-soft)', 'stroke-width': 1, fill: 'none',
        'stroke-dasharray': '2 3'
      }));

      // the supervisory circuit, present only at the end
      var supRect = supG.querySelector('rect');
      supG.style.opacity = s.sup ? 1 : 0.22;
      supRect.style.stroke = s.sup ? 'var(--signal)' : 'var(--rule)';
      supRect.style.strokeWidth = s.sup ? 1.8 : 1.2;
      if (s.sup) {
        live.appendChild(svg('path', {
          d: 'M' + (TRUNK.x + TRUNK.w / 2) + ' ' + (TRUNK.y + TRUNK.h) +
             ' V' + SUP.y,
          stroke: 'var(--signal)', 'stroke-width': 2, fill: 'none'
        }));
        live.appendChild(svg('text', {
          x: TRUNK.x + TRUNK.w / 2 + 8, y: (TRUNK.y + TRUNK.h + SUP.y) / 2 + 3,
          'font-size': 7.5, text: 'COIN SUPERVISORY LINK'
        }));
        // and the reach back down the line to the money itself
        live.appendChild(svg('path', {
          d: 'M' + (SUP.x + 20) + ' ' + (SUP.y + SUP.h) + ' V288 H' +
             (PHONE.x + PHONE.w / 2) + ' V' + (PHONE.y + PHONE.h + 4),
          stroke: 'var(--signal)', 'stroke-width': 1.6, fill: 'none',
          'stroke-dasharray': '4 3'
        }));
      }

      if (s.alarm) {
        live.appendChild(svg('text', {
          x: SUP.x + SUP.w + 16, y: SUP.y + 24, class: 'lbl-b', 'font-size': 9,
          fill: 'var(--signal)', text: 'STUCK COIN \u2014 SIGNAL AN OPERATOR'
        }));
        live.appendChild(svg('text', {
          x: SUP.x + SUP.w + 16, y: SUP.y + 38, 'font-size': 7.5,
          text: 'COIN GROUND STILL PRESENT AFTER THE COLLECT'
        }));
      }

      if (opts.onStep) {
        opts.onStep(s, state.idx, OUTCOMES[state.outcome], state.outcome);
      }
    }

    d.mount(mount, root);

    var tick = d.ticker(root, function (dt) {
      var s = current();
      if (!s.waiting) return;
      blink += dt;
      render();
    });
    tick.start();

    render();

    return {
      outcomes: OUTCOMES,
      setOutcome: function (k) { state.outcome = k; state.idx = 0; render(); },
      go: function (i) {
        var n = OUTCOMES[state.outcome].steps.length;
        state.idx = Math.max(0, Math.min(n - 1, i));
        render();
      },
      get idx() { return state.idx; },
      get count() { return OUTCOMES[state.outcome].steps.length; },
      get outcome() { return state.outcome; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — the coin junctor, where the office calls itself
   * ------------------------------------------------------------------ */

  var JUNCTOR = [
    { name: 'Coin customer originates',
      on: ['cust', 'f1'],
      text: 'A coin customer dials an interoffice call. So far this is an ordinary ' +
            'outgoing call and the marker treats it as one.' },
    { name: 'Out to the coin half',
      on: ['cust', 'f1', 'og'],
      text: 'The marker connects the customer to an outgoing trunk that does have coin ' +
            'features. This is one half of the coin junctor, and it is the only place in ' +
            'the whole route that knows anything about money.' },
    { name: 'The U-turn',
      on: ['cust', 'f1', 'og', 'loop', 'inc'],
      text: 'The other half of the junctor is an incoming trunk with tandem features, ' +
            'and it has an appearance on a line link frame. The call leaves the office ' +
            'through one trunk circuit and arrives back in through another, as though ' +
            'it had come from somewhere else entirely.' },
    { name: 'Treated as an incoming call',
      on: ['cust', 'f1', 'og', 'loop', 'inc', 'reg'],
      text: 'From here the call proceeds exactly as an incoming tandem or toll call. The ' +
            'called number and trunk number go into an incoming register, which seizes a ' +
            'marker through a connector.' },
    { name: 'Number group on a trunk',
      on: ['cust', 'f1', 'og', 'loop', 'inc', 'reg', 'ng'],
      text: 'The marker seizes a number group and uses the trunk number to find the line ' +
            'link frame location of the incoming half of the junctor. The same ' +
            'translation machinery from Sheet 8, pointed at a trunk instead of a person.' },
    { name: 'Out on an ordinary trunk',
      on: ['cust', 'f1', 'og', 'loop', 'inc', 'reg', 'ng', 'f2', 'out'],
      text: 'The marker connects that location to an ordinary outgoing trunk, which has ' +
            'no coin features and never needs any. That is the entire point: the coin ' +
            'handling happens once, in one circuit, and every other trunk in the office ' +
            'can stay ignorant of it.' }
  ];

  function junctorView(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 290;
    var LLF = { x: 40, y: 56, w: 880, h: 38 };
    var TLF = { x: 40, y: 206, w: 880, h: 38 };

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'The coin junctor routing a call out of the office and back in'
    });

    function band(b, label) {
      root.appendChild(svg('rect', {
        x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1
      }));
      root.appendChild(svg('text', {
        x: b.x + 10, y: b.y + 23, class: 'lbl-b', 'font-size': 9, text: label
      }));
    }
    band(LLF, 'LINE LINK FRAMES');
    band(TLF, 'TRUNK LINK FRAMES');

    var layer = svg('g', null);
    root.appendChild(layer);

    var PARTS = {
      cust: function () {
        return [svg('circle', { cx: 150, cy: LLF.y + LLF.h, r: 5 }),
                svg('text', { x: 138, y: LLF.y + LLF.h + 22, 'text-anchor': 'end',
                  class: 'lbl-b', 'font-size': 8, text: 'COIN LINE' })];
      },
      f1: function () {
        return [svg('path', { d: 'M150 ' + (LLF.y + LLF.h + 28) + ' L330 ' + (TLF.y - 10),
                  fill: 'none', 'stroke-width': 2 })];
      },
      og: function () {
        return [svg('circle', { cx: 330, cy: TLF.y, r: 5 }),
                svg('text', { x: 344, y: TLF.y - 18, 'text-anchor': 'start',
                  class: 'lbl-b', 'font-size': 8, text: 'OUTGOING, COIN' }),
                svg('text', { x: 344, y: TLF.y - 7, 'text-anchor': 'start',
                  'font-size': 7.5, text: 'half one of the junctor' })];
      },
      loop: function () {
        // out of the building and straight back in
        return [svg('path', {
          d: 'M330 ' + (TLF.y + TLF.h) + ' V268 H560 V' + (TLF.y + TLF.h),
          fill: 'none', 'stroke-width': 2.4
        }), svg('text', { x: 445, y: 282, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 8, text: 'THE SAME JUNCTOR, TURNED AROUND' })];
      },
      inc: function () {
        return [svg('path', { d: 'M560 ' + TLF.y + ' L560 ' + (LLF.y + LLF.h),
                  fill: 'none', 'stroke-width': 2, 'stroke-dasharray': '5 3' }),
                svg('circle', { cx: 560, cy: LLF.y + LLF.h, r: 5 }),
                svg('text', { x: 548, y: LLF.y + LLF.h + 22, 'text-anchor': 'end',
                  class: 'lbl-b', 'font-size': 8, text: 'INCOMING, TANDEM' }),
                svg('text', { x: 548, y: LLF.y + LLF.h + 33, 'text-anchor': 'end',
                  'font-size': 7.5, text: 'half two, on a LINE link frame' })];
      },
      reg: function () {
        return [svg('text', { x: 684, y: 118, class: 'lbl-b', 'font-size': 8,
                  text: 'INCOMING REGISTER \u2192 MARKER' })];
      },
      ng: function () {
        return [svg('text', { x: 684, y: 131, 'font-size': 7.5,
                  text: 'number group, by TRUNK number' })];
      },
      f2: function () {
        return [svg('path', { d: 'M560 ' + (LLF.y + LLF.h + 38) + ' L840 ' + (TLF.y - 10),
                  fill: 'none', 'stroke-width': 2 })];
      },
      out: function () {
        return [svg('circle', { cx: 840, cy: TLF.y, r: 5 }),
                svg('text', { x: 826, y: TLF.y - 18, 'text-anchor': 'end',
                  class: 'lbl-b', 'font-size': 8, text: 'ORDINARY OUTGOING' }),
                svg('text', { x: 826, y: TLF.y - 7, 'text-anchor': 'end',
                  'font-size': 7.5, text: 'no coin features at all' })];
      }
    };

    var idx = 0;

    function render() {
      d.clear(layer);
      var step = JUNCTOR[idx];
      Object.keys(PARTS).forEach(function (k) {
        var on = step.on.indexOf(k) >= 0;
        PARTS[k]().forEach(function (node) {
          var isLine = node.tagName === 'path';
          var isText = node.tagName === 'text';
          if (!isText) {
            node.style.stroke = on ? 'var(--signal)' : 'var(--rule)';
            node.style.fill = node.tagName === 'circle'
              ? (on ? 'var(--signal)' : 'var(--rule)') : 'none';
          }
          node.style.opacity = on ? 1 : 0.2;
          if (isLine && !on) node.style.strokeWidth = 1;
          layer.appendChild(node);
        });
      });
      if (opts.onStep) opts.onStep(step, idx, JUNCTOR.length);
    }

    d.mount(mount, root);
    render();

    return {
      steps: JUNCTOR,
      go: function (i) { idx = Math.max(0, Math.min(JUNCTOR.length - 1, i)); render(); },
      get idx() { return idx; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.coinView = coinView;
  XB.ui.junctorView = junctorView;
})(window.XB = window.XB || {});
