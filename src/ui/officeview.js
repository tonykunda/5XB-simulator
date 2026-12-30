/*
 * Sheet 4 — the office, and how the junctor grouping is cabled.
 * Sheet 7 — live occupancy of every link in the building.
 *
 * The schematic is SVG because it is linework with labels. The occupancy
 * boards are canvas because there are nineteen hundred cells on them and they
 * repaint continuously.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Sheet 4 — office schematic
   * ------------------------------------------------------------------ */

  function officeSchematic(mount, office) {
    var cfg = office.cfg;
    var W = 960, H = 470;
    var llfX = 92, llfW = 150, tlfX = 640, tlfW = 150;

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      role: 'img',
      'aria-label': 'Office schematic: four line link frames cabled through the junctor grouping to two trunk link frames'
    });

    var llfBoxes = [], tlfBoxes = [];
    var llfCount = cfg.lineLinkFrames, tlfCount = cfg.trunkLinkFrames;
    var llfH = 82, llfGap = 26;
    var llfTop = (H - (llfCount * llfH + (llfCount - 1) * llfGap)) / 2;

    var tlfH = 150, tlfGap = 60;
    var tlfTop = (H - (tlfCount * tlfH + (tlfCount - 1) * tlfGap)) / 2;

    // --- line link frames -------------------------------------------------
    for (var f = 0; f < llfCount; f++) {
      var y = llfTop + f * (llfH + llfGap);
      llfBoxes.push({ x: llfX, y: y, w: llfW, h: llfH, cy: y + llfH / 2 });

      root.appendChild(svg('rect', {
        x: llfX, y: y, width: llfW, height: llfH, class: 'svg-panel svg-rule'
      }));
      root.appendChild(svg('text', {
        x: llfX + 9, y: y + 17, class: 'lbl-b', 'font-size': 11, text: 'LLF ' + f
      }));
      root.appendChild(svg('text', {
        x: llfX + 9, y: y + 32, text: cfg.derived.linesPerLLF + ' LINES'
      }));
      root.appendChild(svg('text', {
        x: llfX + 9, y: y + 45, text: '10 LINE SW · 10 JCT SW'
      }));
      root.appendChild(svg('text', {
        x: llfX + 9, y: y + 58, class: 'lbl', text: cfg.derived.junctorsPerLLF + ' JUNCTORS OUT'
      }));

      // subscriber lines entering from the left
      for (var s = 0; s < 7; s++) {
        var sy = y + 12 + s * 10;
        root.appendChild(svg('path', {
          d: 'M' + (llfX - 46) + ' ' + sy + ' H' + llfX, class: 'svg-soft'
        }));
      }
    }
    root.appendChild(svg('text', {
      x: 4, y: llfTop - 12, class: 'lbl', text: 'SUBSCRIBER LINES'
    }));
    root.appendChild(svg('text', {
      x: 4, y: llfTop + 2, text: cfg.derived.totalLines + ' TOTAL'
    }));

    // --- trunk link frames ------------------------------------------------
    for (var t = 0; t < tlfCount; t++) {
      var ty = tlfTop + t * (tlfH + tlfGap);
      tlfBoxes.push({ x: tlfX, y: ty, w: tlfW, h: tlfH, cy: ty + tlfH / 2 });

      root.appendChild(svg('rect', {
        x: tlfX, y: ty, width: tlfW, height: tlfH, class: 'svg-panel svg-rule'
      }));
      root.appendChild(svg('text', {
        x: tlfX + 9, y: ty + 17, class: 'lbl-b', 'font-size': 11, text: 'TLF ' + t
      }));
      root.appendChild(svg('text', {
        x: tlfX + 9, y: ty + 32, text: '200 JUNCTORS IN'
      }));
      root.appendChild(svg('text', {
        x: tlfX + 9, y: ty + 45, text: '200 TRUNK LINKS'
      }));
      root.appendChild(svg('text', {
        x: tlfX + 9, y: ty + 58, class: 'lbl', text: cfg.derived.outletsPerTLF + ' OUTLETS'
      }));

      var kinds = [
        ['ORIG REGISTERS', 'register'],
        ['INTRAOFFICE TK', 'intraoffice'],
        ['OUTGOING TK', 'outgoing'],
        ['INCOMING TK', 'incoming']
      ];
      kinds.forEach(function (kind, i) {
        var ky = ty + 80 + i * 15;
        root.appendChild(svg('path', {
          d: 'M' + (tlfX + tlfW) + ' ' + ky + ' H' + (tlfX + tlfW + 40), class: 'svg-soft'
        }));
        root.appendChild(svg('text', {
          x: tlfX + tlfW + 44, y: ky + 3, text: kind[0]
        }));
      });
    }

    // --- the junctor grouping --------------------------------------------
    /*
     * One group from each line link frame to each trunk link frame. Nothing
     * here is switched; it is a cable rack. The marker's whole freedom of
     * movement is which of these pre-wired junctors it lights up.
     */
    var groupSize = cfg.derived.junctorsPerGroup;
    var perSwitch = cfg.derived.junctorsPerGroupPerSwitch;
    var bundles = [];

    for (var lf = 0; lf < llfCount; lf++) {
      for (var tf = 0; tf < tlfCount; tf++) {
        var a = llfBoxes[lf], b = tlfBoxes[tf];
        var x1 = a.x + a.w, x2 = b.x;
        var spread = 26;
        var y1 = a.cy + (tf - (tlfCount - 1) / 2) * spread * 0.7;
        var y2 = b.cy + (lf - (llfCount - 1) / 2) * (b.h / (llfCount + 1)) * 0.9;
        var mx = (x1 + x2) / 2;
        var path = 'M' + x1 + ' ' + y1 + ' C' + (mx - 30) + ' ' + y1 +
                   ' ' + (mx + 30) + ' ' + y2 + ' ' + x2 + ' ' + y2;

        var group = svg('g', null);
        var band = svg('path', {
          d: path, fill: 'none',
          stroke: 'var(--rule-soft)', 'stroke-width': 9, opacity: 0.55
        });
        // Each bundle is drawn as its subgroups, so the count is visible in
        // the cable rather than only in the caption.
        var strands = svg('g', null);
        for (var sgi = 0; sgi < perSwitch; sgi++) {
          var off = (sgi - (perSwitch - 1) / 2) * 2.2;
          strands.appendChild(svg('path', {
            d: 'M' + x1 + ' ' + (y1 + off) + ' C' + (mx - 30) + ' ' + (y1 + off) +
               ' ' + (mx + 30) + ' ' + (y2 + off) + ' ' + x2 + ' ' + (y2 + off),
            fill: 'none', stroke: 'var(--rule)', 'stroke-width': 0.7
          }));
        }
        group.appendChild(band);
        group.appendChild(strands);
        group.style.cursor = 'pointer';
        root.appendChild(group);
        bundles.push({
          llf: lf, tlf: tf, band: band, strands: strands, group: group, path: path
        });
      }
    }

    /* Hovering a cable says what is in it. */
    var bundleNote = svg('text', { x: 300, y: H - 10, class: 'lbl', text: '' });
    root.appendChild(bundleNote);
    bundles.forEach(function (bundle) {
      function on() {
        bundles.forEach(function (o) {
          var hot = o === bundle;
          o.band.style.stroke = hot ? 'var(--signal-wash)' : 'var(--rule-soft)';
          o.strands.querySelectorAll('path').forEach(function (p2) {
            p2.style.stroke = hot ? 'var(--signal)' : 'var(--rule)';
          });
        });
        bundleNote.textContent = 'LLF ' + bundle.llf + ' TO TLF ' + bundle.tlf + ': ' +
          groupSize + ' JUNCTORS IN ' + perSwitch + ' SUBGROUPS OF TEN, ' +
          'ONE PER JUNCTOR SWITCH';
      }
      function off() {
        bundles.forEach(function (o) {
          o.band.style.stroke = 'var(--rule-soft)';
          o.strands.querySelectorAll('path').forEach(function (p2) { p2.style.stroke = 'var(--rule)'; });
        });
        bundleNote.textContent = '';
      }
      bundle.group.addEventListener('mouseenter', on);
      bundle.group.addEventListener('focus', on);
      bundle.group.addEventListener('mouseleave', off);
      bundle.group.addEventListener('blur', off);
    });

    root.appendChild(svg('rect', {
      x: 300, y: 8, width: 300, height: 30, class: 'svg-fill svg-rule'
    }));
    root.appendChild(svg('text', {
      x: 450, y: 21, 'text-anchor': 'middle', class: 'lbl-b', 'font-size': 10,
      text: 'JUNCTOR GROUPING FRAME'
    }));
    root.appendChild(svg('text', {
      x: 450, y: 33, 'text-anchor': 'middle',
      text: cfg.derived.totalJunctors + ' JUNCTORS · ' + groupSize +
            ' PER GROUP · ' + perSwitch + ' SUBGROUPS · NOT SWITCHED'
    }));

    // --- live path overlay ------------------------------------------------
    var overlay = svg('g', null);
    root.appendChild(overlay);

    /*
     * Trace one held path across the schematic. A talking path is drawn in
     * signal amber; it enters at a line link frame, crosses one bundle, and
     * lands on a trunk link frame terminal.
     */
    function trace(held, kind) {
      if (!held) return;
      var junctor = office.junctors[held.junctorId];
      if (!junctor) return;
      var a = llfBoxes[junctor.llf], b = tlfBoxes[junctor.tlf];
      if (!a || !b) return;

      var bundle = bundles.filter(function (x) {
        return x.llf === junctor.llf && x.tlf === junctor.tlf;
      })[0];

      overlay.appendChild(svg('path', {
        d: 'M' + (a.x - 46) + ' ' + a.cy + ' H' + (a.x + a.w),
        class: 'wire--live', opacity: 0.9
      }));
      if (bundle) {
        overlay.appendChild(svg('path', {
          d: bundle.path, fill: 'none',
          stroke: kind === 'control' ? 'var(--control)' : 'var(--signal)',
          'stroke-width': 2.6, 'stroke-linecap': 'round'
        }));
      }
      overlay.appendChild(svg('path', {
        d: 'M' + b.x + ' ' + b.cy + ' H' + (b.x + b.w + 40),
        class: 'wire--live', opacity: 0.9
      }));
    }

    function clearTrace() { d.clear(overlay); }

    d.mount(mount, root);
    return { trace: trace, clearTrace: clearTrace };
  }

  /* ------------------------------------------------------------------ *
   * Sheet 7 — occupancy boards
   * ------------------------------------------------------------------ */

  /*
   * Every link in the office as one cell. Idle cells are quiet; held cells
   * burn. Watching these fill up under load is the whole argument for why the
   * marker bothers to test three links at once.
   */
  function occupancyBoards(mount, office) {
    var cfg = office.cfg;
    var canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.display = 'block';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label',
      'Live occupancy of junctors, line links, trunk links and trunk terminals');

    var ctx = canvas.getContext('2d');
    var CELL = 7, PAD = 1, BLOCK_GAP = 16, SECTION_GAP = 34, LABEL_H = 20;

    // Each board: rows x cols per block, and how many blocks.
    var boards = [
      {
        title: 'JUNCTORS', sub: cfg.derived.totalJunctors + ' · 10 JUNCTOR SWITCHES x 10 PER FRAME',
        blocks: cfg.lineLinkFrames, cols: cfg.junctorSwitchesPerLLF, rows: cfg.junctorsPerJunctorSwitch,
        blockLabel: function (i) { return 'LLF ' + i; },
        state: function (block, col, row) {
          var j = office.junctors[block * 100 + col * 10 + row];
          return j && j.state ? 1 : 0;
        }
      },
      {
        title: 'LINE LINKS', sub: '400 · 10 LINE SWITCHES x 10 CHANNELS PER FRAME',
        blocks: cfg.lineLinkFrames, cols: cfg.lineSwitchesPerLLF, rows: cfg.junctorSwitchesPerLLF,
        blockLabel: function (i) { return 'LLF ' + i; },
        state: function (block, col, row) {
          return office.lineLinkBusy[block][col * cfg.junctorSwitchesPerLLF + row] ? 1 : 0;
        }
      },
      {
        title: 'TRUNK LINKS', sub: '400 · 10 TRUNK SWITCHES x 10 CHANNELS x L/R PER FRAME',
        blocks: cfg.trunkLinkFrames, cols: cfg.trunkSwitchesPerTLF, rows: 20,
        blockLabel: function (i) { return 'TLF ' + i; },
        state: function (block, col, row) {
          return office.trunkLinkBusy[block][col * 20 + row] ? 1 : 0;
        }
      },
      {
        title: 'TRUNK SWITCH OUTLETS', sub: '320 · REGISTERS, INTRAOFFICE, OUTGOING, INCOMING',
        blocks: cfg.trunkLinkFrames, cols: cfg.trunkSwitchesPerTLF, rows: 16,
        blockLabel: function (i) { return 'TLF ' + i; },
        state: function (block, col, row) {
          var term = office.terminals[block * 160 + col * 16 + row];
          if (!term) return 0;
          if (term.kind === 'spare') return -1;
          return term.state ? 1 : 0;
        },
        tone: function (block, col, row) {
          var term = office.terminals[block * 160 + col * 16 + row];
          return term ? term.kind : null;
        }
      }
    ];

    // Lay the boards out in two columns where there is room.
    function layout(width) {
      var perBoardW = 0;
      boards.forEach(function (b) {
        var blockW = b.cols * (CELL + PAD);
        var w = b.blocks * blockW + (b.blocks - 1) * BLOCK_GAP;
        b.blockW = blockW;
        b.boardW = w;
        b.boardH = b.rows * (CELL + PAD) + LABEL_H;
        perBoardW = Math.max(perBoardW, w);
      });

      var twoUp = width >= perBoardW * 2 + SECTION_GAP;
      var x = 0, y = 0, rowH = 0, col = 0;
      boards.forEach(function (b) {
        b.x = x; b.y = y;
        rowH = Math.max(rowH, b.boardH);
        col++;
        if (twoUp && col < 2) {
          x += perBoardW + SECTION_GAP;
        } else {
          x = 0; y += rowH + SECTION_GAP; rowH = 0; col = 0;
        }
      });
      return { width: perBoardW * (twoUp ? 2 : 1) + (twoUp ? SECTION_GAP : 0), height: y };
    }

    var css = {};
    function readTokens() {
      var s = getComputedStyle(document.body);
      css.busy = s.getPropertyValue('--busy').trim() || '#9C3123';
      css.idle = s.getPropertyValue('--cell-idle').trim() || '#C6CABC';
      css.ink3 = s.getPropertyValue('--ink-3').trim() || '#6C7871';
      css.ink2 = s.getPropertyValue('--ink-2').trim() || '#47534C';
      css.rule = s.getPropertyValue('--rule-soft').trim() || '#BAC2B5';
      css.control = s.getPropertyValue('--control').trim() || '#1B6169';
    }

    var dims = { w: 0, h: 0 };

    function resize() {
      var rect = mount.getBoundingClientRect();
      var width = Math.max(rect.width || 600, 320);
      var box = layout(width);
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      dims.w = box.width;
      dims.h = box.height;
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      canvas.style.height = 'auto';
      canvas.style.maxWidth = box.width + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      readTokens();
      draw();
    }

    function draw() {
      if (!dims.w) return;
      ctx.clearRect(0, 0, dims.w, dims.h);
      ctx.font = '9px "DM Mono", ui-monospace, monospace';
      ctx.textBaseline = 'alphabetic';

      boards.forEach(function (b) {
        ctx.fillStyle = css.ink2;
        ctx.fillText(b.title, b.x, b.y + 9);
        ctx.fillStyle = css.ink3;
        ctx.fillText(b.sub, b.x, b.y + 9 + 11);

        for (var blk = 0; blk < b.blocks; blk++) {
          var bx = b.x + blk * (b.blockW + BLOCK_GAP);
          var by = b.y + LABEL_H;
          for (var c = 0; c < b.cols; c++) {
            for (var r = 0; r < b.rows; r++) {
              var state = b.state(blk, c, r);
              if (state === -1) {
                ctx.fillStyle = css.rule;
                ctx.globalAlpha = 0.3;
              } else if (state === 1) {
                ctx.fillStyle = css.busy;
                ctx.globalAlpha = 1;
              } else {
                ctx.fillStyle = css.idle;
                ctx.globalAlpha = 1;
              }
              ctx.fillRect(bx + c * (CELL + PAD), by + r * (CELL + PAD), CELL, CELL);
            }
          }
          ctx.globalAlpha = 1;
        }
      });
    }

    d.mount(mount, canvas);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(mount);
    window.addEventListener('resize', resize);
    // Repaint when the viewer flips theme.
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', function () { readTokens(); draw(); });
    }
    requestAnimationFrame(resize);

    return { draw: draw, refreshTokens: function () { readTokens(); draw(); } };
  }

  XB.ui = XB.ui || {};
  XB.ui.officeSchematic = officeSchematic;
  XB.ui.occupancyBoards = occupancyBoards;
})(window.XB = window.XB || {});
