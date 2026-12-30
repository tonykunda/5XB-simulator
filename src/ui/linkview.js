/*
 * Link distribution, after BSP 958-110-100 Figs. 5 and 10.
 *
 * Ten switches along the top, ten along the bottom, and the links between
 * them. Each switch shows its ports: ten of them on a line link frame, twenty
 * on a trunk link frame, where the switch is split into left and right halves.
 *
 * Both frames are wired to the same rule, and the practice states it twice:
 *
 *   "Any particular line link can be readily traced because the line switch
 *    horizontal number of each line link is the same as the junctor switch
 *    number and the junctor switch horizontal number of each line link is the
 *    same as the line switch number."                              (BSP 2.15)
 *
 *   "The vertical number at one end of a link is always the same as the switch
 *    number at the other end of the link. In addition, a vertical on the left
 *    half of a switch is always connected to a vertical on the left half of
 *    the switch at the other end of the link."                     (BSP 2.27)
 *
 * So a link from switch i, port j lands on switch j at port i. The two numbers
 * trade places. Pick a switch and all its links arrive at the SAME port on ten
 * different switches, which is what makes the rule obvious rather than merely
 * stated. On the trunk side the halves never mix, so the same fan happens
 * twice over, once in each half.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  var N = 10;

  function linkView(mount, opts) {
    opts = opts || {};
    var halves = opts.halves || 1;
    var topName = opts.topName || 'LINE SWITCH';
    var botName = opts.botName || 'JUNCTOR SWITCH';
    var inLabel = opts.inLabel || '290 CUSTOMER LINES, 29 TO A SWITCH';
    var outLabel = opts.outLabel ||
      '100 JUNCTORS, TEN TO A SWITCH, OUT TO THE TRUNK LINK FRAMES';
    var linkName = opts.linkName || 'LINE LINK';

    // A split switch needs room for twice the ports plus the gap between
    // halves, so the trunk link frame is drawn on a wider grid.
    var BW = halves === 2 ? 88 : 66;
    var COL = BW + 18, BX = 36, BH = 88;
    var TOP_Y = 76, BOT_Y = 362;
    var W = BX + N * COL + 26, H = 524;
    var HALF_GAP = 10;
    var innerW = BW - 10;
    var halfW = (innerW - (halves - 1) * HALF_GAP) / halves;

    function portX(block, k, half) {
      var step = halfW / (N - 1);
      return block + 5 + half * (halfW + HALF_GAP) + k * step;
    }

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      role: 'img',
      'aria-label': linkName + ' distribution between ten ' + topName.toLowerCase() +
        'es and ten ' + botName.toLowerCase() + 'es'
    });

    // ---- the links, drawn first so the blocks sit on top ------------------
    var links = {};
    var faint = svg('g', { opacity: 0.3 });
    var lit = svg('g', null);
    root.appendChild(faint);

    for (var i = 0; i < N; i++) {
      for (var j = 0; j < N; j++) {
        for (var h = 0; h < halves; h++) {
          var x1 = portX(BX + i * COL, j, h), y1 = TOP_Y + BH;
          var x2 = portX(BX + j * COL, i, h), y2 = BOT_Y;
          var mid = (y1 + y2) / 2;
          var dstr = 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + mid + ' ' +
                     x2 + ' ' + mid + ' ' + x2 + ' ' + y2;
          faint.appendChild(svg('path', {
            d: dstr, fill: 'none', stroke: 'var(--rule-soft)', 'stroke-width': 0.5
          }));
          links[i + ':' + j + ':' + h] = dstr;
        }
      }
    }
    root.appendChild(lit);

    // ---- switch blocks ---------------------------------------------------
    function blocks(y, isTop) {
      var out = [];
      for (var s = 0; s < N; s++) {
        var bx = BX + s * COL;
        var g = svg('g', null);
        g.appendChild(svg('rect', {
          x: bx, y: y, width: BW, height: BH, rx: 2,
          fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1
        }));
        for (var hh = 0; hh < N; hh++) {
          var hy = y + 10 + hh * ((BH - 20) / (N - 1));
          g.appendChild(svg('path', {
            d: 'M' + (bx + 4) + ' ' + hy + ' H' + (bx + BW - 4),
            stroke: 'var(--rule-soft)', 'stroke-width': 0.6, fill: 'none'
          }));
        }
        // the divider and L / R marks on a split switch
        if (halves === 2) {
          var dx = bx + 5 + halfW + HALF_GAP / 2;
          g.appendChild(svg('path', {
            d: 'M' + dx + ' ' + (y + 4) + ' V' + (y + BH - 4),
            stroke: 'var(--rule)', 'stroke-width': 0.8, fill: 'none',
            'stroke-dasharray': '3 3'
          }));
          g.appendChild(svg('text', {
            x: bx + 5 + halfW / 2, y: isTop ? y + BH - 5 : y + 12,
            'text-anchor': 'middle', 'font-size': 7, text: 'L'
          }));
          g.appendChild(svg('text', {
            x: bx + 5 + halfW + HALF_GAP + halfW / 2, y: isTop ? y + BH - 5 : y + 12,
            'text-anchor': 'middle', 'font-size': 7, text: 'R'
          }));
        }
        g.appendChild(svg('text', {
          x: bx + BW / 2, y: y + BH / 2 + 4, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 13, text: String(s)
        }));
        var py = isTop ? y + BH : y;
        for (var hf = 0; hf < halves; hf++) {
          for (var k = 0; k < N; k++) {
            g.appendChild(svg('circle', {
              cx: portX(bx, k, hf), cy: py, r: 1.3, fill: 'var(--rule)'
            }));
          }
        }
        g.style.cursor = 'pointer';
        root.appendChild(g);
        out.push({ node: g, index: s });
      }
      return out;
    }

    var topBlocks = blocks(TOP_Y, true);
    var botBlocks = blocks(BOT_Y, false);

    // ---- framing labels ---------------------------------------------------
    root.appendChild(svg('text', { x: BX, y: 24, class: 'lbl', text: inLabel }));
    root.appendChild(svg('text', { x: BX, y: 38, text: topName + 'ES 0 TO 9' }));
    for (var a = 0; a < N; a++) {
      var ax = BX + a * COL + BW / 2;
      root.appendChild(svg('path', {
        d: 'M' + ax + ' 48 V' + (TOP_Y - 2),
        stroke: 'var(--rule-soft)', 'stroke-width': 1, fill: 'none'
      }));
      root.appendChild(svg('path', {
        d: 'M' + ax + ' ' + (BOT_Y + BH + 20) + ' V' + (BOT_Y + BH + 42),
        stroke: 'var(--rule-soft)', 'stroke-width': 1, fill: 'none'
      }));
    }
    root.appendChild(svg('text', {
      x: BX, y: BOT_Y + BH + 16, text: botName + 'ES 0 TO 9'
    }));
    root.appendChild(svg('text', {
      x: BX, y: BOT_Y + BH + 58, class: 'lbl', text: outLabel
    }));
    root.appendChild(svg('text', {
      x: W - 24, y: (TOP_Y + BH + BOT_Y) / 2, 'text-anchor': 'end',
      class: 'lbl', text: (N * N * halves) + ' ' + linkName + 'S'
    }));

    // ---- selection ---------------------------------------------------------
    var selected = { side: 'top', index: 0 };
    var halfFilter = -1;          // -1 means both

    function render() {
      d.clear(lit);
      var side = selected.side, s = selected.index;

      for (var h = 0; h < halves; h++) {
        if (halfFilter >= 0 && h !== halfFilter) continue;
        for (var k = 0; k < N; k++) {
          var key = side === 'top' ? (s + ':' + k + ':' + h) : (k + ':' + s + ':' + h);
          lit.appendChild(svg('path', {
            d: links[key], fill: 'none', stroke: 'var(--signal)',
            'stroke-width': halves === 2 ? 1.4 : 1.8, 'stroke-linecap': 'round'
          }));
          var fromBlock = side === 'top' ? BX + s * COL : BX + k * COL;
          var fromPort = side === 'top' ? k : s;
          var toBlock = side === 'top' ? BX + k * COL : BX + s * COL;
          var toPort = side === 'top' ? s : k;
          lit.appendChild(svg('circle', {
            cx: portX(fromBlock, fromPort, h), cy: TOP_Y + BH, r: 2.4, fill: 'var(--signal)'
          }));
          lit.appendChild(svg('circle', {
            cx: portX(toBlock, toPort, h), cy: BOT_Y, r: 2.4, fill: 'var(--signal)'
          }));
        }
      }

      topBlocks.concat(botBlocks).forEach(function (b) {
        var on = (side === 'top' && b === topBlocks[s]) || (side === 'bot' && b === botBlocks[s]);
        var rect = b.node.querySelector('rect');
        rect.style.stroke = on ? 'var(--signal)' : 'var(--rule)';
        rect.style.strokeWidth = on ? 2 : 1;
        rect.style.fill = on ? 'var(--signal-wash)' : 'var(--paper-2)';
      });

      if (opts.onSelect) opts.onSelect(side, s, halfFilter);
    }

    topBlocks.forEach(function (b) {
      b.node.addEventListener('click', function () {
        selected = { side: 'top', index: b.index }; render();
      });
    });
    botBlocks.forEach(function (b) {
      b.node.addEventListener('click', function () {
        selected = { side: 'bot', index: b.index }; render();
      });
    });

    d.mount(mount, root);
    render();

    return {
      select: function (side, index) { selected = { side: side, index: index }; render(); },
      setHalf: function (h) { halfFilter = h; render(); },
      get selection() { return selected; },
      get half() { return halfFilter; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.linkView = linkView;
})(window.XB = window.XB || {});
