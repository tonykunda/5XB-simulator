/*
 * What an outgoing sender actually says, and in which language.
 *
 * A No. 5 crossbar office had to place calls into whatever was on the other
 * end of the trunk, and in the 1960s that meant panel offices, step-by-step
 * offices, older crossbar, and other No. 5s. So the office kept five kinds of
 * outgoing sender (BSP 3.2x):
 *
 *   "...five different types of outgoing senders are provided in a No. 5
 *    crossbar office as follows: (a) Dial pulse (DP) (b) Multifrequency (MF)
 *    (c) Revertive pulse (RP) (d) Panel call indicator (PCI) (e) Frequency
 *    shift pulsing (FSP)."
 *
 * The marker picks the one the distant office understands. The drawings below
 * follow the practice's own glossary definitions, and where the practice does
 * not give the detail -- the frequency assignments, for instance -- neither
 * does the drawing.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  var W = 940, H = 240;
  var LEFT = { x: 24, w: 168, y: 92, h: 76 };
  var RIGHT = { x: W - 192, w: 168, y: 92, h: 76 };
  var WIRE = { x1: LEFT.x + LEFT.w, x2: RIGHT.x, y: 130 };

  var TYPES = [
    {
      key: 'dp', abbr: 'DP', name: 'Dial pulse',
      sub: 'THE NUMBER OF PULSES IS THE DIGIT',
      dir: 'out',
      text: 'The oldest language in the building, and the same one the customer\u2019s ' +
            'own dial speaks: the loop is broken a number of times and you count the ' +
            'breaks. Slow, but every step-by-step office in the country understood it.'
    },
    {
      key: 'mf', abbr: 'MF', name: 'Multifrequency',
      sub: 'TWO OF SIX FREQUENCIES, SENT TOGETHER',
      dir: 'out',
      quote: 'A method of pulsing in which the identity of the ten digits (0 through 9) ' +
             'and the start and end signals are each determined by combinations of two ' +
             'of six frequencies. The two frequencies for each digit, or signal, are ' +
             'transmitted simultaneously over the trunk.',
      text: 'The fast one. Instead of counting breaks in a loop, a digit is a chord: ' +
            'two tones out of six, sent at the same time. Ten digits plus a start and ' +
            'an end signal, all distinguishable in a fraction of the time dial pulsing ' +
            'would take.'
    },
    {
      key: 'rp', abbr: 'RP', name: 'Revertive pulse',
      sub: 'THE FAR END SENDS, THIS END COUNTS AND STOPS IT',
      dir: 'in',
      quote: 'The near end presets itself in a condition representing the number of ' +
             'pulses required and in a condition to count the pulses received from the ' +
             'far end. The terminating end transmits a series of pulses by momentarily ' +
             'grounding out its battery supply until the originating end breaks the dc ' +
             'path to indicate that the required number of pulses has been counted.',
      text: 'The strange one, and worth a second read. The pulses travel backwards. ' +
            'Our sender decides how many it needs, the distant office starts sending ' +
            'pulses at us, and we count them and break the circuit when we have had ' +
            'enough. The far end never knows the number; it just runs until told to stop.'
    },
    {
      key: 'pci', abbr: 'PCI', name: 'Panel call indicator',
      sub: 'FOR PANEL OFFICES',
      dir: 'out',
      text: 'Kept for talking to panel offices. This practice lists it as one of the ' +
            'five types the marker can choose but does not describe its signalling, so ' +
            'neither does this drawing.'
    },
    {
      key: 'fsp', abbr: 'FSP', name: 'Frequency shift pulsing',
      sub: 'SHIFTED ABOVE OR BELOW A REFERENCE',
      dir: 'out',
      quote: 'A method of pulsing in which the 0 through 9 digits and the start and end ' +
             'signals are represented by a frequency shifted above or below a reference ' +
             'frequency to represent these digits in a 2-out-of-6 code.',
      text: 'A later addition, and the newest thing on the frame. The carrier sits at a ' +
            'reference frequency and the digits are shifts above and below it, still ' +
            'arranged as a two-out-of-six code.'
    }
  ];

  function pulsingView(mount) {
    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'What each type of outgoing sender transmits'
    });

    function panel(spec, lines) {
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: spec.x, y: spec.y, width: spec.w, height: spec.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.2
      }));
      var y0 = spec.y + spec.h / 2 - (lines.length - 1) * 7;
      lines.forEach(function (ln, i) {
        g.appendChild(svg('text', {
          x: spec.x + spec.w / 2, y: y0 + i * 13 + 4, 'text-anchor': 'middle',
          class: i === 0 ? 'lbl-b' : null, 'font-size': i === 0 ? 10 : 8.5, text: ln
        }));
      });
      root.appendChild(g);
      return g;
    }

    panel(LEFT, ['OUTGOING SENDER', 'this office']);
    panel(RIGHT, ['CONNECTING OFFICE', 'whatever is out there']);

    var title = svg('text', { x: 24, y: 34, class: 'lbl-b', 'font-size': 12, text: '' });
    var sub = svg('text', { x: 24, y: 50, class: 'lbl', text: '' });
    root.appendChild(title);
    root.appendChild(sub);

    var stage = svg('g', null);      // the signal drawing, rebuilt per type
    root.appendChild(stage);

    var dirLabel = svg('text', {
      x: (WIRE.x1 + WIRE.x2) / 2, y: 218, 'text-anchor': 'middle',
      class: 'lbl', text: ''
    });
    root.appendChild(dirLabel);

    var current = TYPES[1];
    var phase = 0;                   // 0..1, drives the animation

    /* ---- per-type drawing ------------------------------------------- */

    function drawWire(dash) {
      stage.appendChild(svg('path', {
        d: 'M' + WIRE.x1 + ' ' + WIRE.y + ' H' + WIRE.x2,
        stroke: 'var(--rule-soft)', 'stroke-width': 1.2, fill: 'none',
        'stroke-dasharray': dash || null
      }));
    }

    function arrowhead(x, y, dir) {
      var s = dir === 'in' ? -1 : 1;
      stage.appendChild(svg('path', {
        d: 'M' + x + ' ' + y + ' l' + (-7 * s) + ' -4 l0 8 Z',
        fill: 'var(--signal)', stroke: 'none'
      }));
    }

    function drawDP() {
      drawWire();
      // five breaks in the loop, revealed left to right
      var span = WIRE.x2 - WIRE.x1 - 60, x0 = WIRE.x1 + 30;
      var step = span / 11, top = WIRE.y - 26, bot = WIRE.y;
      var dd = 'M' + x0 + ' ' + top;
      for (var i = 0; i < 5; i++) {
        var a = x0 + (i * 2 + 1) * step, b = a + step;
        dd += ' H' + a + ' V' + bot + ' H' + b + ' V' + top;
      }
      dd += ' H' + (x0 + span);
      stage.appendChild(svg('path', {
        d: dd, fill: 'none', stroke: 'var(--signal)', 'stroke-width': 1.8,
        'stroke-linejoin': 'miter'
      }));
      // a travelling marker so the direction is unmistakable
      var px = x0 + span * phase;
      stage.appendChild(svg('circle', { cx: px, cy: WIRE.y + 16, r: 3.5, fill: 'var(--signal)' }));
      stage.appendChild(svg('text', {
        x: x0, y: top - 8, 'font-size': 8, text: 'FIVE BREAKS IN THE LOOP = DIGIT 5'
      }));
      arrowhead(WIRE.x2 - 2, WIRE.y + 16, 'out');
    }

    function drawMF() {
      var span = WIRE.x2 - WIRE.x1 - 40, x0 = WIRE.x1 + 20;
      var lanes = 6, top = WIRE.y - 44, gap = 17;
      // which two are lit is not something the practice gives, so the two
      // marked here are illustrative and the labels say so.
      var litA = 2, litB = 4;
      for (var i = 0; i < lanes; i++) {
        var y = top + i * gap;
        var on = (i === litA || i === litB) && phase > 0.18 && phase < 0.86;
        stage.appendChild(svg('path', {
          d: 'M' + x0 + ' ' + y + ' H' + (x0 + span),
          stroke: on ? 'var(--signal)' : 'var(--rule-soft)',
          'stroke-width': on ? 2.2 : 0.9, fill: 'none'
        }));
        stage.appendChild(svg('text', {
          x: x0 - 8, y: y + 3, 'text-anchor': 'end', 'font-size': 7.5,
          text: 'f' + (i + 1)
        }));
      }
      stage.appendChild(svg('text', {
        x: x0, y: top - 12, 'font-size': 8,
        text: 'ONE DIGIT = TWO OF THESE SIX, BOTH AT ONCE (WHICH TWO IS NOT GIVEN HERE)'
      }));
      arrowhead(WIRE.x2 - 2, top + litB * gap, 'out');
    }

    function drawRP() {
      drawWire();
      var span = WIRE.x2 - WIRE.x1 - 60, x0 = WIRE.x1 + 30;
      // pulses arriving from the far end, travelling right to left
      for (var i = 0; i < 6; i++) {
        var t2 = (phase + i / 6) % 1;
        var x = x0 + span * (1 - t2);
        stage.appendChild(svg('circle', {
          cx: x, cy: WIRE.y, r: 3.4, fill: 'var(--signal)',
          opacity: t2 > 0.86 ? 0 : 1
        }));
      }
      arrowhead(WIRE.x1 + 2, WIRE.y, 'in');
      stage.appendChild(svg('text', {
        x: x0, y: WIRE.y - 20, 'font-size': 8,
        text: 'THE DISTANT OFFICE SENDS THE PULSES \u2014 THIS END COUNTS THEM'
      }));
      // the near end breaking the path once it has counted enough
      var cut = phase > 0.72;
      stage.appendChild(svg('path', {
        d: 'M' + (WIRE.x1 + 16) + ' ' + (WIRE.y - 11) +
           ' L' + (WIRE.x1 + 30) + ' ' + (WIRE.y + 11),
        stroke: cut ? 'var(--signal)' : 'var(--rule-soft)',
        'stroke-width': cut ? 2.4 : 1, fill: 'none'
      }));
      stage.appendChild(svg('text', {
        x: WIRE.x1 + 16, y: WIRE.y + 30, 'font-size': 8,
        fill: cut ? 'var(--signal)' : null,
        text: cut ? 'ENOUGH \u2014 BREAK THE PATH' : 'counting\u2026'
      }));
    }

    function drawFSP() {
      var mid = WIRE.y, amp = 22;
      var span = WIRE.x2 - WIRE.x1 - 40, x0 = WIRE.x1 + 20;
      stage.appendChild(svg('path', {
        d: 'M' + x0 + ' ' + mid + ' H' + (x0 + span),
        stroke: 'var(--rule-soft)', 'stroke-width': 0.9, fill: 'none',
        'stroke-dasharray': '4 4'
      }));
      var steps = 8, dd = '', sx = span / steps;
      for (var i = 0; i < steps; i++) {
        var up = (i % 3 === 0 || i % 4 === 0) ? -1 : 1;
        var y = mid + up * amp * 0.8;
        dd += (i === 0 ? 'M' + x0 + ' ' + y : ' H' + (x0 + i * sx) + ' V' + y);
      }
      dd += ' H' + (x0 + span);
      stage.appendChild(svg('path', {
        d: dd, fill: 'none', stroke: 'var(--signal)', 'stroke-width': 1.8
      }));
      stage.appendChild(svg('text', {
        x: x0, y: mid - amp - 14, 'font-size': 8,
        text: 'SHIFTED ABOVE AND BELOW A REFERENCE FREQUENCY, IN A 2-OUT-OF-6 CODE'
      }));
      var px = x0 + span * phase;
      stage.appendChild(svg('circle', { cx: px, cy: mid + amp + 18, r: 3.5, fill: 'var(--signal)' }));
      arrowhead(WIRE.x2 - 2, mid + amp + 18, 'out');
    }

    function drawPCI() {
      drawWire('5 5');
      stage.appendChild(svg('text', {
        x: (WIRE.x1 + WIRE.x2) / 2, y: WIRE.y - 16, 'text-anchor': 'middle',
        'font-size': 8, text: 'SIGNALLING NOT DESCRIBED IN THIS PRACTICE'
      }));
      var px = WIRE.x1 + (WIRE.x2 - WIRE.x1) * phase;
      stage.appendChild(svg('circle', { cx: px, cy: WIRE.y, r: 3.5, fill: 'var(--signal)' }));
      arrowhead(WIRE.x2 - 2, WIRE.y, 'out');
    }

    var DRAW = { dp: drawDP, mf: drawMF, rp: drawRP, pci: drawPCI, fsp: drawFSP };

    function render() {
      d.clear(stage);
      title.textContent = current.name.toUpperCase() + '  (' + current.abbr + ')';
      sub.textContent = current.sub;
      dirLabel.textContent = current.dir === 'in'
        ? 'PULSES TRAVEL THIS WAY \u2190'
        : 'PULSES TRAVEL THIS WAY \u2192';
      DRAW[current.key]();
    }

    var tick = d.ticker(mount, function (dt) {
      phase += dt / 2600;
      if (phase > 1) phase -= 1;
      render();
    });

    d.mount(mount, root);
    render();
    if (tick && tick.start) tick.start();

    return {
      types: TYPES,
      select: function (key) {
        current = TYPES.filter(function (t2) { return t2.key === key; })[0] || TYPES[0];
        phase = 0;
        render();
        return current;
      }
    };
  }

  /* ------------------------------------------------------------------ *
   * How a call reaches a register or a sender.
   *
   * Three different things need digits handled, and all three get there the
   * same way: through a frame of crossbar switches. The practice is explicit
   * about the sender side -- "One sender link frame, designated OSL, mounts
   * ten 200-point crossbar switches" (3.31) -- and the incoming register
   * links are "a switching arrangement for connecting incoming trunks to
   * incoming registers".
   * ------------------------------------------------------------------ */

  var ROWS = [
    {
      key: 'orig', btn: 'ORIG REG',
      from: ['A CUSTOMER LINE', 'off hook, wants dial tone'],
      via: ['LINE LINK FRAME', 'dial tone marker picks the path'],
      to: ['ORIGINATING REGISTER', 'one type'],
      kinds: [],
      text: 'The customer lifts the receiver and a dial tone marker finds a path ' +
            'through the ordinary line link fabric to an idle originating register. ' +
            'The register returns dial tone and collects the digits. It also stores ' +
            'the calling line’s frame location and class of service, handed to it ' +
            'by the marker, so that when it later seizes a completing marker it can ' +
            'say both who is calling and who they want.'
    },
    {
      key: 'inc', btn: 'INC REG',
      from: ['AN INCOMING TRUNK', 'from another office'],
      via: ['INCOMING REGISTER LINK', 'a switching arrangement'],
      to: ['INCOMING REGISTER', 'four types'],
      kinds: ['DP', 'MF', 'RP', 'FSP'],
      text: 'A call arriving from another office brings its digits in whatever ' +
            'language that office speaks, so the register that catches them has to ' +
            'match. Revertive comes in two varieties of its own: a local one that ' +
            'takes the four numericals, and a tandem one that also takes the office ' +
            'brush and group selectors and has them translated into an office code.'
    },
    {
      key: 'out', btn: 'OG SENDER',
      from: ['AN OUTGOING TRUNK', 'this call is leaving'],
      via: ['SENDER LINK FRAME (OSL)', 'ten 200-point crossbar switches'],
      to: ['OUTGOING SENDER', 'five types'],
      kinds: ['DP', 'MF', 'RP', 'PCI', 'FSP'],
      text: 'The sender link frame is itself a crossbar fabric — ten 200-point ' +
            'switches, exactly like the ones carrying customer calls, wired instead ' +
            'to connect trunks to senders. Any or all of the five sender types may ' +
            'appear on one frame, which is how the marker gets to choose by type ' +
            'rather than by luck.'
    }
  ];

  function registerPaths(mount, opts) {
    opts = opts || {};
    var VW = 940, VH = 282;
    var COLS = [
      { x: 24, w: 206 }, { x: 300, w: 240 }, { x: 610, w: 306 }
    ];
    var ROWH = 78, TOP = 40;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'How customer lines and trunks reach registers and senders'
    });

    root.appendChild(svg('text', { x: COLS[0].x, y: 22, class: 'lbl', text: 'FROM' }));
    root.appendChild(svg('text', { x: COLS[1].x, y: 22, class: 'lbl', text: 'THROUGH' }));
    root.appendChild(svg('text', { x: COLS[2].x, y: 22, class: 'lbl', text: 'TO' }));

    var rows = ROWS.map(function (spec, r) {
      var y = TOP + r * ROWH;
      var g = svg('g', null);

      function cell(ci, lines, kinds) {
        var c = COLS[ci];
        var bg = svg('g', null);
        bg.appendChild(svg('rect', {
          x: c.x, y: y, width: c.w, height: 58, rx: 2,
          fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1
        }));
        bg.appendChild(svg('text', {
          x: c.x + 10, y: y + 22, class: 'lbl-b', 'font-size': 10, text: lines[0]
        }));
        bg.appendChild(svg('text', {
          x: c.x + 10, y: y + 36, 'font-size': 8, text: lines[1]
        }));
        if (kinds && kinds.length) {
          kinds.forEach(function (k, i) {
            var kx = c.x + 10 + i * 40;
            bg.appendChild(svg('rect', {
              x: kx, y: y + 42, width: 34, height: 12, rx: 1,
              fill: 'none', stroke: 'var(--rule)', 'stroke-width': 0.8
            }));
            bg.appendChild(svg('text', {
              x: kx + 17, y: y + 51, 'text-anchor': 'middle', 'font-size': 7.5, text: k
            }));
          });
        }
        g.appendChild(bg);
        return bg;
      }

      cell(0, spec.from);
      cell(1, spec.via);
      cell(2, spec.to, spec.kinds);

      [[0, 1], [1, 2]].forEach(function (pair) {
        var a = COLS[pair[0]], b = COLS[pair[1]];
        var x1 = a.x + a.w, x2 = b.x;
        g.appendChild(svg('path', {
          d: 'M' + (x1 + 4) + ' ' + (y + 29) + ' H' + (x2 - 8),
          stroke: 'var(--rule)', 'stroke-width': 1.2, fill: 'none'
        }));
        g.appendChild(svg('path', {
          d: 'M' + (x2 - 8) + ' ' + (y + 29) + ' l-7 -4 l0 8 Z',
          fill: 'var(--rule)', stroke: 'none'
        }));
      });

      g.style.cursor = 'pointer';
      root.appendChild(g);
      return { spec: spec, node: g };
    });

    function paint(key) {
      rows.forEach(function (row) {
        var on = row.spec.key === key;
        row.node.style.opacity = on ? 1 : 0.4;
        row.node.querySelectorAll('rect').forEach(function (n) {
          n.style.stroke = on ? 'var(--signal)' : 'var(--rule)';
          if (n.getAttribute('fill') !== 'none') {
            n.style.fill = on ? 'var(--signal-wash)' : 'var(--paper-2)';
          }
        });
        row.node.querySelectorAll('path').forEach(function (n) {
          var filled = n.getAttribute('fill') && n.getAttribute('fill') !== 'none';
          if (filled) n.style.fill = on ? 'var(--signal)' : 'var(--rule)';
          else n.style.stroke = on ? 'var(--signal)' : 'var(--rule)';
        });
      });
    }

    rows.forEach(function (row) {
      row.node.addEventListener('click', function () {
        paint(row.spec.key);
        if (opts.onPick) opts.onPick(row.spec);
      });
    });

    d.mount(mount, root);
    return {
      rows: ROWS,
      select: function (key) {
        paint(key);
        return ROWS.filter(function (r) { return r.key === key; })[0];
      }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.pulsingView = pulsingView;
  XB.ui.registerPaths = registerPaths;
})(window.XB = window.XB || {});
