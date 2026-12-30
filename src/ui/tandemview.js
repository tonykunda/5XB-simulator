/*
 * Tandem and toll center switching, from BSP 958-110-100 4.128-4.147
 * (Figs 32, 33).
 *
 * 4.128: it is not economical to have direct trunks between all central
 * offices, so some offices become intermediate switching points. A No. 5
 * crossbar does that "in addition to its regular functions", and 4.129 says
 * exactly what that costs in wiring:
 *
 *   "To permit this dual use, it is necessary to provide such trunks with both
 *    trunk link and line link frame appearances ... The trunk link frame
 *    appearance is used when a call coming in on a tandem trunk terminates in
 *    the No. 5 crossbar office. When the incoming call is to be switched to a
 *    connecting office through the No. 5 crossbar office, the line link frame
 *    appearance is used."
 *
 * One trunk, two front doors, and which one the marker uses is the whole
 * difference between "you have arrived" and "keep going".
 *
 * The two flows are deliberately drawn on one figure in the practice, sharing
 * one set of connection numbers -- which is why the through path runs
 * 1,2,3,4,5,6,7 and the terminating path runs 1,2,4,5,6,8. The gaps are real
 * and this drawing keeps them.
 *
 * They differ in exactly two places. Which appearance of the trunk is used,
 * and what gets handed to the number group: on a through call the trunk's own
 * arbitrary 3-digit trunk number (4.131), on a terminating call the called
 * directory number. Same frame answering both -- and 4.131 notes the trunk
 * numbers may live "either in a separate trunk number group frame or in a
 * customer number group frame", so sometimes literally the same frame.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  var VW = 960, VH = 412;
  var TRUNK = { x: 26, y: 162, w: 142, h: 92 };
  var APP = {
    llf: { x: 186, y: 158, w: 158, h: 42, t: 'LINE LINK APPEARANCE' },
    tlf: { x: 186, y: 216, w: 158, h: 42, t: 'TRUNK LINK APPEARANCE' }
  };
  var REG = { x: 392, y: 54, w: 168, h: 52 };
  var MK = { x: 392, y: 310, w: 168, h: 52 };
  var NG = { x: 606, y: 310, w: 168, h: 52 };
  var SND = { x: 606, y: 54, w: 168, h: 52 };
  var DEST = { x: 812, y: 162, w: 126, h: 92 };

  var FLOWS = {
    through: {
      btn: 'THROUGH',
      dest: 'CONNECTING OFFICE', destSub: 'office Z',
      use: 'llf',
      head: 'Switched through to a connecting office',
      steps: [
        { n: 1, on: ['trunk', 'llf', 'reg'], arcs: ['t-reg'],
          name: 'Into an incoming register',
          text: 'The incoming tandem trunk takes an incoming register through an incoming ' +
                'register link, and hands over four things: the called directory number, ' +
                'the trunk link frame number, the trunk number, and the class mark. The ' +
                'trunk link frame number goes along for the ride and is not used, because ' +
                'this call is not stopping here.' },
        { n: 2, on: ['trunk', 'llf', 'reg', 'mk'], arcs: ['t-reg', 'reg-mk'],
          name: 'The marker reads the office code',
          text: 'The register seizes a marker through an incoming register marker ' +
                'connector. From the called office code the marker works out that a tandem ' +
                'job is needed, because the call is going somewhere else.' },
        { n: 3, on: ['trunk', 'llf', 'reg', 'mk', 'snd'], arcs: ['t-reg', 'reg-mk', 'mk-snd'],
          name: 'An outgoing sender',
          text: 'The marker seizes an outgoing sender through an outgoing sender connector. ' +
                'Something has to pulse the number onward to office Z, in whatever ' +
                'language office Z speaks.' },
        { n: 4, on: ['trunk', 'llf', 'reg', 'mk', 'snd', 'dest'],
          arcs: ['t-reg', 'reg-mk', 'mk-snd', 'mk-dest'],
          name: 'An outgoing trunk',
          text: 'The marker engages an outgoing trunk on an idle trunk link frame and joins ' +
                'the sender to it with a sender link. The outward half of the call now ' +
                'exists.' },
        { n: 5, on: ['trunk', 'llf', 'reg', 'mk', 'snd', 'dest', 'ng'],
          arcs: ['t-reg', 'reg-mk', 'mk-snd', 'mk-dest', 'mk-ng'],
          name: 'Where does this trunk live?',
          text: 'Here is the odd and lovely part. The marker takes the trunk number, an ' +
                'arbitrary three digits between 000 and 999, and asks the number group ' +
                'where it lives. A trunk gets looked up exactly as a person does.' },
        { n: 6, on: ['trunk', 'llf', 'reg', 'mk', 'snd', 'dest', 'ng'],
          arcs: ['t-reg', 'reg-mk', 'mk-snd', 'mk-dest', 'mk-ng', 'mk-llf'],
          name: 'Seize that line link frame',
          text: 'The number group hands back the line link frame location of the incoming ' +
                'tandem trunk, and the marker seizes that frame through a line link ' +
                'connector. The trunk is being treated as a line, which is what its line ' +
                'link appearance is for.' },
        { n: 7, on: ['trunk', 'llf', 'dest'],
          arcs: ['path'],
          name: 'A channel, and then let go',
          text: 'The marker builds a channel between the incoming tandem trunk and the ' +
                'outgoing trunk, releases the register and itself, and leaves the incoming ' +
                'tandem trunk in control of supervision. The office has made an ' +
                'introduction and walked away.' }
      ]
    },
    terminating: {
      btn: 'TERMINATING',
      dest: 'CALLED LINE', destSub: 'in this office',
      use: 'tlf',
      head: 'Terminating here, like any other incoming call',
      steps: [
        { n: 1, on: ['trunk', 'tlf', 'reg'], arcs: ['t-reg'],
          name: 'Into an incoming register',
          text: 'Same first move, shorter message. The trunk passes the called number and ' +
                'the trunk link frame number. The called number runs to five, six or seven ' +
                'digits and no further, because a No. 5 crossbar office has no party ' +
                'letters.' },
        { n: 2, on: ['trunk', 'tlf', 'reg', 'mk'], arcs: ['t-reg', 'reg-mk'],
          name: 'The marker is told',
          text: 'The register seizes a marker through an incoming register marker connector ' +
                'and passes everything across. The practice is blunt about what happens ' +
                'next: this is treated in the same manner as a call coming in on a ' +
                'nontandem trunk.' },
        { n: 4, on: ['trunk', 'tlf', 'reg', 'mk'], arcs: ['t-reg', 'reg-mk', 'mk-tlf'],
          name: 'Seize the trunk link frame',
          text: 'No sender, so no step 3. The marker goes straight to the trunk link frame ' +
                'where this trunk appears. Same trunk as before, through its other door.' },
        { n: 5, on: ['trunk', 'tlf', 'reg', 'mk', 'ng'],
          arcs: ['t-reg', 'reg-mk', 'mk-tlf', 'mk-ng'],
          name: 'Where does this number live?',
          text: 'The marker seizes the number group. Same connector as the tandem job, same ' +
                'frame, different question: not where is trunk 437, but where is ' +
                '634-2096.' },
        { n: 6, on: ['trunk', 'tlf', 'reg', 'mk', 'ng', 'dest'],
          arcs: ['t-reg', 'reg-mk', 'mk-tlf', 'mk-ng', 'mk-dest'],
          name: 'Seize the called line\u2019s frame',
          text: 'From the number group the marker gets the line link location of the called ' +
                'number and seizes the proper line link frame. The answer has the same ' +
                'shape as the tandem answer: an equipment location.' },
        { n: 8, on: ['trunk', 'tlf', 'dest'],
          arcs: ['path'],
          name: 'Channel, ringing, release',
          text: 'The marker builds a channel between the incoming tandem trunk and the ' +
                'called line, sets the proper ringing in the ringing selection switch, ' +
                'releases its linkage and itself, and leaves the trunk in control of the ' +
                'call. Step 7 belonged to the other path.' }
      ]
    }
  };

  function tandemFlow(mount, opts) {
    opts = opts || {};
    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A tandem trunk switched through the office, and the same trunk terminating in it'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var mode = 'through', step = 0;

    function box(b, title, sub, on, strong) {
      layer.appendChild(svg('rect', {
        x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
        fill: on ? 'var(--signal-wash)' : 'var(--paper-2)',
        stroke: on ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': on ? (strong ? 2.4 : 2) : 1.1, opacity: on ? 1 : 0.4
      }));
      layer.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + (sub ? b.h / 2 - 2 : b.h / 2 + 3),
        'text-anchor': 'middle', class: 'lbl-b', 'font-size': 8,
        text: title, opacity: on ? 1 : 0.4
      }));
      if (sub) layer.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + b.h / 2 + 12, 'text-anchor': 'middle',
        'font-size': 6.8, text: sub, opacity: on ? 1 : 0.4
      }));
    }

    // an arrow with the practice's own connection number on it
    function arc(path, live, badge, bx, by) {
      layer.appendChild(svg('path', {
        d: path, fill: 'none',
        stroke: live ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': live ? 2.2 : 1, opacity: live ? 1 : 0.3
      }));
      if (live && badge != null) {
        layer.appendChild(svg('circle', {
          cx: bx, cy: by, r: 8.5, fill: 'var(--paper)',
          stroke: 'var(--signal)', 'stroke-width': 1.6
        }));
        var tn = svg('text', {
          x: bx, y: by + 3, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 8, text: String(badge)
        });
        tn.style.fill = 'var(--signal)';
        layer.appendChild(tn);
      }
    }

    function render() {
      var f = FLOWS[mode], s = f.steps[step];
      var on = function (k) { return s.on.indexOf(k) >= 0; };
      var has = function (k) { return s.arcs.indexOf(k) >= 0; };
      d.clear(layer);

      var A = APP[f.use], other = APP[f.use === 'llf' ? 'tlf' : 'llf'];

      // the connections, drawn under the boxes
      arc('M' + (A.x + A.w) + ' ' + (A.y + A.h / 2) + ' H' + (REG.x - 20) +
          ' V' + (REG.y + REG.h / 2) + ' H' + REG.x, has('t-reg'), 1, 372, 92);
      arc('M' + (REG.x + 40) + ' ' + (REG.y + REG.h) + ' V' + MK.y,
          has('reg-mk'), 2, REG.x + 40, 208);
      arc('M' + (MK.x + MK.w) + ' ' + (MK.y + 14) + ' H' + (SND.x + 40) + ' V' + (SND.y + SND.h),
          has('mk-snd'), 3, SND.x + 40, 208);
      arc('M' + (MK.x + MK.w) + ' ' + (MK.y + MK.h / 2) + ' H' + NG.x,
          has('mk-ng'), 5, (MK.x + MK.w + NG.x) / 2, MK.y + MK.h / 2 - 16);
      arc('M' + (MK.x + MK.w - 30) + ' ' + (MK.y + MK.h) + ' V 380 H' + (DEST.x + 30) +
          ' V' + (DEST.y + DEST.h),
          has('mk-dest'), mode === 'through' ? 4 : 6, DEST.x + 30, 330);
      arc('M' + MK.x + ' ' + (MK.y + MK.h / 2) + ' H' + (A.x + 30) + ' V' + (A.y + A.h),
          has('mk-llf') || has('mk-tlf'), mode === 'through' ? 6 : 4, A.x + 30, 296);
      // the finished connection
      if (has('path')) {
        arc('M' + (TRUNK.x + TRUNK.w / 2) + ' ' + TRUNK.y + ' V 128 H' +
            (DEST.x + DEST.w / 2) + ' V' + DEST.y,
            true, s.n, (TRUNK.x + DEST.x) / 2 + 60, 128);
      }

      box(TRUNK, 'INCOMING', 'TANDEM TRUNK', on('trunk'), true);
      box(A, A.t, '', on(f.use), true);
      box(other, other.t, 'not used here', false);
      box(REG, 'INCOMING REGISTER', '', on('reg'));
      box(MK, 'MARKER', '', on('mk'));
      box(NG, 'NUMBER GROUP', mode === 'through' ? 'the trunk number' : 'the called number',
          on('ng'));
      box(SND, 'OUTGOING SENDER', '', on('snd'));
      box(DEST, f.dest, f.destSub, on('dest'), true);

      layer.appendChild(svg('text', {
        x: 26, y: 26, class: 'lbl-b', 'font-size': 9, text: f.head.toUpperCase()
      }));
      layer.appendChild(svg('text', {
        x: VW / 2, y: VH - 8, 'text-anchor': 'middle', 'font-size': 7.5,
        text: 'CONNECTION ' + s.n + ' \u00B7 ' + s.name.toUpperCase()
      }));

      if (opts.onStep) opts.onStep(s, step, f.steps.length, mode);
    }

    d.mount(mount, root);
    render();
    return {
      flows: FLOWS,
      get steps() { return FLOWS[mode].steps; },
      go: function (i) {
        var n = FLOWS[mode].steps.length;
        step = Math.max(0, Math.min(n - 1, i)); render();
      },
      setMode: function (k) { if (FLOWS[k]) { mode = k; step = 0; render(); } },
      get mode() { return mode; },
      get idx() { return step; }
    };
  }

  /* ------------------------------------------------------------------ *
   * The number group, asked two different questions
   * ------------------------------------------------------------------ */

  var ASKS = {
    trunk: {
      btn: 'A TRUNK', q: 'WHERE DOES TRUNK 437 LIVE?',
      asked: 'on a call being switched through',
      a: 'LINE LINK FRAME 2 \u00B7 THE INCOMING TANDEM TRUNK',
      frame: 'TRUNK NUMBER GROUP',
      text: 'On a tandem job the marker hands over the trunk number: an arbitrary three ' +
            'digits, 000 to 999, assigned to a trunk for no other reason than to make it ' +
            'findable. What comes back is the line link frame location of the incoming ' +
            'trunk itself.'
    },
    line: {
      btn: 'A PERSON', q: 'WHERE DOES 634-2096 LIVE?',
      asked: 'on a call terminating here',
      a: 'LINE LINK FRAME 1 \u00B7 THE CALLED CUSTOMER',
      frame: 'CUSTOMER NUMBER GROUP',
      text: 'On a terminating call the marker hands over the called directory number and ' +
            'gets back the line link location of the customer. Same connector, same kind ' +
            'of answer, and the marker does the same thing with it.'
    }
  };

  function twoQuestions(mount, opts) {
    opts = opts || {};
    var W = 960, H = 258;
    var M = { x: 34, y: 92, w: 164, h: 76 };
    var C = { x: 300, y: 92, w: 170, h: 76 };
    var F = { x: 586, y: 92, w: 340, h: 76 };

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'The number group asked for a trunk location and for a customer location'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var who = 'trunk';

    function render() {
      var a = ASKS[who];
      d.clear(layer);

      [[M, 'MARKER', a.asked, false], [C, 'NUMBER GROUP', 'CONNECTOR', false],
       [F, a.frame, 'cross-connections, by hand', true]].forEach(function (p) {
        var b = p[0];
        layer.appendChild(svg('rect', {
          x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
          fill: p[3] ? 'var(--signal-wash)' : 'var(--paper-2)',
          stroke: p[3] ? 'var(--signal)' : 'var(--rule)', 'stroke-width': p[3] ? 2.2 : 1.2
        }));
        layer.appendChild(svg('text', {
          x: b.x + b.w / 2, y: b.y + 32, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 9, text: p[1]
        }));
        layer.appendChild(svg('text', {
          x: b.x + b.w / 2, y: b.y + 48, 'text-anchor': 'middle', 'font-size': 7, text: p[2]
        }));
      });

      [[M.y + 26, M.x + M.w, C.x, 1], [M.y + 26, C.x + C.w, F.x, 1],
       [M.y + 56, C.x, M.x + M.w, -1], [M.y + 56, F.x, C.x + C.w, -1]].forEach(function (g) {
        var y = g[0], x1 = g[1], x2 = g[2], dir = g[3];
        layer.appendChild(svg('path', {
          d: 'M' + x1 + ' ' + y + ' H' + x2, stroke: 'var(--signal)', 'stroke-width': 2
        }));
        layer.appendChild(svg('path', {
          d: 'M' + (x2 - 8 * dir) + ' ' + (y - 4) + ' L' + x2 + ' ' + y +
             ' L' + (x2 - 8 * dir) + ' ' + (y + 4) + ' Z', fill: 'var(--signal)'
        }));
      });

      layer.appendChild(svg('text', {
        x: W / 2, y: M.y - 18, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 9, text: a.q
      }));
      layer.appendChild(svg('text', {
        x: W / 2, y: M.y + M.h + 26, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 8.5, text: '\u2190 ' + a.a
      }));
      layer.appendChild(svg('text', {
        x: W / 2, y: H - 12, 'text-anchor': 'middle', 'font-size': 7.5,
        text: 'A SEPARATE FRAME IF THERE ARE TOO MANY TRUNK NUMBERS, OTHERWISE THE ' +
              'CUSTOMERS\u2019 OWN'
      }));

      if (opts.onPick) opts.onPick(a, who);
    }

    d.mount(mount, root);
    render();
    return {
      set: function (k) { if (ASKS[k]) { who = k; render(); } },
      get who() { return who; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.tandemFlow = tandemFlow;
  XB.ui.twoQuestions = twoQuestions;
})(window.XB = window.XB || {});
