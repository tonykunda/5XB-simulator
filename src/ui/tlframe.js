/*
 * The trunk link frame, from BSP 958-110-100 2.25-2.31 (Figs 9, 10, 11).
 *
 * Two things here.
 *
 * The frame is the line link frame turned inside out, and 2.25 says so almost
 * in passing: "The trunk links connect the junctor switch verticals to the
 * trunk switch verticals; line links connect line switch horizontal to junctor
 * switch horizontal." Everything that sat on a vertical over on Sheet 14 sits
 * on a horizontal here. Even the way the two frames reach their junctor counts
 * is mirrored: the line link frame gets 100 by giving half a switch per level
 * to junctors, the trunk link frame gets 200 by splitting the horizontal
 * multiple of each switch into left and right halves (2.26).
 *
 * And then the trunk switch itself, which is the best mechanism on the sheet.
 * It is a 6-wire switch, and 2.30-2.31:
 *
 *   "Each switch has appearances for 16 trunks on 8 levels on horizontals. On
 *    levels 2 through 9, the 6-wire switches of each level terminate on two
 *    3-wire trunks."
 *
 *   "Each operation of the trunk switch requires two selecting magnet
 *    operations ... The levels 0 and 1 are directing levels. The eight
 *    appearances on each switch that are selected by horizontal 0 are called A
 *    appearances and those selected by horizontal 1 are called B appearances."
 *
 * Two of the ten levels carry no trunks at all. They are address, not path.
 * Spend them, and each remaining level carries two trunks instead of one: 16
 * per switch rather than 10, at the price of a second magnet operation.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — the same frame, inside out
   * ------------------------------------------------------------------ */

  var MIRROR = {
    verticals: {
      btn: 'DOWN',
      llf: 'LINES AND JUNCTORS', tlf: 'TRUNK LINKS',
      llfAxis: 'v', tlfAxis: 'v', llfOn: 'both', tlfOn: 'link',
      text: 'On a line link frame the customer lines sit on the verticals of the line ' +
            'switches and the junctors on the verticals of the junctor switches. On a ' +
            'trunk link frame the verticals carry neither: they carry the trunk links ' +
            'running between the two sets of switches.'
    },
    horizontals: {
      btn: 'ACROSS',
      llf: 'LINE LINKS', tlf: 'TRUNKS AND JUNCTORS',
      llfAxis: 'h', tlfAxis: 'h', llfOn: 'link', tlfOn: 'both',
      text: 'And the other way round. Line links join a line switch horizontal to a ' +
            'junctor switch horizontal, while on the trunk link frame it is the trunks ' +
            'and the junctors themselves that land on horizontals. Everything that was ' +
            'a vertical is a horizontal, and the reverse.'
    },
    counts: {
      btn: 'COUNTS',
      llf: '100 JUNCTORS', tlf: '200 JUNCTORS',
      llfAxis: 'v', tlfAxis: 'h', llfOn: 'junc', tlfOn: 'junc',
      text: 'Even the arithmetic is mirrored. The line link frame gets its hundred ' +
            'junctors by giving half a switch on each of ten levels to junctor ' +
            'verticals. The trunk link frame gets two hundred by splitting the ' +
            'horizontal multiple of each of ten switches into left and right halves, ' +
            'twenty junctors to a switch. Which is why offices run about two line link ' +
            'frames to every trunk link frame.'
    }
  };

  function mirrorView(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 322;
    var G = 112;                       // a switch, drawn as a square of lines
    var PANEL = [
      { x: 24, title: 'LINE LINK FRAME', a: 'LINE SWITCHES', b: 'JUNCTOR SWITCHES' },
      { x: 496, title: 'TRUNK LINK FRAME', a: 'JUNCTOR SWITCHES', b: 'TRUNK SWITCHES' }
    ];

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'The line link frame and the trunk link frame, with their axes swapped'
    });
    var layer = svg('g', null);
    root.appendChild(layer);

    var key = 'verticals';

    // A switch as a grid; `hot` says which axis to draw heavy.
    function grid(x, y, hot) {
      var g = svg('g', null);
      g.appendChild(svg('rect', {
        x: x, y: y, width: G, height: G, rx: 1,
        fill: 'var(--paper)', stroke: 'var(--rule)', 'stroke-width': 1
      }));
      for (var i = 1; i < 7; i++) {
        var p = x + (G / 7) * i;
        g.appendChild(svg('path', {
          d: 'M' + p + ' ' + y + ' V' + (y + G), fill: 'none',
          stroke: hot === 'v' ? 'var(--signal)' : 'var(--rule-soft)',
          'stroke-width': hot === 'v' ? 2 : 0.7
        }));
        var q = y + (G / 7) * i;
        g.appendChild(svg('path', {
          d: 'M' + x + ' ' + q + ' H' + (x + G), fill: 'none',
          stroke: hot === 'h' ? 'var(--signal)' : 'var(--rule-soft)',
          'stroke-width': hot === 'h' ? 2 : 0.7
        }));
      }
      layer.appendChild(g);
    }

    function render() {
      var m = MIRROR[key];
      d.clear(layer);

      PANEL.forEach(function (p, i) {
        var isLLF = i === 0;
        var axis = isLLF ? m.llfAxis : m.tlfAxis;
        var on = isLLF ? m.llfOn : m.tlfOn;
        var ax = p.x + 38, bx = p.x + 258, gy = 120;

        layer.appendChild(svg('text', {
          x: p.x + 220, y: 34, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 11, text: p.title
        }));
        var lbl = svg('text', {
          x: p.x + 220, y: 52, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 9.5, text: (isLLF ? m.llf : m.tlf)
        });
        lbl.style.fill = 'var(--signal)';
        layer.appendChild(lbl);

        // the two sets of switches, with the active axis drawn heavy. Junctors
        // sit on the second set of switches on a line link frame and the first
        // set on a trunk link frame.
        var juncIsFirst = !isLLF;
        grid(ax, gy, on === 'both' || (on === 'junc' && juncIsFirst) ? axis : null);
        grid(bx, gy, on === 'both' || (on === 'junc' && !juncIsFirst) ? axis : null);
        // above the grids on both panels, so the link bundles have the space
        // below to themselves
        layer.appendChild(svg('text', {
          x: ax + G / 2, y: gy - 10, 'text-anchor': 'middle', 'font-size': 8,
          text: p.a
        }));
        layer.appendChild(svg('text', {
          x: bx + G / 2, y: gy - 10, 'text-anchor': 'middle', 'font-size': 8,
          text: p.b
        }));

        // the links between them: horizontal runs on the LLF, vertical on the TLF
        var linkHot = on === 'link';
        if (isLLF) {
          for (var k = 0; k < 4; k++) {
            var ly = gy + 22 + k * 24;
            layer.appendChild(svg('path', {
              d: 'M' + (ax + G) + ' ' + ly + ' H' + bx, fill: 'none',
              stroke: linkHot ? 'var(--signal)' : 'var(--rule)',
              'stroke-width': linkHot ? 2.2 : 1
            }));
          }
          layer.appendChild(svg('text', {
            x: (ax + G + bx) / 2, y: gy + G + 18, 'text-anchor': 'middle',
            'font-size': 7.5, text: 'LINE LINKS'
          }));
        } else {
          // drawn dropping out of one switch and up into the other, so the
          // vertical sense is visible even though the frames sit side by side
          for (var k2 = 0; k2 < 4; k2++) {
            var lx = ax + 24 + k2 * 22;
            layer.appendChild(svg('path', {
              d: 'M' + lx + ' ' + (gy + G) + ' V' + (gy + G + 34) + ' H' +
                 (bx + 24 + k2 * 22) + ' V' + (gy + G),
              fill: 'none',
              stroke: linkHot ? 'var(--signal)' : 'var(--rule)',
              'stroke-width': linkHot ? 2.2 : 1
            }));
          }
          layer.appendChild(svg('text', {
            x: (ax + G + bx) / 2, y: gy + G + 52, 'text-anchor': 'middle',
            'font-size': 7.5, text: 'TRUNK LINKS'
          }));
        }
      });

      // the seam between the two halves of the sheet
      layer.appendChild(svg('path', {
        d: 'M' + (VW / 2 - 8) + ' 62 V' + (VH - 26),
        stroke: 'var(--rule-soft)', 'stroke-width': 1, fill: 'none',
        'stroke-dasharray': '3 4'
      }));

      if (opts.onPick) opts.onPick(m, key);
    }

    d.mount(mount, root);
    render();

    return {
      callers: MIRROR,
      show: function (k) { key = k; render(); },
      get key() { return key; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — two selecting magnets to reach one trunk
   * ------------------------------------------------------------------ */

  var PICK = [
    { name: 'A trunk link arrives', lit: [], mag: null,
      text: 'The marker has a trunk link and wants a particular trunk on this switch. ' +
            'The link comes in on a vertical, and that vertical carries six wires ' +
            'rather than the usual three.' },
    { name: 'First selecting magnet', lit: ['direct'], mag: 'direct',
      text: 'Levels 0 and 1 are directing levels. They hold no trunks at all. Operating ' +
            'one of them points the trunk link at one or other of the two 3-wire ' +
            'connections inside that six-wire vertical.' },
    { name: 'Second selecting magnet', lit: ['direct', 'level'], mag: 'level',
      text: 'Then the selecting magnet for the level where the trunk actually appears. ' +
            'Two magnet operations for one connection, where every other switch in the ' +
            'office manages with one.' },
    { name: 'Connected', lit: ['direct', 'level', 'trunk'], mag: null,
      text: 'The trunk is reached. Eight levels carrying two trunks each is sixteen ' +
            'trunks on a switch, and ten trunk switches to a frame is a hundred and ' +
            'sixty trunk positions.' }
  ];

  function trunkSwitchView(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 362;
    var LEV = 10, LH = 24, GAP = 3;
    var Y0 = 54, X0 = 252, ROWW = 520;
    var VERT = X0 - 64;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A trunk switch with two directing levels and eight trunk levels'
    });
    var layer = svg('g', null);
    root.appendChild(layer);

    var idx = 0, side = 'A', level = 5;

    function render() {
      var s = PICK[idx];
      d.clear(layer);
      var directLevel = side === 'A' ? 0 : 1;

      layer.appendChild(svg('text', {
        x: X0, y: 30, class: 'lbl-b', 'font-size': 11,
        text: 'ONE TRUNK SWITCH \u2014 6-WIRE, SIXTEEN TRUNK APPEARANCES'
      }));

      // the trunk link, on its six-wire vertical
      var vOn = idx >= 0;
      layer.appendChild(svg('path', {
        d: 'M' + VERT + ' ' + (Y0 - 8) + ' V' + (Y0 + LEV * (LH + GAP) + 6),
        stroke: vOn ? 'var(--signal)' : 'var(--rule)', 'stroke-width': 3, fill: 'none'
      }));
      layer.appendChild(svg('text', {
        x: VERT - 8, y: Y0 + 40, 'text-anchor': 'end', class: 'lbl-b', 'font-size': 8.5,
        text: 'TRUNK LINK'
      }));
      layer.appendChild(svg('text', {
        x: VERT - 8, y: Y0 + 52, 'text-anchor': 'end', 'font-size': 7.5,
        text: 'on a 6-wire vertical'
      }));

      for (var L = 0; L < LEV; L++) {
        var y = Y0 + L * (LH + GAP);
        var directing = L < 2;
        var isDirect = directing && L === directLevel && s.lit.indexOf('direct') >= 0;
        var isLevel = !directing && L === level && s.lit.indexOf('level') >= 0;
        var hot = isDirect || isLevel;

        layer.appendChild(svg('rect', {
          x: X0, y: y, width: ROWW, height: LH, rx: 1,
          fill: directing ? 'var(--paper-2)' : 'var(--paper)',
          stroke: hot ? 'var(--signal)' : 'var(--rule-soft)',
          'stroke-width': hot ? 2.2 : 0.8
        }));
        layer.appendChild(svg('text', {
          x: X0 - 12, y: y + 16, 'text-anchor': 'end', 'font-size': 8,
          text: 'LEVEL ' + L
        }));

        if (directing) {
          var dt = svg('text', {
            x: X0 + 12, y: y + 16, class: 'lbl-b', 'font-size': 8.5,
            text: 'DIRECTING LEVEL \u2014 NO TRUNKS \u00B7 SELECTS THE ' +
                  (L === 0 ? 'A' : 'B') + ' APPEARANCES'
          });
          if (isDirect) dt.style.fill = 'var(--signal)';
          layer.appendChild(dt);
        } else {
          // two 3-wire trunks share each level's six wires
          ['A', 'B'].forEach(function (half, hi) {
            var bw = ROWW / 2 - 14;
            var bx = X0 + 8 + hi * (ROWW / 2);
            var reached = s.lit.indexOf('trunk') >= 0 && L === level && half === side;
            layer.appendChild(svg('rect', {
              x: bx, y: y + 4, width: bw, height: LH - 8, rx: 1,
              fill: reached ? 'var(--signal)' : 'var(--paper-2)',
              stroke: reached ? 'var(--signal)' : 'var(--rule-soft)',
              'stroke-width': reached ? 1.8 : 0.7
            }));
            var tt = svg('text', {
              x: bx + bw / 2, y: y + 17, 'text-anchor': 'middle', 'font-size': 7.5,
              text: half + ' APPEARANCE \u00B7 3-WIRE TRUNK'
            });
            if (reached) tt.style.fill = 'var(--paper)';
            layer.appendChild(tt);
          });
        }

        // the selecting magnet being operated this step
        if (hot) {
          layer.appendChild(svg('circle', {
            cx: X0 + ROWW + 18, cy: y + LH / 2, r: 5, fill: 'var(--signal)'
          }));
          layer.appendChild(svg('text', {
            x: X0 + ROWW + 30, y: y + LH / 2 + 3, 'font-size': 7.5,
            text: isDirect ? 'SELECTING MAGNET 1' : 'SELECTING MAGNET 2'
          }));
        }
      }

      layer.appendChild(svg('text', {
        x: X0, y: VH - 14, class: 'lbl-b', 'font-size': 10,
        text: '8 LEVELS \u00D7 2 TRUNKS = 16 ON THIS SWITCH \u00B7 \u00D7 10 SWITCHES = ' +
              '160 TRUNK POSITIONS ON THE FRAME'
      }));

      if (opts.onStep) opts.onStep(s, idx, PICK.length, side);
    }

    d.mount(mount, root);
    render();

    return {
      steps: PICK,
      go: function (i) { idx = Math.max(0, Math.min(PICK.length - 1, i)); render(); },
      setSide: function (v) { side = v; render(); },
      get idx() { return idx; },
      get side() { return side; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.mirrorView = mirrorView;
  XB.ui.trunkSwitchView = trunkSwitchView;
})(window.XB = window.XB || {});
