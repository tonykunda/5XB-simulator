/*
 * The toll and DSA switchboard, from BSP 958-110-100 4.65-4.76 and
 * 4.110-4.125 (Figs 28-31).
 *
 * Two directions across the same boundary.
 *
 * Inward: the machine's last resort is a person. Alongside the ordinary
 * operator work -- assistance, long distance, coin and person-to-person calls,
 * complaints about numbers "continuously busy or unanswered" (4.116) -- the
 * switchboard also catches the switch's own failures. 4.112: "Permanent
 * signal, partial dial, and vacant code calls may appear at the switchboard
 * according to the practice in individual offices." Somebody left a receiver
 * off the hook, somebody stopped dialling halfway, somebody dialled a code
 * that is not in use, and the end of that story is a human being.
 *
 * Outward: pulse conversion (4.123-4.125). The operator keys MF and only MF,
 * whatever the distant office speaks, and the crossbar office translates:
 *
 *   4.124  "Pulse conversion is the action of converting MF pulsing, received
 *           from a switchboard position, to the type of pulsing required by
 *           the office to which the call is completed ... either dial or
 *           revertive pulses, whichever are required by the connecting office."
 *
 * The trunk first behaves as an incoming trunk and takes an MF incoming
 * register; the marker reads the trunk class mark, sees a pulse conversion
 * job, and hands the digits to an outgoing sender of the right type (4.125).
 * The office is being used as a protocol converter, and the point of it is
 * 4.124(c): "The switchboard sender for converting pulses to the proper type
 * is eliminated." Borrow the machine's senders instead of buying your own.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — what arrives in front of an operator
   * ------------------------------------------------------------------ */

  var LAMPS = [
    { btn: 'ASSISTANCE', label: 'ASSISTANCE', sub: 'dialled 0',
      failure: false,
      text: 'A customer who wants an operator dials the long distance code, or 0, and ' +
            'is routed to a combined toll and DSA operator. This is the lamp everybody ' +
            'knows about.' },
    { btn: 'TICKET', label: 'COIN AND TICKET', sub: 'person to person',
      failure: false,
      text: 'Calls the customer cannot complete alone: coin calls, person-to-person ' +
            'calls, anything requiring a ticket. The practice lists completing these as ' +
            'one of the two named duties of the operator.' },
    { btn: 'COMPLAINT', label: 'COMPLAINT', sub: 'busy or no answer',
      failure: false,
      text: 'The other named duty: to check complaints about called numbers which are ' +
            'continuously busy or unanswered. Somebody has rung their sister for three ' +
            'days and wants a person to go and look.' },
    { btn: 'PERMANENT', label: 'PERMANENT SIGNAL', sub: 'nothing dialled',
      failure: true,
      text: 'Dial tone went out and nothing came back. The practice is even-handed ' +
            'about the cause: it may result from faulty handling of the station ' +
            'equipment, or from trouble conditions in the telephone plant. A receiver ' +
            'knocked off the hook, or a fault in the cable, and the office cannot tell ' +
            'which.' },
    { btn: 'PARTIAL', label: 'PARTIAL DIAL', sub: 'stopped halfway',
      failure: true,
      text: 'Dialling started and then stopped. When no digit arrives within the ' +
            'interval, the originating register refers the call to a marker as a ' +
            'partial dial, and the marker can send it either to a tone trunk or to an ' +
            'outgoing trunk terminating before an announcement or an operator.' },
    { btn: 'VACANT', label: 'VACANT CODE', sub: 'code not in use',
      failure: true,
      text: 'A code not in current use. With pretranslation the register spots it ' +
            'early; without, it waits for the whole number or the partial dial timeout ' +
            'before engaging a marker, and the marker recognises the vacant code and ' +
            'routes the call to an operator, a tone trunk or an announcement.' },
    { btn: 'SERVICE', label: 'SERVICE CODES', sub: 'often elsewhere',
      failure: false,
      text: 'Some service code calls arrive here and some do not. The practice says ' +
            'plainly that they may instead be answered by an information operator, a ' +
            'repair clerk, and so on, which is a reminder that the switchboard was one ' +
            'desk among several.' }
  ];

  function switchboardView(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 282;
    var FACE = { x: 34, y: 48, w: 892, h: 158 };
    var N = LAMPS.length;
    var STEP = FACE.w / N;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A switchboard lamp field showing the kinds of call that reach an operator'
    });
    var layer = svg('g', null);
    root.appendChild(layer);

    var key = 0;
    var blink = 0;

    function render() {
      d.clear(layer);

      layer.appendChild(svg('rect', {
        x: FACE.x, y: FACE.y, width: FACE.w, height: FACE.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.2
      }));
      layer.appendChild(svg('text', {
        x: FACE.x + 10, y: FACE.y - 10, class: 'lbl-b', 'font-size': 9,
        text: 'COMBINED TOLL AND DSA SWITCHBOARD \u00B7 ONE POSITION'
      }));

      LAMPS.forEach(function (L, i) {
        var cx = FACE.x + STEP * (i + 0.5);
        var on = i === key;
        // every incoming trunk has a lamp appearance before an operator
        var glow = on && (blink % 1400) < 900;
        layer.appendChild(svg('circle', {
          cx: cx, cy: FACE.y + 34, r: 11,
          fill: glow ? 'var(--signal)' : 'var(--paper)',
          stroke: on ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': on ? 2.2 : 1
        }));
        // the jack under it
        layer.appendChild(svg('circle', {
          cx: cx, cy: FACE.y + 62, r: 6,
          fill: 'var(--paper-3)', stroke: 'var(--rule)', 'stroke-width': 1
        }));
        var t1 = svg('text', {
          x: cx, y: FACE.y + 92, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 7.5, text: L.label
        });
        if (on) t1.style.fill = 'var(--signal)';
        layer.appendChild(t1);
        layer.appendChild(svg('text', {
          x: cx, y: FACE.y + 103, 'text-anchor': 'middle', 'font-size': 7,
          text: L.sub
        }));
      });

      // the three the office could not finish by itself
      var f0 = -1, f1 = -1;
      LAMPS.forEach(function (L, i) {
        if (L.failure) { if (f0 < 0) f0 = i; f1 = i; }
      });
      var bx1 = FACE.x + STEP * f0 + 8, bx2 = FACE.x + STEP * (f1 + 1) - 8;
      var by = FACE.y + FACE.h + 6;
      layer.appendChild(svg('path', {
        d: 'M' + bx1 + ' ' + by + ' V' + (by + 7) + ' H' + bx2 + ' V' + by,
        fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1
      }));
      layer.appendChild(svg('text', {
        x: (bx1 + bx2) / 2, y: by + 22, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 8, text: 'THE OFFICE COULD NOT FINISH THESE BY ITSELF'
      }));
      layer.appendChild(svg('text', {
        x: (bx1 + bx2) / 2, y: by + 33, 'text-anchor': 'middle', 'font-size': 7.5,
        text: 'and whether they come here at all is up to the individual office'
      }));

      if (opts.onPick) opts.onPick(LAMPS[key], key, LAMPS.length);
    }

    d.mount(mount, root);
    var tick = d.ticker(root, function (dt) { blink += dt; render(); });
    tick.start();
    render();

    return {
      lamps: LAMPS,
      go: function (i) { key = Math.max(0, Math.min(N - 1, i)); render(); },
      get idx() { return key; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — pulse conversion
   * ------------------------------------------------------------------ */

  var FAR = {
    dp: { btn: 'DIAL PULSE', out: 'DIAL PULSE SENDER', wave: 'dp',
          note: 'the connecting office receives only dial pulsing' },
    rp: { btn: 'REVERTIVE', out: 'REVERTIVE PULSE SENDER', wave: 'rp',
          note: 'the connecting office receives only revertive pulsing' }
  };

  var CONV = [
    { name: 'The operator keys MF', on: ['op', 'trunk'],
      text: 'The operator plugs into a trunk arranged for pulse conversion and keys the ' +
            'called number. Multifrequency, every time, whatever is at the far end. ' +
            'This is the only thing the operator ever does differently, which is to say ' +
            'nothing.' },
    { name: 'The trunk acts as an incoming trunk', on: ['op', 'trunk', 'reg'],
      text: 'The trunk first operates as an incoming trunk, seizing an MF incoming ' +
            'register through an incoming register link and passing the pulses to it. ' +
            'A call originating inside the building is being treated as one arriving ' +
            'from outside it.' },
    { name: 'The marker reads the class mark', on: ['op', 'trunk', 'reg', 'marker'],
      text: 'The register seizes a marker through an incoming register marker ' +
            'connector. From the trunk class mark, the marker determines that this is a ' +
            'pulse conversion job. The trunk itself is carrying the instruction.' },
    { name: 'Digits to the proper sender', on: ['op', 'trunk', 'reg', 'marker', 'send'],
      text: 'The marker seizes a sender of whatever type the far office needs and ' +
            'transmits the called numerals to it through an outgoing sender connector. ' +
            'Dial pulse or revertive: the choice is made here, and nowhere near the ' +
            'operator.' },
    { name: 'Out to the connecting office', on: ['op', 'trunk', 'reg', 'marker', 'send', 'far'],
      text: 'The sender connects through a sender link back to the trunk and pulses the ' +
            'number out in the form the distant office understands. No junctors were ' +
            'used, and the switchboard did not need a sender of its own.' }
  ];

  function pulseConvView(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 252;
    var ROW = { y: 112, h: 66 };
    var BOX = [
      { key: 'op', x: 20, w: 142, t: 'OPERATOR', s: 'keyset \u00B7 MF' },
      { key: 'trunk', x: 180, w: 162, t: 'CONVERSION TRUNK', s: 'acts as incoming' },
      { key: 'reg', x: 360, w: 150, t: 'MF INCOMING REG', s: 'takes the digits' },
      { key: 'marker', x: 528, w: 150, t: 'MARKER', s: 'reads the class mark' },
      { key: 'send', x: 696, w: 150, t: 'OUTGOING SENDER', s: '' },
      { key: 'far', x: 858, w: 90, t: 'CONNECTING', s: 'OFFICE' }
    ];

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'MF from an operator converted to the pulsing the distant office needs'
    });
    var layer = svg('g', null);
    root.appendChild(layer);

    var idx = 0, far = 'dp', phase = 0;

    // A short run of whatever signalling the stage speaks.
    function wave(x, w, y, kind) {
      var dsc = [], i;
      if (kind === 'mf') {
        // two tones together, drawn as two interfering sines
        for (i = 0; i <= w; i += 2) {
          var v = Math.sin((i / w) * 20 + phase) * 4 + Math.sin((i / w) * 31 + phase) * 4;
          dsc.push((i ? 'L' : 'M') + (x + i) + ' ' + (y + v));
        }
      } else if (kind === 'dp') {
        var n = 5, per = w / n;
        dsc.push('M' + x + ' ' + (y + 7));
        for (i = 0; i < n; i++) {
          var s = x + i * per;
          dsc.push('L' + s + ' ' + (y + 7), 'L' + s + ' ' + (y - 7),
                   'L' + (s + per * 0.4) + ' ' + (y - 7),
                   'L' + (s + per * 0.4) + ' ' + (y + 7));
        }
        dsc.push('L' + (x + w) + ' ' + (y + 7));
      } else {
        // revertive: pulses come back from the far end and are counted
        var m = 7, p2 = w / m;
        dsc.push('M' + (x + w) + ' ' + (y + 7));
        for (i = 0; i < m; i++) {
          var s2 = x + w - i * p2;
          dsc.push('L' + s2 + ' ' + (y + 7), 'L' + s2 + ' ' + (y - 7),
                   'L' + (s2 - p2 * 0.45) + ' ' + (y - 7),
                   'L' + (s2 - p2 * 0.45) + ' ' + (y + 7));
        }
        dsc.push('L' + x + ' ' + (y + 7));
      }
      return dsc.join(' ');
    }

    function render() {
      var s = CONV[idx], f = FAR[far];
      d.clear(layer);

      BOX.forEach(function (b, i) {
        var on = s.on.indexOf(b.key) >= 0;
        var title = b.key === 'send' ? f.out : b.t;
        var sub = b.key === 'send' ? '' : b.s;
        layer.appendChild(svg('rect', {
          x: b.x, y: ROW.y, width: b.w, height: ROW.h, rx: 2,
          fill: on ? 'var(--signal-wash)' : 'var(--paper-2)',
          stroke: on ? 'var(--signal)' : 'var(--rule)', 'stroke-width': on ? 2 : 1.1,
          opacity: on ? 1 : 0.45
        }));
        layer.appendChild(svg('text', {
          x: b.x + b.w / 2, y: ROW.y + 26, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': b.key === 'far' ? 8 : 8.5, text: title,
          opacity: on ? 1 : 0.45
        }));
        if (sub) layer.appendChild(svg('text', {
          x: b.x + b.w / 2, y: ROW.y + 42, 'text-anchor': 'middle', 'font-size': 7,
          text: sub, opacity: on ? 1 : 0.45
        }));
        if (i < BOX.length - 1) {
          var nx = BOX[i + 1];
          var linked = on && s.on.indexOf(nx.key) >= 0;
          layer.appendChild(svg('path', {
            d: 'M' + (b.x + b.w) + ' ' + (ROW.y + ROW.h / 2) + ' H' + nx.x,
            stroke: linked ? 'var(--signal)' : 'var(--rule)',
            'stroke-width': linked ? 2.2 : 1, fill: 'none',
            opacity: linked ? 1 : 0.4
          }));
        }
      });

      // what is on the wire at each end: the same every time on the left,
      // whatever the far office needs on the right
      layer.appendChild(svg('text', {
        x: 20, y: 56, class: 'lbl-b', 'font-size': 9, text: 'ALWAYS MF, FROM THE KEYSET'
      }));
      layer.appendChild(svg('path', {
        d: wave(20, 300, 82, 'mf'), fill: 'none',
        stroke: 'var(--signal)', 'stroke-width': 1.8
      }));

      var outShown = s.on.indexOf('far') >= 0;
      layer.appendChild(svg('text', {
        x: 940, y: 56, 'text-anchor': 'end', class: 'lbl-b', 'font-size': 9,
        text: f.btn + ', BECAUSE THAT IS WHAT THE FAR OFFICE TAKES'
      }));
      layer.appendChild(svg('path', {
        d: wave(640, 300, 82, f.wave), fill: 'none',
        stroke: outShown ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': outShown ? 1.8 : 1.1,
        opacity: outShown ? 1 : 0.4
      }));

      layer.appendChild(svg('text', {
        x: VW / 2, y: VH - 12, 'text-anchor': 'middle', 'font-size': 7.5,
        text: 'NO JUNCTORS ARE USED IN THE CONNECTION, AND THE SWITCHBOARD NEEDS NO ' +
              'SENDER OF ITS OWN'
      }));

      if (opts.onStep) opts.onStep(s, idx, CONV.length, far);
    }

    d.mount(mount, root);
    var tick = d.ticker(root, function (dt) { phase += dt / 220; render(); });
    tick.start();
    render();

    return {
      steps: CONV,
      go: function (i) { idx = Math.max(0, Math.min(CONV.length - 1, i)); render(); },
      setFar: function (k) { far = k; render(); },
      get idx() { return idx; },
      get far() { return far; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.switchboardView = switchboardView;
  XB.ui.pulseConvView = pulseConvView;
})(window.XB = window.XB || {});
