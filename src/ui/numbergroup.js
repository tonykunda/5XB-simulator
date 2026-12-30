/*
 * The number group frame, from BSP 958-110-100 3.24-3.25 and 4.26-4.31.
 *
 * This is the office's directory, and the thing worth understanding about it
 * is that the translation is not a table in any sense a programmer would
 * recognise. It is wire. Each directory number has terminals on the frame and
 * an installer cross-connects them to the terminals standing for that line's
 * equipment location. Changing somebody's telephone number is a job with a
 * soldering iron.
 *
 *   "The number group translates customer directory numbers and certain trunk
 *    numbers into line equipment location... The number group also supplies
 *    the proper ringing combination and other information concerning the
 *    number, such as whether or not it is in a terminal hunting group." (3.24)
 *
 * The lookup has a shape, and the shape is decimal (4.27, 4.31). The THOUSANDS
 * digit picks the frame -- one frame per thousand consecutive numbers, up to
 * forty to a marker group, which is where the 40,000-number ceiling on Sheet 5
 * comes from. The hundreds, tens and units digits are then sent to that frame,
 * which is "divided into ten hundreds blocks, each containing ten blocks of
 * ten numbers".
 *
 * The translation here is the simulated office's own: dial a number and the
 * equipment location that comes back is where that line actually sits in the
 * modelled fabric, vacant numbers included.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  var W = 960, H = 322;
  var DIG = { x: 24, y: 48, w: 38, h: 46, gap: 6 };
  var FRAME = { x: 24, w: 196, h: 36, y0: 160, gap: 10 };
  var TIER = { x: 330, w: 33, gap: 4, h: 34, y: [52, 136, 220] };
  var OUT = { x: 724, y: 48, w: 212, h: 212 };

  function tierX(i) { return TIER.x + i * (TIER.w + TIER.gap); }

  function numberGroupView(mount, office, opts) {
    opts = opts || {};
    var cfg = office.cfg;
    var groupSize = cfg.numberGroupSize;
    var groups = Object.keys(office.numberGroups).map(Number).sort(function (a, b) {
      return a - b;
    });

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'The number group frame translating a dialled number into an equipment location'
    });

    /* ---- the dialled number ------------------------------------------ */
    root.appendChild(svg('text', {
      x: DIG.x, y: 26, class: 'lbl', text: 'DIALLED'
    }));
    root.appendChild(svg('text', {
      x: DIG.x, y: DIG.y + 30, class: 'lbl-b', 'font-size': 13,
      text: cfg.officeCode + '\u2013'
    }));

    var digitCells = [];
    var dx0 = DIG.x + 44;
    ['1000s', '100s', '10s', '1s'].forEach(function (name, i) {
      var x = dx0 + i * (DIG.w + DIG.gap);
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: x, y: DIG.y, width: DIG.w, height: DIG.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.2
      }));
      var t = svg('text', {
        x: x + DIG.w / 2, y: DIG.y + 31, 'text-anchor': 'middle',
        class: 'lbl-b', 'font-size': 18, text: '\u2013'
      });
      g.appendChild(t);
      g.appendChild(svg('text', {
        x: x + DIG.w / 2, y: DIG.y + DIG.h + 13, 'text-anchor': 'middle',
        'font-size': 7.5, text: name
      }));
      root.appendChild(g);
      digitCells.push({ node: g, text: t, x: x });
    });

    /* ---- the frames the thousands digit chooses ----------------------- */
    var frameBoxes = groups.map(function (gnum, i) {
      var y = FRAME.y0 + i * (FRAME.h + FRAME.gap);
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: FRAME.x, y: y, width: FRAME.w, height: FRAME.h, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1
      }));
      g.appendChild(svg('text', {
        x: FRAME.x + 9, y: y + 15, class: 'lbl-b', 'font-size': 9,
        text: 'NUMBER GROUP ' + gnum
      }));
      g.appendChild(svg('text', {
        x: FRAME.x + 9, y: y + 28, 'font-size': 8,
        text: pad(gnum * groupSize) + ' \u2013 ' + pad((gnum + 1) * groupSize - 1) +
              '  \u00B7  ' + Object.keys(office.numberGroups[gnum]).length + ' ASSIGNED'
      }));
      root.appendChild(g);
      return { node: g, group: gnum, y: y };
    });
    root.appendChild(svg('text', {
      x: FRAME.x, y: FRAME.y0 + groups.length * (FRAME.h + FRAME.gap) + 14,
      'font-size': 7.5,
      text: 'THE THOUSANDS DIGIT PICKS THE FRAME \u00B7 ONE PER 1000 CONSECUTIVE ' +
            'NUMBERS \u00B7 UP TO FORTY TO A MARKER GROUP'
    }));

    /* ---- the three decimal tiers inside the frame ---------------------- */
    var tierLabels = ['HUNDREDS BLOCKS', 'TENS BLOCKS', 'UNITS'];
    var tiers = TIER.y.map(function (y, ti) {
      root.appendChild(svg('text', {
        x: TIER.x, y: y - 9, class: 'lbl', text: tierLabels[ti]
      }));
      var cells = [];
      for (var k = 0; k < 10; k++) {
        var g = svg('g', null);
        g.appendChild(svg('rect', {
          x: tierX(k), y: y, width: TIER.w, height: TIER.h, rx: 2,
          fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1
        }));
        g.appendChild(svg('text', {
          x: tierX(k) + TIER.w / 2, y: y + 22, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 12, text: String(k)
        }));
        root.appendChild(g);
        cells.push(g);
      }
      return { cells: cells, y: y };
    });

    var links = svg('g', null);
    root.appendChild(links);

    /* ---- what comes back ---------------------------------------------- */
    var outBox = svg('g', null);
    outBox.appendChild(svg('rect', {
      x: OUT.x, y: OUT.y, width: OUT.w, height: OUT.h, rx: 2,
      fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.4
    }));
    outBox.appendChild(svg('text', {
      x: OUT.x + 12, y: OUT.y + 20, class: 'lbl', text: 'WHAT COMES BACK'
    }));
    root.appendChild(outBox);

    var outLines = [];
    for (var r = 0; r < 7; r++) {
      var t2 = svg('text', {
        x: OUT.x + 12, y: OUT.y + 44 + r * 24, 'font-size': 9, text: ''
      });
      outBox.appendChild(t2);
      outLines.push(t2);
    }

    function pad(n) { return String(n).padStart(4, '0'); }

    /* ---- rendering ------------------------------------------------------ */
    var digits = [];

    function clearPaint() {
      d.clear(links);
      digitCells.forEach(function (c) {
        c.node.querySelector('rect').style.stroke = 'var(--rule)';
        c.node.querySelector('rect').style.fill = 'var(--paper-2)';
      });
      frameBoxes.concat().forEach(function (f) {
        f.node.querySelector('rect').style.stroke = 'var(--rule)';
        f.node.querySelector('rect').style.fill = 'var(--paper-2)';
      });
      tiers.forEach(function (t3) {
        t3.cells.forEach(function (c) {
          c.querySelector('rect').style.stroke = 'var(--rule)';
          c.querySelector('rect').style.fill = 'var(--paper-2)';
          c.style.opacity = 1;
        });
      });
      outBox.querySelector('rect').style.stroke = 'var(--rule)';
      outBox.querySelector('rect').style.fill = 'var(--paper-2)';
      outLines.forEach(function (l) { l.textContent = ''; l.style.fill = ''; });
    }

    function lit(node) {
      node.querySelector('rect').style.stroke = 'var(--signal)';
      node.querySelector('rect').style.fill = 'var(--signal-wash)';
    }

    function wire(x1, y1, x2, y2, strong) {
      links.appendChild(svg('path', {
        d: 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + ((y1 + y2) / 2) + ' ' +
           x2 + ' ' + ((y1 + y2) / 2) + ' ' + x2 + ' ' + y2,
        fill: 'none', stroke: 'var(--signal)',
        'stroke-width': strong ? 2.2 : 1.4
      }));
    }

    function render() {
      clearPaint();
      digits.forEach(function (v, i) {
        digitCells[i].text.textContent = String(v);
        lit(digitCells[i].node);
      });
      for (var i = digits.length; i < 4; i++) digitCells[i].text.textContent = '\u2013';

      if (digits.length < 4) {
        outLines[0].textContent = 'WAITING FOR ' + (4 - digits.length) + ' MORE DIGIT' +
                                  (4 - digits.length === 1 ? '' : 'S');
        if (opts.onState) opts.onState({ stage: 'dialling', digits: digits.slice() });
        return;
      }

      var station = digits[0] * 1000 + digits[1] * 100 + digits[2] * 10 + digits[3];
      var gnum = Math.floor(station / groupSize);

      // the thousands digit selects a frame
      var fb = frameBoxes.filter(function (f) { return f.group === gnum; })[0];
      if (fb) {
        lit(fb.node);
        wire(digitCells[0].x + DIG.w / 2, DIG.y + DIG.h,
             FRAME.x + FRAME.w / 2, fb.y, true);
      }

      // the remaining three digits walk the tiers
      [1, 2, 3].forEach(function (di, ti) {
        var k = digits[di];
        var t3 = tiers[ti];
        t3.cells.forEach(function (c, ci) { if (ci !== k) c.style.opacity = 0.45; });
        lit(t3.cells[k]);
        if (ti === 0) {
          wire(fb ? FRAME.x + FRAME.w : DIG.x, fb ? fb.y + FRAME.h / 2 : DIG.y,
               tierX(k) + TIER.w / 2, t3.y, true);
        } else {
          wire(tierX(digits[di - 1]) + TIER.w / 2, tiers[ti - 1].y + TIER.h,
               tierX(k) + TIER.w / 2, t3.y, true);
        }
      });

      var result = XB.Marker.translate(office, station);
      outBox.querySelector('rect').style.stroke = 'var(--signal)';
      outBox.querySelector('rect').style.fill = 'var(--signal-wash)';

      var dn = cfg.officeCode + '-' + pad(station);
      if (!result.ok) {
        outLines[0].textContent = dn;
        outLines[1].textContent = 'BLANK OR UNASSIGNED';
        outLines[1].style.fill = 'var(--signal)';
        outLines[2].textContent = 'no cross-connection on the frame';
        outLines[3].textContent = '\u2014';
        outLines[4].textContent = 'THE MARKER ROUTES THE CALL';
        outLines[5].textContent = 'TO AN INTERCEPT TRUNK, WHICH';
        outLines[6].textContent = 'IS ITSELF JUST ANOTHER LINE.';
        if (opts.onState) {
          opts.onState({ stage: 'done', ok: false, station: station, dn: dn });
        }
        return;
      }

      var line = office.lines[result.lineId];
      var cos = (cfg.classesOfService.filter(function (c) {
        return c.code === line.cos;
      })[0] || {}).name || line.cos;

      outLines[0].textContent = dn;
      outLines[1].textContent = 'LINE LINK FRAME ' + line.llf;
      outLines[2].textContent = 'VERTICAL GROUP ' + String(line.verticalGroup).padStart(2, '0');
      outLines[3].textContent = 'VERTICAL FILE ' + line.verticalFile;
      outLines[4].textContent = 'HORIZONTAL GROUP ' + line.lineSwitch;
      outLines[5].textContent = (line.cos === '2P' ? 'PARTY LINE RINGING' : 'INDIVIDUAL RINGING');
      outLines[6].textContent = (line.cos === 'PBX'
        ? 'TERMINAL HUNTING: YES'
        : 'TERMINAL HUNTING: NO');
      outLines[1].style.fill = 'var(--signal)';

      if (opts.onState) {
        opts.onState({
          stage: 'done', ok: true, station: station, dn: dn, line: line, cos: cos
        });
      }
    }

    d.mount(mount, root);
    render();

    return {
      press: function (n) {
        if (digits.length >= 4) digits = [];
        digits.push(n);
        render();
      },
      clear: function () { digits = []; render(); },
      dial: function (station) {
        var s = String(station).padStart(4, '0').slice(-4);
        digits = s.split('').map(Number);
        render();
      },
      get digits() { return digits.slice(); }
    };
  }

  /* ------------------------------------------------------------------ *
   * Terminal hunting (BSP 4.30).
   *
   *   "A customer who has more than one terminating line is assigned one
   *    directory number per line, with usually only the lowest number listed
   *    in the directory... If the listed number is called and is busy, the
   *    marker tests the next higher number in the group and completes the
   *    call to the lowest idle number."
   * ------------------------------------------------------------------ */

  var HUNT_CASES = {
    free: {
      btn: 'LISTED FREE', label: 'The listed number is idle',
      busy: [],
      text: 'Nothing to hunt for. The number group says this is a terminal hunting ' +
            'group, the marker tests the listed number, finds it idle, and completes ' +
            'the call there.'
    },
    some: {
      btn: 'LISTED BUSY', label: 'The listed number is busy',
      busy: [0, 1, 2],
      text: 'The listed number is busy, so the marker tests the next higher number, ' +
            'and the next, and completes the call to the lowest idle one. The caller ' +
            'dialled the published number and reached a different line entirely, which ' +
            'is the whole point of a PBX.'
    },
    all: {
      btn: 'ALL BUSY', label: 'Every line in the group is busy',
      busy: [0, 1, 2, 3, 4, 5, 6, 7],
      text: 'Only when every number in the group is busy does the caller get a busy ' +
            'signal. The marker has tested all eight and has nothing left to offer.'
    }
  };

  function huntingGroupView(mount) {
    var VW = 880, VH = 170;
    var CW = 86, GAP = 10, X0 = 36, Y = 54, CH = 62;
    var GROUP = 8;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'Terminal hunting through a group of consecutively numbered lines'
    });

    root.appendChild(svg('text', {
      x: X0, y: 26, class: 'lbl',
      text: 'ONE PBX, EIGHT CONSECUTIVE NUMBERS, ONE OF THEM IN THE DIRECTORY'
    }));

    var cells = [];
    for (var i = 0; i < GROUP; i++) {
      var x = X0 + i * (CW + GAP);
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: x, y: Y, width: CW, height: CH, rx: 2,
        fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1
      }));
      g.appendChild(svg('text', {
        x: x + CW / 2, y: Y + 24, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 11, text: '634-21' + String(40 + i).slice(-2)
      }));
      var state = svg('text', {
        x: x + CW / 2, y: Y + 42, 'text-anchor': 'middle', 'font-size': 8, text: 'IDLE'
      });
      g.appendChild(state);
      if (i === 0) {
        g.appendChild(svg('text', {
          x: x + CW / 2, y: Y + 56, 'text-anchor': 'middle', 'font-size': 7,
          text: 'LISTED'
        }));
      }
      root.appendChild(g);
      cells.push({ node: g, state: state, x: x });
    }

    var marker = svg('text', {
      x: X0, y: Y + CH + 24, 'font-size': 8, class: 'lbl', text: ''
    });
    root.appendChild(marker);

    function show(key) {
      var c = HUNT_CASES[key] || HUNT_CASES.free;
      var landed = -1;
      cells.forEach(function (cell, i) {
        var busy = c.busy.indexOf(i) >= 0;
        if (!busy && landed < 0) landed = i;
        var tested = i <= (landed < 0 ? GROUP - 1 : landed);
        cell.state.textContent = busy ? 'BUSY' : 'IDLE';
        var rect = cell.node.querySelector('rect');
        if (!busy && i === landed) {
          rect.style.stroke = 'var(--signal)';
          rect.style.strokeWidth = 2;
          rect.style.fill = 'var(--signal-wash)';
          cell.state.textContent = 'CALL LANDS HERE';
        } else {
          rect.style.stroke = busy && tested ? 'var(--rule)' : 'var(--rule)';
          rect.style.strokeWidth = 1;
          rect.style.fill = 'var(--paper-2)';
        }
        cell.node.style.opacity = tested ? 1 : 0.4;
      });
      marker.textContent = landed < 0
        ? 'ALL EIGHT TESTED AND BUSY \u2014 BUSY SIGNAL TO THE CALLER'
        : 'MARKER TESTED ' + (landed + 1) + ' NUMBER' + (landed ? 'S' : '') +
          ' AND TOOK THE LOWEST IDLE ONE';
      return c;
    }

    d.mount(mount, root);
    return { cases: HUNT_CASES, show: show };
  }

  XB.ui = XB.ui || {};
  XB.ui.numberGroupView = numberGroupView;
  XB.ui.huntingGroupView = huntingGroupView;
})(window.XB = window.XB || {});
