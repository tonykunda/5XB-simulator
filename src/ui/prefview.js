/*
 * Selection preference, from BSP 958-110-100 4.10-4.11 and 4.187-4.192.
 *
 * This is the part of the office that is about fairness, and it is fairness
 * built out of relays rather than promised in a policy.
 *
 * THE ROTATING ENTRY POINT (4.187). "A circuit arrangement is provided which
 * rotates the order of the marker preference for serving calling lines, one
 * step for each call or connection. The preference chain is fixed, but the
 * point of entry is different each time." Round robin, in iron. 4.188 says
 * what it is for: "giving an equal grade of service to all lines when
 * simultaneous demands for dial tone occur."
 *
 * THE ONE EXCEPTION (4.188). "The only exception to this chain of preference
 * is vertical group 02, which is always served first. Coin, police, fire, and
 * emergency lines appear on this vertical group." The single place in the
 * machine where fairness is deliberately switched off, and it is switched off
 * for the fire brigade. 4.189: the marker "immediately looks at vertical group
 * 02" before considering anything else.
 *
 * The glossary adds that the same vertical group holds the maintenance back
 * door: "Vertical file 0 in vertical group 02 of each line link frame contains
 * ten no-test verticals" -- the ones Sheet 14 drew.
 *
 * THE SAME CIRCUIT, THREE TIMES (4.189-4.191). The marker narrows by vertical
 * group, then horizontal group, then vertical file, and "the same preference
 * circuit" decides at each level. It is used again for picking an originating
 * register or trunk on a trunk link frame (4.191).
 *
 * AND THEN A CHEAPER TRICK (4.192). For choosing which frame, there is no
 * rotating preference at all: "the marker does not have a means of rotating
 * the selection of frames. A frame memory circuit records the number of the
 * frame used on the last marker usage. On the next marker use, the marker will
 * select a higher numbered frame." One register's worth of memory, standing in
 * for the real thing.
 *
 * Geometry, from 4.11: a vertical group is 5 verticals wide and 10 switches
 * high, so 50 lines. A horizontal group is one switch high across the whole
 * frame, and there are always 10. A vertical file is one vertical wide and 10
 * high, so 10 lines.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — the chain is fixed, the entry point moves
   * ------------------------------------------------------------------ */

  var NGROUPS = 6;          // a 290-line frame: six vertical groups of fifty
  var EMERG = 2;            // vertical group 02

  function preferenceRing(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 300;
    var CW = 118, CH = 72, X0 = 60, Y0 = 108;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A fixed chain of vertical groups with a rotating point of entry'
    });
    var layer = svg('g', null);
    root.appendChild(layer);

    var entry = 0, served = -1, lastWasEmerg = false, history = [];
    var waiting = [];

    function refill() {
      waiting = [];
      for (var i = 0; i < NGROUPS; i++) waiting.push(Math.random() < 0.55);
      // make sure there is something to serve
      if (waiting.indexOf(true) < 0) waiting[(entry + 1) % NGROUPS] = true;
    }
    refill();

    function advance() {
      if (waiting.indexOf(true) < 0) refill();
      var pick = -1;
      lastWasEmerg = false;
      // 4.189: the marker looks at vertical group 02 before anything else
      if (waiting[EMERG]) { pick = EMERG; lastWasEmerg = true; }
      else {
        for (var k = 0; k < NGROUPS; k++) {
          var i = (entry + k) % NGROUPS;
          if (waiting[i]) { pick = i; break; }
        }
      }
      if (pick >= 0) {
        waiting[pick] = false;
        served = pick;
        history.unshift(pick);
        if (history.length > 12) history.pop();
      }
      entry = (entry + 1) % NGROUPS;   // 4.190: advanced after each marker use
      render();
    }

    function render() {
      d.clear(layer);

      layer.appendChild(svg('text', {
        x: X0, y: 34, class: 'lbl-b', 'font-size': 9,
        text: 'THE PREFERENCE CHAIN IS FIXED. THE POINT OF ENTRY IS DIFFERENT EACH TIME.'
      }));
      layer.appendChild(svg('text', {
        x: X0, y: 50, 'font-size': 7.5,
        text: 'one step for each call or connection, so no line waits behind the same lines twice'
      }));

      for (var i = 0; i < NGROUPS; i++) {
        var x = X0 + i * (CW + 24);
        var isE = i === EMERG, lit = i === served, want = waiting[i];
        layer.appendChild(svg('rect', {
          x: x, y: Y0, width: CW, height: CH, rx: 2,
          fill: lit ? 'var(--signal)' : (want ? 'var(--signal-wash)' : 'var(--paper-2)'),
          stroke: lit || isE ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': lit ? 2.6 : (isE ? 1.8 : 1.1),
          'stroke-dasharray': isE && !lit ? '4 3' : '0'
        }));
        var lab = svg('text', {
          x: x + CW / 2, y: Y0 + 28, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 10, text: 'VG 0' + i
        });
        lab.style.fill = lit ? 'var(--paper)' : 'var(--ink)';
        layer.appendChild(lab);
        var st = svg('text', {
          x: x + CW / 2, y: Y0 + 46, 'text-anchor': 'middle', 'font-size': 7.2,
          text: lit ? 'SERVED' : (want ? 'waiting' : 'nothing waiting')
        });
        st.style.fill = lit ? 'var(--paper)' : 'var(--ink-3)';
        layer.appendChild(st);
        if (isE) {
          var et = svg('text', {
            x: x + CW / 2, y: Y0 + 62, 'text-anchor': 'middle', class: 'lbl-b',
            'font-size': 6.4, text: 'COIN POLICE FIRE'
          });
          et.style.fill = lit ? 'var(--paper)' : 'var(--signal)';
          layer.appendChild(et);
        }
        // the chain runs on to the next group, and wraps
        if (i < NGROUPS - 1) layer.appendChild(svg('path', {
          d: 'M' + (x + CW) + ' ' + (Y0 + CH / 2) + ' H' + (x + CW + 24),
          stroke: 'var(--rule)', 'stroke-width': 1
        }));
      }
      var lastX = X0 + (NGROUPS - 1) * (CW + 24) + CW;
      layer.appendChild(svg('path', {
        d: 'M' + lastX + ' ' + (Y0 + CH / 2) + ' H' + (lastX + 12) + ' V' + (Y0 - 14) +
           ' H' + (X0 - 12) + ' V' + (Y0 + CH / 2) + ' H' + X0,
        fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1, 'stroke-dasharray': '3 3'
      }));

      // where this marker use starts looking
      var ex = X0 + entry * (CW + 24) + CW / 2;
      layer.appendChild(svg('path', {
        d: 'M' + (ex - 8) + ' ' + (Y0 + CH + 20) + ' L' + ex + ' ' + (Y0 + CH + 6) +
           ' L' + (ex + 8) + ' ' + (Y0 + CH + 20) + ' Z',
        fill: 'var(--ink)'
      }));
      layer.appendChild(svg('text', {
        x: ex, y: Y0 + CH + 34, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 7.5, text: 'ENTRY POINT \u00B7 NEXT USE'
      }));

      if (history.length) {
        layer.appendChild(svg('text', {
          x: X0, y: VH - 14, class: 'lbl-b', 'font-size': 7.4, text: 'SERVED, MOST RECENT FIRST'
        }));
        history.forEach(function (h, k) {
          layer.appendChild(svg('text', {
            x: X0 + 164 + k * 30, y: VH - 14, 'font-size': 7.6, text: '0' + h,
            opacity: 1 - k * 0.06
          }));
        });
      }

      if (opts.onTick) {
        opts.onTick({
          served: served, emerg: lastWasEmerg, entry: entry,
          waiting: waiting.filter(Boolean).length
        });
      }
    }

    d.mount(mount, root);
    render();
    return { advance: advance, refill: function () { refill(); render(); } };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — what an equipment location actually means
   * ------------------------------------------------------------------ */

  var NARROW = [
    { show: 0, name: 'The whole frame',
      text: 'Thirty verticals across and ten switches high: three hundred places a line ' +
            'can be. The marker has to get to exactly one of them, and it does it in ' +
            'three narrowings, using the same preference circuit for each.' },
    { show: 1, name: 'Vertical group',
      text: 'Five verticals wide and ten switches high, so fifty lines. The marker finds ' +
            'which vertical groups have lines waiting, and the preference circuit picks ' +
            'one of those. Unless vertical group 02 has a call, in which case there is ' +
            'nothing to decide.' },
    { show: 2, name: 'Horizontal group',
      text: 'One switch high, running across the whole frame, and there are always ten of ' +
            'them. Crossed with the vertical group just chosen, that leaves five ' +
            'candidates.' },
    { show: 3, name: 'Vertical file',
      text: 'One vertical wide and ten high, so ten lines. The third narrowing picks the ' +
            'file, and the three answers together name one line out of three hundred. ' +
            'Frame, vertical group, horizontal group, vertical file: that is what an ' +
            'equipment location is.' }
  ];

  function frameAddress(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 330;
    var COLS = 30, ROWS = 10;
    var CW = 26, CH = 19, X0 = 92, Y0 = 72;
    var PICK = { vg: 3, hg: 6, vf: 2 };   // the line this walkthrough lands on

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A line link frame narrowed by vertical group, horizontal group and vertical file'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var idx = 0;

    function render() {
      var s = NARROW[idx];
      d.clear(layer);

      for (var c = 0; c < COLS; c++) {
        for (var r = 0; r < ROWS; r++) {
          var vg = Math.floor(c / 5), vf = c % 5;
          var inVG = s.show >= 1 && vg === PICK.vg;
          var inHG = s.show >= 2 && r === PICK.hg;
          var inVF = s.show >= 3 && vf === PICK.vf;
          var hit = s.show >= 3 ? (inVG && inHG && inVF)
                  : s.show === 2 ? (inVG && inHG)
                  : s.show === 1 ? inVG : false;
          var band = (s.show >= 1 && inVG) || (s.show >= 2 && inHG);
          layer.appendChild(svg('rect', {
            x: X0 + c * CW, y: Y0 + r * CH, width: CW - 2, height: CH - 2, rx: 1,
            fill: hit ? 'var(--signal)'
                : band ? 'var(--signal-wash)' : 'var(--paper-2)',
            stroke: hit ? 'var(--signal)' : 'var(--rule-soft)', 'stroke-width': 1,
            opacity: hit ? 1 : (band ? 0.95 : 0.5)
          }));
        }
      }

      // vertical group boundaries, five verticals apart
      for (var g = 0; g <= COLS / 5; g++) {
        var gx = X0 + g * 5 * CW - 1;
        layer.appendChild(svg('path', {
          d: 'M' + gx + ' ' + (Y0 - 6) + ' V' + (Y0 + ROWS * CH + 2),
          stroke: 'var(--rule)', 'stroke-width': 1, opacity: 0.6
        }));
        if (g < COLS / 5) layer.appendChild(svg('text', {
          x: gx + 5 * CW / 2, y: Y0 - 12, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 7.4, text: 'VG 0' + g,
          opacity: s.show >= 1 && g === PICK.vg ? 1 : 0.55
        }));
      }
      for (var r2 = 0; r2 < ROWS; r2++) {
        layer.appendChild(svg('text', {
          x: X0 - 10, y: Y0 + r2 * CH + 13, 'text-anchor': 'end', 'font-size': 7,
          text: 'HG ' + r2,
          opacity: s.show >= 2 && r2 === PICK.hg ? 1 : 0.5
        }));
      }

      var ly = Y0 + ROWS * CH + 28;
      [['VERTICAL GROUP', '5 verticals wide, 10 high \u00B7 50 lines', 1],
       ['HORIZONTAL GROUP', 'one switch high, right across \u00B7 always 10', 2],
       ['VERTICAL FILE', 'one vertical wide, 10 high \u00B7 10 lines', 3]
      ].forEach(function (row, i) {
        var x = X0 + i * 268;
        var on = s.show >= row[2];
        var t1 = svg('text', {
          x: x, y: ly, class: 'lbl-b', 'font-size': 8, text: row[0],
          opacity: on ? 1 : 0.4
        });
        if (on) t1.style.fill = 'var(--signal)';
        layer.appendChild(t1);
        layer.appendChild(svg('text', {
          x: x, y: ly + 13, 'font-size': 7.2, text: row[1], opacity: on ? 0.9 : 0.4
        }));
      });

      layer.appendChild(svg('text', {
        x: VW / 2, y: VH - 10, 'text-anchor': 'middle', class: 'lbl-b', 'font-size': 8.5,
        text: s.show >= 3
          ? 'ONE LINE OF THREE HUNDRED \u00B7 VG 0' + PICK.vg + ' HG ' + PICK.hg +
            ' VF ' + PICK.vf
          : s.name.toUpperCase()
      }));

      if (opts.onStep) opts.onStep(s, idx, NARROW.length);
    }

    d.mount(mount, root);
    render();
    return {
      steps: NARROW,
      go: function (i) { idx = Math.max(0, Math.min(NARROW.length - 1, i)); render(); },
      get idx() { return idx; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.preferenceRing = preferenceRing;
  XB.ui.frameAddress = frameAddress;
})(window.XB = window.XB || {});
