/*
 * AMA and the billing equipment, from BSP 958-110-100 3.51-3.57 and 4.97-4.102.
 *
 * Two things here are worth the drawing.
 *
 * The first is the tape. AMA does not write one record per call. It writes an
 * entry per EVENT -- initial, answer, disconnect -- as the call progresses,
 * and 4.99 is explicit about the consequence:
 *
 *   "Each time an item of charge data on a given call is entered on the tape,
 *    the identity of the transmission circuit engaged on the call is entered.
 *    With this arrangement, the entries on a given call (initial, answer, and
 *    disconnect) can be made as the call progresses with entries from other
 *    calls interspersed."
 *
 * An append-only event log with a correlation key, reassembled downstream by
 * the accounting centre (4.100). On punched paper tape, in 1968.
 *
 * The second is the direction of translation. The number group on Sheet 8 goes
 * directory number to equipment location, because that is what completing a
 * call needs. Billing needs the opposite, and the office cannot simply read it
 * backwards: it takes a second cross-connect field, the ANI/LAMA translator,
 * wired the other way (3.55-3.57).
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — the AMA tape
   * ------------------------------------------------------------------ */

  var CALLS = {
    A: { id: 'TK-14', label: 'Call A', note: 'a long one \u2014 three and a half minutes' },
    B: { id: 'TK-07', label: 'Call B', note: 'short; starts second, finishes first' },
    C: { id: 'TK-22', label: 'Call C', note: 'the longest; its disconnect is seven minutes later' },
    D: { id: 'TK-03', label: 'Call D', note: 'starts last of the four' }
  };

  // In the order they were punched: strictly by time, whatever call they belong to.
  var ENTRIES = [
    { call: 'A', kind: 'INITIAL', time: '09:14:02' },
    { call: 'B', kind: 'INITIAL', time: '09:14:08' },
    { call: 'A', kind: 'ANSWER', time: '09:14:19' },
    { call: 'C', kind: 'INITIAL', time: '09:14:25' },
    { call: 'B', kind: 'ANSWER', time: '09:14:31' },
    { call: 'C', kind: 'ANSWER', time: '09:14:44' },
    { call: 'D', kind: 'INITIAL', time: '09:14:51' },
    { call: 'B', kind: 'DISC', time: '09:15:02' },
    { call: 'D', kind: 'ANSWER', time: '09:15:12' },
    { call: 'D', kind: 'DISC', time: '09:16:30' },
    { call: 'A', kind: 'DISC', time: '09:17:41' },
    { call: 'C', kind: 'DISC', time: '09:21:10' }
  ];

  function amaTape(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 250;
    var X0 = 30, SPAN = VW - 60;
    var N = ENTRIES.length;
    var CW = SPAN / N - 5;
    var TAPE = { y: 78, h: 108 };

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'An AMA tape with entries from several calls interleaved'
    });

    var heading = svg('text', { x: X0, y: 30, class: 'lbl', text: '' });
    var subhead = svg('text', { x: X0, y: 46, 'font-size': 8, text: '' });
    root.appendChild(heading);
    root.appendChild(subhead);

    // the tape itself
    root.appendChild(svg('rect', {
      x: X0 - 6, y: TAPE.y - 8, width: SPAN + 12, height: TAPE.h + 16, rx: 2,
      fill: 'var(--paper-2)', stroke: 'var(--rule-soft)', 'stroke-width': 1
    }));
    for (var sp = 0; sp < 60; sp++) {
      root.appendChild(svg('circle', {
        cx: X0 + sp * (SPAN / 59), cy: TAPE.y + TAPE.h + 16,
        r: 1.4, fill: 'var(--rule-soft)'
      }));
    }

    var cells = svg('g', null);
    root.appendChild(cells);

    var footer = svg('text', { x: X0, y: VH - 14, 'font-size': 8, text: '' });
    root.appendChild(footer);

    var mode = 'punched';
    var selected = 'A';

    function order() {
      if (mode === 'punched') return ENTRIES.slice();
      // what the accounting centre makes of it: gathered by call, time order kept
      var out = [];
      Object.keys(CALLS).forEach(function (k) {
        ENTRIES.forEach(function (e) { if (e.call === k) out.push(e); });
      });
      return out;
    }

    function render() {
      d.clear(cells);
      var list = order();

      heading.textContent = mode === 'punched'
        ? 'AS PUNCHED \u2014 ONE ENTRY PER EVENT, IN TIME ORDER'
        : 'AS THE ACCOUNTING CENTRE SEES IT \u2014 GATHERED BY TRANSMISSION CIRCUIT';
      subhead.textContent = mode === 'punched'
        ? 'FOUR CALLS IN PROGRESS AT ONCE \u00B7 THE TAPE DOES NOT CARE WHICH IS WHICH'
        : 'THE SAME TWELVE ENTRIES, SORTED BY THE CIRCUIT IDENTITY EACH ONE CARRIES';

      list.forEach(function (e, i) {
        var x = X0 + i * (SPAN / N);
        var on = e.call === selected;
        var g = svg('g', null);
        g.appendChild(svg('rect', {
          x: x, y: TAPE.y, width: CW, height: TAPE.h, rx: 1.5,
          fill: on ? 'var(--signal-wash)' : 'var(--paper)',
          stroke: on ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': on ? 1.8 : 0.9
        }));
        g.appendChild(svg('text', {
          x: x + CW / 2, y: TAPE.y + 20, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 8,
          text: e.kind
        }));
        g.appendChild(svg('text', {
          x: x + CW / 2, y: TAPE.y + 40, 'text-anchor': 'middle',
          'font-size': 8.5, text: CALLS[e.call].id
        }));
        g.appendChild(svg('text', {
          x: x + CW / 2, y: TAPE.y + 58, 'text-anchor': 'middle',
          'font-size': 7.5, text: e.time
        }));
        // the punched holes, which is all any of this physically is
        for (var h = 0; h < 5; h++) {
          for (var c2 = 0; c2 < 4; c2++) {
            var filled = (i + h * 3 + c2 * 5 + e.kind.length) % 3 === 0;
            g.appendChild(svg('circle', {
              cx: x + 12 + c2 * 11, cy: TAPE.y + 72 + h * 7, r: 1.7,
              fill: filled ? (on ? 'var(--signal)' : 'var(--rule)') : 'none',
              stroke: filled ? 'none' : 'var(--rule-soft)', 'stroke-width': 0.5
            }));
          }
        }
        g.style.cursor = 'pointer';
        g.addEventListener('click', function () {
          selected = e.call; render();
        });
        cells.appendChild(g);
      });

      var pos = [];
      list.forEach(function (e, i) { if (e.call === selected) pos.push(i + 1); });
      footer.textContent = CALLS[selected].label.toUpperCase() + ' (' +
        CALLS[selected].id + ') OCCUPIES POSITIONS ' + pos.join(', ') +
        ' ON THE TAPE';

      if (opts.onPick) opts.onPick(CALLS[selected], selected, mode);
    }

    d.mount(mount, root);
    render();

    return {
      calls: CALLS,
      select: function (k) { selected = k; render(); },
      setMode: function (m) { mode = m; render(); },
      get mode() { return mode; },
      get selected() { return selected; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — the two translations, pointing opposite ways
   * ------------------------------------------------------------------ */

  var DIRECTIONS = {
    complete: {
      btn: 'TO COMPLETE',
      title: 'NUMBER GROUP',
      from: 'dn', to: 'eq',
      label: 'DIRECTORY NUMBER \u2192 EQUIPMENT LOCATION',
      spec: 'ONE FRAME PER 1000 DIRECTORY NUMBERS',
      text: 'The direction Sheet 8 draws. Somebody dialled a number and the marker ' +
            'needs to know which line link frame, vertical group, vertical file and ' +
            'horizontal group to go to. One frame of cross-connections per thousand ' +
            'directory numbers.'
    },
    bill: {
      btn: 'TO BILL',
      title: 'ANI / LAMA TRANSLATOR',
      from: 'eq', to: 'dn',
      label: 'EQUIPMENT LOCATION \u2192 DIRECTORY NUMBER',
      spec: 'ONE FRAME PER 2000 LINE EQUIPMENT NUMBERS',
      text: 'The direction billing needs, and the office cannot get it by reading the ' +
            'number group backwards. The equipment knows perfectly well which pair of ' +
            'wires is calling; what it does not know is that pair\u2019s telephone ' +
            'number. So there is a second field of cross-connections, wired the other ' +
            'way, one frame per two thousand line equipment numbers.'
    }
  };

  function translationView(mount) {
    var VW = 900, VH = 236;
    var BOXW = 250, BOXH = 72;
    var LX = 40, RX = VW - 40 - BOXW, MY = 88;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'Two cross-connect fields translating in opposite directions'
    });

    function panel(x, lines) {
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: x, y: MY, width: BOXW, height: BOXH, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.4
      }));
      g.appendChild(svg('text', {
        x: x + BOXW / 2, y: MY + 28, 'text-anchor': 'middle',
        class: 'lbl-b', 'font-size': 11, text: lines[0]
      }));
      g.appendChild(svg('text', {
        x: x + BOXW / 2, y: MY + 46, 'text-anchor': 'middle',
        'font-size': 8, text: lines[1]
      }));
      g.appendChild(svg('text', {
        x: x + BOXW / 2, y: MY + 60, 'text-anchor': 'middle',
        'font-size': 8, text: lines[2]
      }));
      root.appendChild(g);
      return g;
    }

    var dnBox = panel(LX, ['DIRECTORY NUMBER', '634-1517', 'what a person knows']);
    var eqBox = panel(RX, ['EQUIPMENT LOCATION', 'LLF 1  VG 04  VF 3  HG 7',
                           'what the wire knows']);

    var arc = svg('g', null);
    root.appendChild(arc);

    var title = svg('text', { x: VW / 2, y: 34, 'text-anchor': 'middle', class: 'lbl-b',
      'font-size': 12, text: '' });
    var spec = svg('text', { x: VW / 2, y: VH - 24, 'text-anchor': 'middle',
      class: 'lbl', text: '' });
    root.appendChild(title);
    root.appendChild(spec);

    function show(key) {
      var dir = DIRECTIONS[key] || DIRECTIONS.complete;
      d.clear(arc);
      title.textContent = dir.title + ' \u00B7 ' + dir.label;
      spec.textContent = dir.spec;

      var leftToRight = dir.from === 'dn';
      var x1 = leftToRight ? LX + BOXW : RX;
      var x2 = leftToRight ? RX : LX + BOXW;
      var y = MY + BOXH / 2;
      var lift = 34;

      arc.appendChild(svg('path', {
        d: 'M' + x1 + ' ' + y + ' C' + (x1 + (x2 - x1) * 0.3) + ' ' + (y - lift) +
           ' ' + (x1 + (x2 - x1) * 0.7) + ' ' + (y - lift) + ' ' + x2 + ' ' + y,
        fill: 'none', stroke: 'var(--signal)', 'stroke-width': 2.4
      }));
      var dirSign = x2 > x1 ? 1 : -1;
      arc.appendChild(svg('path', {
        d: 'M' + x2 + ' ' + y + ' l' + (-10 * dirSign) + ' -5 l0 10 Z',
        fill: 'var(--signal)', stroke: 'none'
      }));
      arc.appendChild(svg('text', {
        x: (x1 + x2) / 2, y: y - lift + 2, 'text-anchor': 'middle',
        class: 'lbl-b', 'font-size': 9, text: 'CROSS-CONNECTIONS, PLACED BY HAND'
      }));

      [dnBox, eqBox].forEach(function (b, i) {
        var isSource = (i === 0) === leftToRight;
        var rect = b.querySelector('rect');
        rect.style.stroke = 'var(--signal)';
        rect.style.strokeWidth = isSource ? 2 : 1.4;
        rect.style.fill = isSource ? 'var(--signal-wash)' : 'var(--paper-2)';
      });

      return dir;
    }

    d.mount(mount, root);
    return { directions: DIRECTIONS, show: show };
  }

  XB.ui = XB.ui || {};
  XB.ui.amaTape = amaTape;
  XB.ui.translationView = translationView;
})(window.XB = window.XB || {});
