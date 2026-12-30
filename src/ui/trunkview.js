/*
 * Trunks, from BSP 958-110-100 3.44-3.46 and 4.04, 4.53-4.56.
 *
 * The organising idea of this sheet is in the practice's own list of trunk
 * categories, though it never states it outright: a trunk is defined by where
 * it appears. Count its frame appearances and you know what it can do.
 *
 *   An ordinary incoming trunk has one trunk link frame appearance, so it can
 *   only terminate a call. An intraoffice trunk has two -- "an A appearance
 *   for the calling customer and a B appearance for the called customer"
 *   (3.46a) -- which is how one trunk joins two customers, and why an
 *   intraoffice call costs two channels. A tandem incoming trunk has one on
 *   the LINE link frame as well, "for switching calls through", which lets it
 *   originate a call exactly as a customer would. A one-way incoming intertoll
 *   trunk has three.
 *
 * The second drawing is the reverting call: two people on the same party line
 * ringing each other, which the office cannot do by joining two lines because
 * there is only one line. BSP 4.54 gives the whole strange protocol, cadence
 * included.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — where each kind of trunk appears
   * ------------------------------------------------------------------ */

  var LLF = { y: 62, h: 46 };
  var TLF = { y: 206, h: 46 };
  var BAND = { x: 40, w: 860 };
  var BOX = { x: 376, w: 188, y: 130, h: 48 };

  var KINDS = [
    {
      key: 'intra', name: 'Intraoffice trunk', btn: 'INTRA',
      appears: [
        { frame: 'tlf', at: 0.28, label: 'A APPEARANCE', sub: 'the calling customer' },
        { frame: 'tlf', at: 0.72, label: 'B APPEARANCE', sub: 'the called customer' }
      ],
      text: 'Two appearances, both on trunk link frames. The calling customer is ' +
            'switched to the A appearance and the called customer to the B, and the ' +
            'trunk joins them in the middle. This is why a call between two people in ' +
            'the same building uses two channels and no line is ever switched directly ' +
            'to another line.'
    },
    {
      key: 'out', name: 'Outgoing trunk', btn: 'OUTGOING',
      appears: [
        { frame: 'tlf', at: 0.5, label: 'ONE APPEARANCE', sub: 'the calling customer' }
      ],
      text: 'One appearance. The customer is switched to it and the other end of the ' +
            'trunk is already in the connecting office, so there is nothing further for ' +
            'this office to switch. An outgoing sender does the rest of the talking.'
    },
    {
      key: 'inc', name: 'Incoming trunk, nontandem', btn: 'INCOMING',
      appears: [
        { frame: 'tlf', at: 0.5, label: 'ONE APPEARANCE', sub: 'the called customer' }
      ],
      text: 'Also one appearance, and the practice is precise about the consequence: ' +
            'these trunks "carry only the calls completing to customers in the office". ' +
            'With nowhere to appear on the line side, such a trunk has no way to ' +
            'originate anything. It can only arrive.'
    },
    {
      key: 'tandem', name: 'Incoming trunk, tandem', btn: 'TANDEM',
      appears: [
        { frame: 'llf', at: 0.3, label: 'LINE LINK APPEARANCE', sub: 'for switching calls through' },
        { frame: 'tlf', at: 0.7, label: 'TRUNK LINK APPEARANCE', sub: 'for calls that terminate here' }
      ],
      text: 'Here is the good one. Give the trunk an appearance on the line link frame ' +
            'and it stops being merely a way in: it can now originate a call through the ' +
            'office exactly as a customer does, which is the whole of what tandem ' +
            'switching is. The office does not know or care that the thing dialling is ' +
            'another office.'
    },
    {
      key: 'intertoll', name: 'Intertoll trunk, one-way incoming', btn: 'TOLL',
      appears: [
        // kept clear of the trunk box, which sits across the middle
        { frame: 'llf', at: 0.18, label: 'LINE LINK', sub: 'switched through' },
        { frame: 'llf', at: 0.38, label: 'LINE LINK', sub: 'switched through' },
        { frame: 'tlf', at: 0.78, label: 'TRUNK LINK', sub: 'terminated here' }
      ],
      text: 'Three appearances: two on line link frames for calls switched through the ' +
            'office acting as a toll center, and one on a trunk link frame for calls ' +
            'that end here. Interlocal and intertoll trunks use different supervision ' +
            'and impedance, so one cannot be switched straight to the other without ' +
            'conversion.'
    },
    {
      key: 'tone', name: 'Tone trunk', btn: 'TONE',
      appears: [
        { frame: 'tlf', at: 0.5, label: 'ONE APPEARANCE', sub: 'the disappointed customer' }
      ],
      text: 'A trunk whose entire job is to make a noise. Tone trunks supply line-busy ' +
            'on intraoffice calls, overflow when the paths are busy, partial dial, and ' +
            'vacant code. The marker routes a failed call to one of these in exactly the ' +
            'way it would route a successful call to a real trunk.'
    },
    {
      key: 'revert', name: 'Reverting trunk', btn: 'REVERT',
      appears: [
        { frame: 'tlf', at: 0.5, label: 'ONE APPEARANCE', sub: 'the one line involved' }
      ],
      text: 'For a call between two people on the same party line. One appearance is ' +
            'enough because only one customer line is involved: the talking connection ' +
            'is that line plus this trunk. The drawing below shows what it does, which ' +
            'is stranger than what it is.'
    }
  ];

  function trunkAppearances(mount, opts) {
    opts = opts || {};
    var VW = 940, VH = 300;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'Where each kind of trunk appears on the office frames'
    });

    function band(spec, title, sub) {
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: BAND.x, y: spec.y, width: BAND.w, height: spec.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.2
      }));
      g.appendChild(svg('text', {
        x: BAND.x + 12, y: spec.y + 20, class: 'lbl-b', 'font-size': 10, text: title
      }));
      g.appendChild(svg('text', {
        x: BAND.x + 12, y: spec.y + 34, 'font-size': 8, text: sub
      }));
      root.appendChild(g);
      return g;
    }

    band(LLF, 'LINE LINK FRAMES', 'where customers appear');
    band(TLF, 'TRUNK LINK FRAMES', 'where trunks appear');

    var marks = svg('g', null);
    root.appendChild(marks);

    var trunkBox = svg('g', null);
    trunkBox.appendChild(svg('rect', {
      x: BOX.x, y: BOX.y, width: BOX.w, height: BOX.h, rx: 2,
      fill: 'var(--signal-wash)', stroke: 'var(--signal)', 'stroke-width': 1.6
    }));
    var trunkName = svg('text', {
      x: BOX.x + BOX.w / 2, y: BOX.y + 22, 'text-anchor': 'middle',
      class: 'lbl-b', 'font-size': 10, text: ''
    });
    var trunkCount = svg('text', {
      x: BOX.x + BOX.w / 2, y: BOX.y + 36, 'text-anchor': 'middle',
      'font-size': 8, text: ''
    });
    trunkBox.appendChild(trunkName);
    trunkBox.appendChild(trunkCount);
    root.appendChild(trunkBox);

    function show(key) {
      var kind = KINDS.filter(function (k) { return k.key === key; })[0] || KINDS[0];
      d.clear(marks);
      trunkName.textContent = kind.name.toUpperCase();
      trunkCount.textContent = kind.appears.length +
        (kind.appears.length === 1 ? ' FRAME APPEARANCE' : ' FRAME APPEARANCES');

      kind.appears.forEach(function (ap) {
        var onLine = ap.frame === 'llf';
        var x = BAND.x + BAND.w * ap.at;
        var y = onLine ? LLF.y + LLF.h : TLF.y;
        var boxY = onLine ? BOX.y : BOX.y + BOX.h;

        marks.appendChild(svg('path', {
          d: 'M' + x + ' ' + y + ' C' + x + ' ' + ((y + boxY) / 2) + ' ' +
             (BOX.x + BOX.w / 2) + ' ' + ((y + boxY) / 2) + ' ' +
             (BOX.x + BOX.w / 2) + ' ' + boxY,
          fill: 'none', stroke: 'var(--signal)', 'stroke-width': 1.8
        }));
        marks.appendChild(svg('circle', {
          cx: x, cy: y, r: 4.5, fill: 'var(--signal)'
        }));
        // Centred labels run into the trunk box, so anything beside the box is
        // anchored outward, away from it.
        var boxMid = BOX.x + BOX.w / 2;
        var near = Math.abs(x - boxMid) < 40;
        var anchor = near ? 'middle' : (x < boxMid ? 'end' : 'start');
        var lx = near ? x : (x < boxMid ? x - 9 : x + 9);
        marks.appendChild(svg('text', {
          x: lx, y: onLine ? y + 16 : y - 20, 'text-anchor': anchor,
          class: 'lbl-b', 'font-size': 8, text: ap.label
        }));
        marks.appendChild(svg('text', {
          x: lx, y: onLine ? y + 27 : y - 10, 'text-anchor': anchor,
          'font-size': 7.5, text: ap.sub
        }));
      });

      return kind;
    }

    d.mount(mount, root);
    return { kinds: KINDS, show: show };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — the reverting call (BSP 4.04, 4.54)
   *
   * Two customers on one party line. There is only one line, so the office
   * cannot join two of them; the talking connection is "the customer line and
   * a reverting trunk". What follows is the protocol as the practice gives it,
   * cadence and all, and it is worth noting that it requires the caller to
   * understand and act on a ringing pattern.
   * ------------------------------------------------------------------ */

  var STEPS = [
    { label: 'Idle', a: 'on hook', b: 'on hook', heard: '',
      text: 'Two customers, one pair of wires. Party A is about to call party B, who ' +
            'is on the same line.' },
    { label: 'A dials', a: 'off hook, dialling', b: 'on hook', heard: '',
      text: 'Party A lifts the receiver, gets dial tone from an originating register ' +
            'and dials party B\u2019s number. The marker recognises a call to the same ' +
            'line and picks a reverting trunk instead of an intraoffice one.' },
    { label: 'Busy signal', a: 'hears busy', b: 'on hook', heard: 'busy',
      text: 'And now the part nobody expects. The trunk returns a busy signal to the ' +
            'calling customer. Not an error \u2014 an instruction.' },
    { label: 'A hangs up', a: 'on hook', b: 'on hook', heard: '',
      text: 'The calling customer hangs up, which is what the busy signal was for. The ' +
            'line is now free for the trunk to ring, and the trunk is holding the call.' },
    { label: 'Both ring', a: 'ringing 1/2s on, 2 1/2s off', b: 'ringing normally', heard: 'ring',
      text: 'The trunk rings the called party normally and rings the calling party with ' +
            'a distinct reverting signal: half a second on, two and a half seconds off. ' +
            'Two phones on one line, ringing differently, so each person knows which of ' +
            'them is being summoned and which is being reminded.' },
    { label: 'B answers', a: 'still ringing', b: 'off hook', heard: 'ring',
      text: 'The called customer answers and the ringing is tripped \u2014 which, the ' +
            'practice says, "notifies the calling party to lift the receiver".' },
    { label: 'Talking', a: 'off hook', b: 'off hook', heard: 'talk',
      text: 'Party A picks up again and the two of them talk, over their own line and ' +
            'through the reverting trunk. One line, one trunk, one channel, and a ' +
            'protocol whose final step is carried out by a human being who knows what ' +
            'the silence means.' }
  ];

  function revertingView(mount) {
    var VW = 900, VH = 236;
    var PH = { w: 150, h: 64 };
    var AX = 60, BX = 60, TX = 620;
    var AY = 44, BY = 142;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A reverting call between two customers on the same party line'
    });

    // the single customer line, which both telephones hang off
    var spineX = AX + PH.w + 60;
    root.appendChild(svg('path', {
      d: 'M' + (AX + PH.w) + ' ' + (AY + PH.h / 2) + ' H' + spineX +
         ' V' + (BY + PH.h / 2) + ' H' + (BX + PH.w),
      fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1.6
    }));
    root.appendChild(svg('path', {
      d: 'M' + spineX + ' ' + ((AY + BY) / 2 + PH.h / 2) + ' H' + TX,
      fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1.6
    }));
    root.appendChild(svg('text', {
      x: spineX + 10, y: (AY + BY) / 2 + PH.h / 2 - 8, 'font-size': 8,
      text: 'ONE CUSTOMER LINE'
    }));

    function phone(x, y, title) {
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: x, y: y, width: PH.w, height: PH.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.2
      }));
      g.appendChild(svg('text', {
        x: x + 12, y: y + 22, class: 'lbl-b', 'font-size': 10, text: title
      }));
      var state = svg('text', { x: x + 12, y: y + 40, 'font-size': 8.5, text: '' });
      var tone = svg('text', {
        x: x + 12, y: y + 54, 'font-size': 8, class: 'lbl', text: ''
      });
      g.appendChild(state);
      g.appendChild(tone);
      root.appendChild(g);
      return { node: g, state: state, tone: tone };
    }

    var pa = phone(AX, AY, 'PARTY A');
    var pb = phone(BX, BY, 'PARTY B');

    var trunk = svg('g', null);
    trunk.appendChild(svg('rect', {
      x: TX, y: (AY + BY) / 2 - 4, width: 210, height: 72, rx: 2,
      fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.4
    }));
    trunk.appendChild(svg('text', {
      x: TX + 14, y: (AY + BY) / 2 + 18, class: 'lbl-b', 'font-size': 10,
      text: 'REVERTING TRUNK'
    }));
    var trunkState = svg('text', {
      x: TX + 14, y: (AY + BY) / 2 + 36, 'font-size': 8.5, text: ''
    });
    trunk.appendChild(trunkState);
    trunk.appendChild(svg('text', {
      x: TX + 14, y: (AY + BY) / 2 + 52, 'font-size': 7.5,
      text: 'ONE TRUNK LINK FRAME APPEARANCE'
    }));
    root.appendChild(trunk);

    var step = 0, blink = 0;

    function render() {
      var s = STEPS[step];
      pa.state.textContent = s.a;
      pb.state.textContent = s.b;
      trunkState.textContent = step === 0 ? 'idle'
        : (step >= 6 ? 'bridging the call' : 'holding the call');

      // The caller's reverting cadence is half a second on, two and a half off;
      // the called party rings normally. Blink drives both.
      var aRinging = s.a.indexOf('ringing') === 0;
      var bRinging = s.b.indexOf('ringing') === 0;
      var aOn = aRinging && (blink % 3000) < 500;
      var bOn = bRinging && (blink % 2000) < 1000;

      pa.tone.textContent = aOn ? '\u25CF RING' : (s.heard === 'busy' ? 'BUSY SIGNAL' : '');
      pb.tone.textContent = bOn ? '\u25CF RING' : '';
      pa.tone.style.fill = aOn ? 'var(--signal)' : '';
      pb.tone.style.fill = bOn ? 'var(--signal)' : '';

      [[pa, s.a], [pb, s.b]].forEach(function (pair) {
        var lit = pair[1] !== 'on hook';
        var rect = pair[0].node.querySelector('rect');
        rect.style.stroke = lit ? 'var(--signal)' : 'var(--rule)';
        rect.style.fill = lit ? 'var(--signal-wash)' : 'var(--paper-2)';
      });
      var tr = trunk.querySelector('rect');
      tr.style.stroke = step === 0 ? 'var(--rule)' : 'var(--signal)';
      tr.style.fill = step === 0 ? 'var(--paper-2)' : 'var(--signal-wash)';
    }

    var tick = d.ticker(mount, function (dt) {
      blink += dt;
      render();
    });

    d.mount(mount, root);
    render();
    if (tick && tick.start) tick.start();

    return {
      steps: STEPS,
      go: function (i) {
        step = Math.max(0, Math.min(STEPS.length - 1, i));
        blink = 0;
        render();
        return STEPS[step];
      },
      get step() { return step; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.trunkAppearances = trunkAppearances;
  XB.ui.revertingView = revertingView;
})(window.XB = window.XB || {});
