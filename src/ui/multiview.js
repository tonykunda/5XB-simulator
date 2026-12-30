/*
 * Multioffice operation, from BSP 958-110-100 4.152-4.175 (Figs 34, 35, 36).
 *
 * Two halves, and the first one is quietly the strangest thing in the
 * practice.
 *
 * ONE MACHINE PRETENDING TO BE SEVERAL OFFICES (4.152-4.160). A marker group
 * handles at most 40,000 numbers, directory and trunk. Past 10,000 it needs at
 * least one office code per number series of 0000-9999, and it can carry six
 * series. The early 20,000-number groups took three office codes in each
 * series, and the practice's names for them are wonderful:
 *
 *     Physical office A        Physical office B
 *     Theoretical office A     Theoretical office B
 *     Extra-theoretical office A   Extra-theoretical office B
 *
 * A theoretical office is an office that does not exist. Extra-theoretical is
 * a third fiction stacked on the second. All of it is one machine, and 4.154
 * gives the human reason: when a single marker group replaces several central
 * offices, the old names and numbers are kept "to eliminate wholesale number
 * changes". Nobody has to learn a new telephone number because the telephone
 * company reorganised.
 *
 * The other reason is money. 4.153: where customers of one marker group sit in
 * subdivisions with different tariffs, a distinct office code per subdivision
 * "enables the equipment to provide distinctive charging and routing
 * treatments". The fiction is load-bearing: it is what makes the bill right.
 *
 * The rules of the fiction (4.158-4.159) are what the first figure draws.
 * Blocks of 100, any ratio, not necessarily consecutive, but one block of 100
 * may never hold two subdivisions -- and some blocks are deliberately
 * nondiscriminating "common numbers", for official lines, business office
 * lines and test lines.
 *
 * TWO REAL MARKER GROUPS IN ONE BUILDING (4.161-4.175). Intermarker group
 * operation, over three kinds of trunk whose appearances follow exactly the
 * rule of Sheet 18 (4.162). The second figure is 4.163:
 *
 *   "The intermarker group sender serves both as an incoming register and as
 *    an outgoing sender. It acts as an outgoing sender when connected to a
 *    calling marker and as an incoming register when connected to a called
 *    marker."
 *
 * One device, and which device it is depends on which end you are standing at.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — the hundreds blocks of one number series
   * ------------------------------------------------------------------ */

  var OWNERS = {
    phys: { btn: 'PHYSICAL', name: 'Physical office A',
            text: 'The office that is actually there. Its name is on the building, its ' +
                  'code is the one the equipment was installed under, and its customers ' +
                  'are no different from the others except in what they are charged.' },
    theo: { btn: 'THEORETICAL', name: 'Theoretical office A',
            text: 'An office that does not exist. A second office code, answered by the ' +
                  'same marker group, usually because its customers fall under a ' +
                  'different tariff and the bill has to come out differently. To everyone ' +
                  'dialling it, it is a place.' },
    extra: { btn: 'EXTRA', name: 'Extra-theoretical office A',
             text: 'A third code on the same machine, and the practice really does call ' +
                   'it extra-theoretical. A fiction stacked on a fiction, and nothing in ' +
                   'the office marks it out except which hundreds blocks were ' +
                   'cross-connected to it.' },
    common: { btn: 'COMMON', name: 'Common numbers',
              text: 'Blocks deliberately left nondiscriminating, reached under any of the ' +
                    'codes. The practice says what lives here: official lines, business ' +
                    'office lines, test lines. The telephone company\u2019s own ' +
                    'telephones, standing outside the fiction they built.' }
  };

  // An illustrative assignment. The practice fixes the rules, not the map.
  var PLAN = (function () {
    var a = [];
    for (var i = 0; i < 100; i++) {
      var k = 'phys';
      if (i % 7 === 3 || (i > 54 && i < 62) || i % 11 === 5) k = 'theo';
      if (i % 13 === 6 || (i > 80 && i < 86)) k = 'extra';
      if (i === 0 || i === 44 || i === 99) k = 'common';
      a.push(k);
    }
    return a;
  })();

  function numberPlan(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 424;
    var X0 = 40, Y0 = 92, CELL = 30, GAP = 2;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'One number series of ten thousand numbers, divided into blocks of a hundred'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var sel = 'phys';

    function render() {
      var o = OWNERS[sel];
      d.clear(layer);

      layer.appendChild(svg('text', {
        x: X0, y: 34, class: 'lbl-b', 'font-size': 9,
        text: 'ONE NUMBER SERIES \u00B7 0000 TO 9999 \u00B7 ONE HUNDRED BLOCKS OF ONE HUNDRED'
      }));
      layer.appendChild(svg('text', {
        x: X0, y: 50, 'font-size': 7.5,
        text: 'a block of 100 may never hold two subdivisions, and the blocks of one code need not be consecutive'
      }));

      for (var i = 0; i < 100; i++) {
        var r = Math.floor(i / 10), c = i % 10;
        var x = X0 + c * (CELL + GAP), y = Y0 + r * (CELL + GAP);
        var mine = PLAN[i] === sel;
        layer.appendChild(svg('rect', {
          x: x, y: y, width: CELL, height: CELL, rx: 1,
          fill: mine ? 'var(--signal)' : 'var(--paper-2)',
          stroke: mine ? 'var(--signal)' : 'var(--rule-soft)',
          'stroke-width': 1, opacity: mine ? 1 : 0.55
        }));
      }

      // which thousand each row is
      for (var r2 = 0; r2 < 10; r2++) {
        layer.appendChild(svg('text', {
          x: X0 - 8, y: Y0 + r2 * (CELL + GAP) + CELL / 2 + 3, 'text-anchor': 'end',
          'font-size': 6.8, text: r2 + '000'
        }));
      }

      var n = PLAN.filter(function (k) { return k === sel; }).length;
      var PX = 420;
      layer.appendChild(svg('text', {
        x: PX, y: Y0 + 6, class: 'lbl-b', 'font-size': 11, text: o.name.toUpperCase()
      }));
      layer.appendChild(svg('text', {
        x: PX, y: Y0 + 30, 'font-size': 8,
        text: n + ' BLOCKS \u00B7 ' + (n * 100) + ' NUMBERS OF THE TEN THOUSAND'
      }));

      // the practice's own naming, both schemes
      var rows = [
        ['A MARKER GROUP HOLDS', '40,000 numbers, directory and trunk'],
        ['PAST 10,000 NUMBERS', 'one office code at least per number series'],
        ['EARLY 20,000 GROUPS', 'three codes a series: physical, theoretical, extra'],
        ['40,000 GROUPS', 'six number series, group A 0 2 4 and group B 1 3 5'],
        ['ASSIGNED IN', 'increments of 100, in any ratio, not necessarily in a row']
      ];
      rows.forEach(function (row, i) {
        var y = Y0 + 72 + i * 30;
        layer.appendChild(svg('text', {
          x: PX, y: y, class: 'lbl-b', 'font-size': 7.4, text: row[0]
        }));
        layer.appendChild(svg('text', {
          x: PX, y: y + 12, 'font-size': 7.6, text: row[1]
        }));
      });

      layer.appendChild(svg('text', {
        x: PX, y: VH - 26, 'font-size': 7,
        text: 'The map above is illustrative. The practice fixes the rules,'
      }));
      layer.appendChild(svg('text', {
        x: PX, y: VH - 14, 'font-size': 7,
        text: 'and every office drew its own.'
      }));

      if (opts.onPick) opts.onPick(o, sel);
    }

    d.mount(mount, root);
    render();
    return {
      views: OWNERS,
      show: function (k) { if (OWNERS[k]) { sel = k; render(); } },
      get key() { return sel; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — the sender that is whichever end you are standing at
   * ------------------------------------------------------------------ */

  var IMG = [
    { n: '1, 2, 4', role: 'sender', on: ['mk0', 'trunk'],
      name: 'The calling marker finds it needs the other group',
      text: 'From the called code the marker in marker group 0 works out that an ' +
            'intermarker group connection is needed, and sets up a connection to an ' +
            'intermarker group trunk. Both groups are in the same building, so this is a ' +
            'call between two machines standing in the same room.' },
    { n: '3', role: 'sender', on: ['mk0', 'trunk', 'img'],
      name: 'It seizes the sender and talks to it',
      text: 'The marker connects to an intermarker group sender and transmits the called ' +
            'directory number. Right now this thing is an outgoing sender, because it is ' +
            'connected to a calling marker. That is the whole definition.' },
    { n: '5', role: 'sender', on: ['trunk', 'img'],
      name: 'The calling marker ties them together and goes',
      text: 'The marker interconnects the trunk and the sender with a sender link and ' +
            'releases. Marker group 0 is now finished with this call. Nothing in the ' +
            'building is in charge of it.' },
    { n: '6', role: 'register', on: ['trunk', 'img', 'mk1'],
      name: 'And now it is an incoming register',
      text: 'The same sender connects to a marker in the called office through an ' +
            'incoming register marker connector. It did not change. What changed is which ' +
            'end it is attached to, and that is what decides what it is.' },
    { n: '6', role: 'register', on: ['trunk', 'img', 'mk1'],
      name: 'It hands over and releases',
      text: 'It passes the called number and the trunk link frame number of the ' +
            'intermarker group trunk in marker group 1, then releases. It has spoken at ' +
            'both ends of one call and is gone before the call connects.' },
    { n: '7-10', role: 'register', on: ['trunk', 'mk1', 'cust'],
      name: 'An ordinary incoming call from here on',
      text: 'The called marker takes that information and sets up a regular incoming call ' +
            'connection to the called customer. It has no idea anything unusual happened, ' +
            'because from where it sits nothing did.' }
  ];

  function imgSender(mount, opts) {
    opts = opts || {};
    var W = 960, H = 290;
    var MK0 = { x: 30, y: 150, w: 158, h: 58 };
    var TRK = { x: 244, y: 150, w: 170, h: 58 };
    var SND = { x: 382, y: 48, w: 268, h: 62 };
    var MK1 = { x: 618, y: 150, w: 158, h: 58 };
    var CUST = { x: 812, y: 150, w: 126, h: 58 };

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'An intermarker group sender acting first as an outgoing sender and then as an incoming register'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var idx = 0;

    function box(b, t, s, on) {
      layer.appendChild(svg('rect', {
        x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
        fill: on ? 'var(--signal-wash)' : 'var(--paper-2)',
        stroke: on ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': on ? 2.2 : 1.1, opacity: on ? 1 : 0.4
      }));
      layer.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + (s ? 24 : b.h / 2 + 3), 'text-anchor': 'middle',
        class: 'lbl-b', 'font-size': 8.5, text: t, opacity: on ? 1 : 0.4
      }));
      if (s) layer.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + 40, 'text-anchor': 'middle', 'font-size': 7,
        text: s, opacity: on ? 1 : 0.4
      }));
    }

    function render() {
      var s = IMG[idx];
      var on = function (k) { return s.on.indexOf(k) >= 0; };
      d.clear(layer);

      layer.appendChild(svg('text', {
        x: 30, y: 24, class: 'lbl-b', 'font-size': 8.5, text: 'MARKER GROUP 0'
      }));
      layer.appendChild(svg('text', {
        x: 930, y: 24, 'text-anchor': 'end', class: 'lbl-b', 'font-size': 8.5,
        text: 'MARKER GROUP 1'
      }));
      layer.appendChild(svg('path', {
        d: 'M480 ' + (SND.y + SND.h + 10) + ' V' + (H - 34),
        stroke: 'var(--rule)', 'stroke-width': 1,
        'stroke-dasharray': '4 4', opacity: 0.5
      }));
      layer.appendChild(svg('text', {
        x: 490, y: H - 36, 'font-size': 7, opacity: 0.7, text: 'same building'
      }));

      [[MK0, TRK], [TRK, MK1], [MK1, CUST]].forEach(function (pr) {
        var a = pr[0], b = pr[1];
        var live = on(a === MK0 ? 'mk0' : a === TRK ? 'trunk' : 'mk1') &&
                   on(b === TRK ? 'trunk' : b === MK1 ? 'mk1' : 'cust');
        layer.appendChild(svg('path', {
          d: 'M' + (a.x + a.w) + ' ' + (a.y + a.h / 2) + ' H' + b.x,
          stroke: live ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': live ? 2.2 : 1, opacity: live ? 1 : 0.35
        }));
      });
      // whichever marker the sender is talking to
      var toward = s.role === 'sender' ? MK0 : MK1;
      layer.appendChild(svg('path', {
        d: 'M' + (SND.x + SND.w / 2) + ' ' + (SND.y + SND.h) +
           ' V 130 H' + (toward.x + toward.w / 2) + ' V' + toward.y,
        fill: 'none', stroke: on('img') ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': on('img') ? 2.2 : 1, opacity: on('img') ? 1 : 0.3
      }));

      box(MK0, 'MARKER', 'the calling one', on('mk0'));
      box(TRK, 'INTERMARKER GROUP', 'TRUNK', on('trunk'));
      box(MK1, 'MARKER', 'the called one', on('mk1'));
      box(CUST, 'CALLED', 'CUSTOMER', on('cust'));
      box(SND,
          s.role === 'sender' ? 'AN OUTGOING SENDER' : 'AN INCOMING REGISTER',
          'the same sender, either way', on('img'));

      layer.appendChild(svg('text', {
        x: W / 2, y: H - 12, 'text-anchor': 'middle', 'font-size': 7.5,
        text: 'CONNECTION ' + s.n + ' \u00B7 ' + s.name.toUpperCase()
      }));

      if (opts.onStep) opts.onStep(s, idx, IMG.length);
    }

    d.mount(mount, root);
    render();
    return {
      steps: IMG,
      go: function (i) { idx = Math.max(0, Math.min(IMG.length - 1, i)); render(); },
      get idx() { return idx; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.numberPlan = numberPlan;
  XB.ui.imgSender = imgSender;
})(window.XB = window.XB || {});
