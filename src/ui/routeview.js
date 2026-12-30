/*
 * Direct and alternate routes, from BSP 958-110-100 4.176-4.183.
 *
 * Two facts, and the first is the kind of constraint that only shows up in a
 * machine this literal.
 *
 * HOW WIDE A ROUTE CAN BE (4.177-4.179). The marker checks whether a trunk
 * link frame holds idle trunks before seizing it, and once it has seized one
 * it "can test a maximum of 20 trunks at a time on the frame". So a frame
 * carries at most 20 trunks of any one route, and
 *
 *     trunks per route  =  20  x  number of trunk link frames
 *
 * The practice's own example: five frames, and "the marker can determine if
 * any of 100 trunks to office Y are idle by the single trunk link frame test".
 * The width of a road between two towns, set by how many things one relay set
 * can look at simultaneously.
 *
 * Past 100 you may go to 200, but only as two subgroups of at most 100, "a
 * maximum of 20 trunks of each subgroup on a frame" (4.178). A subgroup cannot
 * exceed 100 "because the marker is limited to testing 20 trunks after the
 * frame has been seized" (4.179), so 200 is a ceiling and no number of extra
 * frames lifts it. The marker alternates between subgroups call by call, and
 * if the one it tried has nothing, it tries the other "in an effort to
 * complete the call successfully before routing it to overflow".
 *
 * WHAT HAPPENS WHEN IT IS FULL (4.180-4.183). Office X always tries the direct
 * group first, and 4.180 names the reason without apology: "therefore, the
 * high load on that group keeps it working efficiently". Running the expensive
 * direct trunks hot is the point, and the spill goes to tandem. Direct, then
 * first alternate, then second, then third -- "three alternate routes in
 * addition to the direct route" -- and then overflow tone.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — twenty at a time
   * ------------------------------------------------------------------ */

  var CASES = {
    two: {
      btn: '2 FRAMES', frames: 2, sub: 1,
      name: 'Two trunk link frames',
      text: 'Twenty trunks of this route on each frame, so forty trunks to office Y and ' +
            'no more. Not because forty is enough, and not because cable is dear, but ' +
            'because a marker can only look at twenty at once and there are only two ' +
            'frames to look at.'
    },
    five: {
      btn: '5 FRAMES', frames: 5, sub: 1,
      name: 'Five frames, the practice\u2019s own example',
      text: 'A hundred trunks, and the sentence in the practice is the one worth keeping: ' +
            'the marker can determine if any of the hundred trunks to office Y are idle by ' +
            'the single trunk link frame test. One test, a hundred answers.'
    },
    subs: {
      btn: 'TWO SUBGROUPS', frames: 5, sub: 2,
      name: 'More than a hundred, so split it',
      text: 'Past a hundred you may go to two hundred, but only as two subgroups of at ' +
            'most a hundred, spread over the same five frames with twenty of each ' +
            'subgroup per frame. The marker takes one subgroup on this call and the other ' +
            'on the next, and if the one it picked has nothing idle it tries the other ' +
            'before giving up.'
    },
    ceiling: {
      btn: '10 FRAMES', frames: 10, sub: 2,
      name: 'Ten frames, and still two hundred',
      text: 'Adding frames stops helping. A subgroup may not exceed a hundred, because ' +
            'the marker is limited to testing twenty trunks after the frame has been ' +
            'seized, and there are only two subgroups. Two hundred trunks is where this ' +
            'route ends, whatever else you build.'
    }
  };

  function routeWidth(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 374;
    var Y0 = 96, CELL = 9, GAPY = 1;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'Trunks of one route spread across trunk link frames, twenty to a frame'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var sel = 'five';

    function render() {
      var c = CASES[sel];
      d.clear(layer);

      // 20 of each subgroup per frame, but no subgroup past 100
      var perSub = Math.min(20 * c.frames, 100);
      var total = perSub * c.sub;
      var rowsPerFrame = Math.min(20, Math.ceil(perSub / c.frames));

      // widen the columns when there are few frames, so two frames still read
      // as a drawing rather than a pair of matchsticks
      var pitch = Math.min(150, 760 / c.frames);
      var colSpan = pitch * 0.7;
      var colW = c.sub > 1 ? Math.min((colSpan - 6) / 2, 40) : Math.min(colSpan, 56);
      var blockW = (c.frames - 1) * pitch + colW * c.sub + (c.sub > 1 ? 6 : 0);
      var X0 = Math.max(60, (VW - blockW) / 2);

      for (var f = 0; f < c.frames; f++) {
        var fx = X0 + f * pitch;
        layer.appendChild(svg('text', {
          x: fx + colW * c.sub / 2 + (c.sub > 1 ? 3 : 0), y: Y0 - 28,
          'text-anchor': 'middle', 'font-size': 6.8, text: 'TLF ' + f
        }));
        for (var g = 0; g < c.sub; g++) {
          for (var i = 0; i < rowsPerFrame; i++) {
            var x = fx + g * (colW + 6);
            var y = Y0 + i * (CELL + GAPY);
            layer.appendChild(svg('rect', {
              x: x, y: y, width: colW, height: CELL, rx: 1,
              fill: g === 0 ? 'var(--signal)' : 'var(--paper)',
              stroke: 'var(--signal)', 'stroke-width': g === 0 ? 0 : 1,
              opacity: g === 0 ? 0.92 : 0.9
            }));
          }
          if (c.sub > 1 && f === 0) {
            layer.appendChild(svg('text', {
              x: fx + g * (colW + 6) + colW / 2, y: Y0 - 14, 'text-anchor': 'middle',
              class: 'lbl-b', 'font-size': 6.6, text: g === 0 ? 'A' : 'B'
            }));
          }
        }
      }

      var brY = Y0 + rowsPerFrame * (CELL + GAPY) + 10;
      var brX2 = X0 + (c.frames - 1) * pitch + colW * c.sub + (c.sub > 1 ? 6 : 0);
      layer.appendChild(svg('path', {
        d: 'M' + X0 + ' ' + (brY + 7) + ' V' + brY + ' H' + brX2 + ' V' + (brY + 7),
        fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1
      }));
      layer.appendChild(svg('text', {
        x: (X0 + brX2) / 2, y: brY + 24, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 10, text: total + ' TRUNKS TO OFFICE Y'
      }));
      layer.appendChild(svg('text', {
        x: (X0 + brX2) / 2, y: brY + 40, 'text-anchor': 'middle', 'font-size': 7.5,
        text: c.sub > 1
          ? '20 of each subgroup to a frame, and no subgroup past 100'
          : '20 of this route to a frame, across ' + c.frames + ' frames'
      }));

      layer.appendChild(svg('text', {
        x: 60, y: 32, class: 'lbl-b', 'font-size': 9,
        text: 'ONE ROUTE, OFFICE X TO OFFICE Y'
      }));
      layer.appendChild(svg('text', {
        x: 60, y: 48, 'font-size': 7.5,
        text: 'the marker tests a frame before seizing it, then at most twenty trunks on it'
      }));

      layer.appendChild(svg('text', {
        x: VW / 2, y: VH - 10, 'text-anchor': 'middle', 'font-size': 7.5,
        text: '20 \u00D7 ' + c.frames + ' FRAMES' +
              (c.sub > 1 ? ' \u00D7 2 SUBGROUPS' : '') +
              ', CAPPED AT 100 TO A SUBGROUP \u00B7 ' + total
      }));

      if (opts.onPick) opts.onPick(c, sel);
    }

    d.mount(mount, root);
    render();
    return {
      views: CASES,
      show: function (k) { if (CASES[k]) { sel = k; render(); } },
      get key() { return sel; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — the ladder
   * ------------------------------------------------------------------ */

  var ROUTES = [
    { key: 'direct', label: 'DIRECT TRUNKS', via: '' },
    { key: 'alt1', label: 'FIRST ALTERNATE', via: 'tandem office 1' },
    { key: 'alt2', label: 'SECOND ALTERNATE', via: 'tandem office 2' },
    { key: 'alt3', label: 'THIRD ALTERNATE', via: 'tandem office 3' }
  ];

  var LADDER = [
    { busy: 0, take: 0, name: 'Always the direct group first',
      text: 'Office X tries the direct trunks to office Y before anything else, every ' +
            'time. The practice gives the reason plainly: the high load on that group ' +
            'keeps it working efficiently. Running the expensive trunks hot is not a ' +
            'side effect, it is the design.' },
    { busy: 1, take: 1, name: 'Direct all busy, so tandem',
      text: 'The marker still tries the direct group, and still finds every trunk busy. ' +
            'Only then does it complete the call over the alternate route, as a tandem ' +
            'call, through tandem office 1. The spill is where the tandem offices of ' +
            'Sheet 18 earn their keep.' },
    { busy: 2, take: 2, name: 'And the one after that',
      text: 'When the direct route and the first alternate both test busy, additional ' +
            'calls go through tandem office 2. Each rung is a longer way round for the ' +
            'same conversation, and the customer hears nothing of it.' },
    { busy: 3, take: 3, name: 'The last rung',
      text: 'A No. 5 crossbar can hold three alternate routes in addition to the direct ' +
            'one. This is the last of them, and the longest way round that this office ' +
            'knows how to take.' },
    { busy: 4, take: -1, name: 'Overflow tone',
      text: 'Four routes tried, nothing idle on any of them, and the office gives up and ' +
            'tells the truth. Overflow tone goes back to the calling customer, which is ' +
            'the sound of every road between two towns being full at once.' }
  ];

  function routeLadder(mount, opts) {
    opts = opts || {};
    var W = 960, H = 326;
    var X = { x: 34, y: 120, w: 128, h: 70 };
    var Y = { x: 798, y: 120, w: 128, h: 70 };
    var LX = 250, LW = 460, LY = 56, LH = 44;

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'A call trying the direct route and then three alternates in turn'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var idx = 0;

    function render() {
      var s = LADDER[idx];
      d.clear(layer);

      [[X, 'OFFICE X', 'calling'], [Y, 'OFFICE Y', 'called']].forEach(function (p) {
        layer.appendChild(svg('rect', {
          x: p[0].x, y: p[0].y, width: p[0].w, height: p[0].h, rx: 2,
          fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.3
        }));
        layer.appendChild(svg('text', {
          x: p[0].x + p[0].w / 2, y: p[0].y + 32, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 9, text: p[1]
        }));
        layer.appendChild(svg('text', {
          x: p[0].x + p[0].w / 2, y: p[0].y + 46, 'text-anchor': 'middle',
          'font-size': 7, text: p[2]
        }));
      });

      ROUTES.forEach(function (r, i) {
        var y = LY + i * LH;
        var full = i < s.busy, taken = i === s.take;
        layer.appendChild(svg('path', {
          d: 'M' + (X.x + X.w) + ' ' + (X.y + 18) + ' H' + (LX - 20) + ' V' + (y + 14) +
             ' H' + LX,
          fill: 'none', stroke: taken ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': taken ? 2.2 : 1, opacity: taken ? 1 : 0.3
        }));
        layer.appendChild(svg('path', {
          d: 'M' + (LX + LW) + ' ' + (y + 14) + ' H' + (Y.x - 20) + ' V' + (Y.y + 18) +
             ' H' + Y.x,
          fill: 'none', stroke: taken ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': taken ? 2.2 : 1, opacity: taken ? 1 : 0.3
        }));
        layer.appendChild(svg('rect', {
          x: LX, y: y, width: LW, height: 28, rx: 2,
          fill: taken ? 'var(--signal-wash)' : 'var(--paper-2)',
          stroke: taken ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': taken ? 2.2 : 1.1, opacity: full ? 0.5 : 1
        }));
        layer.appendChild(svg('text', {
          x: LX + 12, y: y + 18, class: 'lbl-b', 'font-size': 8,
          text: r.label, opacity: full ? 0.6 : 1
        }));
        if (r.via) layer.appendChild(svg('text', {
          x: LX + 150, y: y + 18, 'font-size': 7.4, text: 'via ' + r.via,
          opacity: full ? 0.6 : 1
        }));
        var tag = full ? 'ALL TRUNKS BUSY' : (taken ? 'TAKEN' : 'IDLE TRUNKS');
        var tt = svg('text', {
          x: LX + LW - 12, y: y + 18, 'text-anchor': 'end', class: 'lbl-b',
          'font-size': 7.4, text: tag, opacity: full ? 0.7 : 1
        });
        if (taken) tt.style.fill = 'var(--signal)';
        layer.appendChild(tt);
      });

      if (s.take < 0) {
        var oy = LY + ROUTES.length * LH + 8;
        layer.appendChild(svg('rect', {
          x: LX, y: oy, width: LW, height: 30, rx: 2,
          fill: 'var(--paper)', stroke: 'var(--signal)', 'stroke-width': 2,
          'stroke-dasharray': '5 3'
        }));
        var ot = svg('text', {
          x: LX + LW / 2, y: oy + 19, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 9, text: 'OVERFLOW TONE, BACK TO THE CALLING CUSTOMER'
        });
        ot.style.fill = 'var(--signal)';
        layer.appendChild(ot);
      }

      layer.appendChild(svg('text', {
        x: W / 2, y: H - 10, 'text-anchor': 'middle', 'font-size': 7.5,
        text: 'THREE ALTERNATE ROUTES IN ADDITION TO THE DIRECT ROUTE, AND THEN NO MORE'
      }));

      if (opts.onStep) opts.onStep(s, idx, LADDER.length);
    }

    d.mount(mount, root);
    render();
    return {
      steps: LADDER,
      go: function (i) { idx = Math.max(0, Math.min(LADDER.length - 1, i)); render(); },
      get idx() { return idx; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.routeWidth = routeWidth;
  XB.ui.routeLadder = routeLadder;
})(window.XB = window.XB || {});
