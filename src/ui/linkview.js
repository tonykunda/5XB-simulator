/*
 * Line link distribution, after BSP 958-110-100 Fig. 5.
 *
 * Ten line switches along the top, ten junctor switches along the bottom, and
 * the hundred line links between them. Each switch shows its ten horizontals
 * as ten ports.
 *
 * The wiring rule is the thing worth seeing, and the practice states it flatly:
 *
 *   "Any particular line link can be readily traced because the line switch
 *    horizontal number of each line link is the same as the junctor switch
 *    number and the junctor switch horizontal number of each line link is the
 *    same as the line switch number."                              (BSP 2.15)
 *
 * So a link from line switch i, horizontal j lands on junctor switch j at
 * horizontal i. The two numbers trade places. Pick a line switch and all ten
 * of its links arrive at the SAME port on ten different junctor switches,
 * which is what makes the rule obvious rather than merely stated.
 *
 * The same module draws the trunk link frame (Fig. 10), where the rule is the
 * same but the switches are split into left and right halves.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  var N = 10;
  var COL = 84, BX = 36, BW = 66, BH = 88;
  var TOP_Y = 76, BOT_Y = 362;
  var W = BX + N * COL + 24, H = 524;

  function portX(block, k) { return block + 5 + k * ((BW - 10) / (N - 1)); }

  function linkView(mount, opts) {
    opts = opts || {};
    var topName = opts.topName || 'LINE SWITCH';
    var botName = opts.botName || 'JUNCTOR SWITCH';
    var inLabel = opts.inLabel || '290 CUSTOMER LINES, 29 TO A SWITCH';
    var outLabel = opts.outLabel || '100 JUNCTORS, TEN TO A SWITCH, OUT TO THE TRUNK LINK FRAMES';
    var linkName = opts.linkName || 'LINE LINK';

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      role: 'img',
      'aria-label': 'Line link distribution: ten line switches, ten junctor switches, one hundred line links'
    });

    // ---- the hundred links, drawn first so the blocks sit on top ----------
    var links = {};
    var faint = svg('g', { opacity: 0.3 });
    var lit = svg('g', null);
    root.appendChild(faint);

    for (var i = 0; i < N; i++) {
      for (var j = 0; j < N; j++) {
        var x1 = portX(BX + i * COL, j), y1 = TOP_Y + BH;
        var x2 = portX(BX + j * COL, i), y2 = BOT_Y;
        var mid = (y1 + y2) / 2;
        var dstr = 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + mid + ' ' + x2 + ' ' + mid + ' ' + x2 + ' ' + y2;
        faint.appendChild(svg('path', {
          d: dstr, fill: 'none', stroke: 'var(--rule-soft)', 'stroke-width': 0.6
        }));
        links[i + ':' + j] = dstr;
      }
    }
    root.appendChild(lit);

    // ---- switch blocks ---------------------------------------------------
    function blocks(y, name, cls) {
      var out = [];
      for (var s = 0; s < N; s++) {
        var bx = BX + s * COL;
        var g = svg('g', null);
        g.appendChild(svg('rect', {
          x: bx, y: y, width: BW, height: BH, rx: 2,
          fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1
        }));
        // the ten horizontals, shown as ruled lines inside the block
        for (var hh = 0; hh < N; hh++) {
          var hy = y + 10 + hh * ((BH - 20) / (N - 1));
          g.appendChild(svg('path', {
            d: 'M' + (bx + 4) + ' ' + hy + ' H' + (bx + BW - 4),
            stroke: 'var(--rule-soft)', 'stroke-width': 0.6, fill: 'none'
          }));
        }
        g.appendChild(svg('text', {
          x: bx + BW / 2, y: y + BH / 2 + 4, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 13, text: String(s)
        }));
        // ports: one per horizontal, on the edge the links leave from
        var py = cls === 'top' ? y + BH : y;
        for (var k = 0; k < N; k++) {
          g.appendChild(svg('circle', {
            cx: portX(bx, k), cy: py, r: 1.4, fill: 'var(--rule)'
          }));
        }
        g.style.cursor = 'pointer';
        root.appendChild(g);
        out.push({ node: g, index: s, x: bx });
      }
      return out;
    }

    var topBlocks = blocks(TOP_Y, topName, 'top');
    var botBlocks = blocks(BOT_Y, botName, 'bot');

    // ---- framing labels ---------------------------------------------------
    root.appendChild(svg('text', { x: BX, y: 24, class: 'lbl', text: inLabel }));
    root.appendChild(svg('text', { x: BX, y: 38, text: topName + 'ES 0 TO 9' }));
    for (var a = 0; a < N; a++) {
      var ax = BX + a * COL + BW / 2;
      root.appendChild(svg('path', {
        d: 'M' + ax + ' 48 V' + (TOP_Y - 2), stroke: 'var(--rule-soft)',
        'stroke-width': 1, fill: 'none'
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
      class: 'lbl', text: '100 ' + linkName + 'S'
    }));

    // ---- selection ---------------------------------------------------------
    var selected = { side: 'top', index: 0 };

    function render() {
      d.clear(lit);
      var side = selected.side, s = selected.index;

      for (var k = 0; k < N; k++) {
        var key = side === 'top' ? (s + ':' + k) : (k + ':' + s);
        lit.appendChild(svg('path', {
          d: links[key], fill: 'none', stroke: 'var(--signal)',
          'stroke-width': 1.8, 'stroke-linecap': 'round'
        }));
      }

      // mark the ports this selection uses, at both ends
      for (var m = 0; m < N; m++) {
        var fromBlock = side === 'top' ? BX + s * COL : BX + m * COL;
        var fromPort = side === 'top' ? m : s;
        var toBlock = side === 'top' ? BX + m * COL : BX + s * COL;
        var toPort = side === 'top' ? s : m;
        lit.appendChild(svg('circle', {
          cx: portX(fromBlock, fromPort), cy: TOP_Y + BH, r: 2.8, fill: 'var(--signal)'
        }));
        lit.appendChild(svg('circle', {
          cx: portX(toBlock, toPort), cy: BOT_Y, r: 2.8, fill: 'var(--signal)'
        }));
      }

      topBlocks.concat(botBlocks).forEach(function (b) {
        var on = (side === 'top' && b === topBlocks[s]) || (side === 'bot' && b === botBlocks[s]);
        b.node.querySelector('rect').style.stroke = on ? 'var(--signal)' : 'var(--rule)';
        b.node.querySelector('rect').style.strokeWidth = on ? 2 : 1;
        b.node.querySelector('rect').style.fill = on ? 'var(--signal-wash)' : 'var(--paper-2)';
      });

      if (opts.onSelect) opts.onSelect(side, s);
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
      get selection() { return selected; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.linkView = linkView;
})(window.XB = window.XB || {});
