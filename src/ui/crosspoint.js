/*
 * Sheet 1 — one crosspoint, in detail.
 * Sheet 2 — a whole 200-point switch you can operate.
 *
 * Everything else in the office is a consequence of what happens here, so it
 * is worth watching all five phases: the interesting one is phase 3, where
 * the select magnet lets go and the connection stays up anyway.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Sheet 1 — crosspoint detail
   * ------------------------------------------------------------------ */

  var PHASES = [
    {
      name: 'At rest',
      text: 'The select bar carries ten flexible select fingers. The vertical ' +
            'carries an actuating card, and at its foot, the hold magnet. ' +
            'Nothing is touching anything.'
    },
    {
      name: 'Select magnet operates',
      text: 'The bar rotates a few degrees and every finger on it tilts at once. ' +
            'No contact has closed. All the bar has done is choose a level — and ' +
            'it has chosen that level for all twenty verticals at the same time.'
    },
    {
      name: 'Hold magnet operates',
      text: 'One vertical clamps, trapping this one finger between the holding ' +
            'bar and the actuating card. Three pairs of contacts close: tip, ' +
            'ring, sleeve. The crosspoint is made.'
    },
    {
      name: 'Select magnet releases',
      text: 'The bar springs back to normal — and the connection stays up. The ' +
            'finger is flexible, so it simply bends and remains trapped. The path ' +
            'is now held by the hold magnet alone, and the select bar is free to ' +
            'go and build somebody else’s call.'
    },
    {
      name: 'Hold magnet releases',
      text: 'At the end of the call the hold magnet drops out. The finger springs ' +
            'free, the contacts open, and the crosspoint is idle again.'
    }
  ];

  function crosspointDetail(mount) {
    var root = svg('svg', {
      viewBox: '0 0 560 330',
      role: 'img',
      'aria-label': 'Cross-section of a single crossbar crosspoint through its five phases of operation'
    });

    // --- static structure ------------------------------------------------
    var frame = svg('g', null, [
      // select magnet
      svg('rect', { x: 26, y: 62, width: 52, height: 34, class: 'svg-fill svg-rule' }),
      svg('path', {
        d: 'M36 62v34M46 62v34M56 62v34M66 62v34',
        class: 'svg-soft'
      }),
      svg('text', { x: 52, y: 110, 'text-anchor': 'middle', text: 'SELECT MAG' }),

      // hold magnet under our vertical
      svg('rect', { x: 254, y: 262, width: 52, height: 32, class: 'svg-fill svg-rule' }),
      svg('path', { d: 'M264 262v32M274 262v32M286 262v32M296 262v32', class: 'svg-soft' }),
      svg('text', { x: 280, y: 308, 'text-anchor': 'middle', text: 'HOLD MAG' }),

      // the other two verticals, to show the finger is shared
      vertical(150), vertical(410),
      svg('text', { x: 150, y: 250, 'text-anchor': 'middle', text: 'VERT 6' }),
      svg('text', { x: 410, y: 250, 'text-anchor': 'middle', text: 'VERT 8' })
    ]);

    function vertical(x) {
      return svg('g', null, [
        svg('rect', {
          x: x - 9, y: 118, width: 18, height: 120, rx: 2,
          class: 'svg-panel svg-rule'
        })
      ]);
    }

    // --- moving parts ----------------------------------------------------
    var bar = svg('g', { id: 'xpt-bar' }, [
      svg('rect', { x: 82, y: 68, width: 400, height: 15, rx: 3, class: 'svg-fill svg-rule' }),
      svg('text', { x: 462, y: 61, 'text-anchor': 'end', class: 'lbl', text: 'SELECT BAR 3' })
    ]);
    bar.style.transformBox = 'fill-box';
    bar.style.transformOrigin = 'left center';
    bar.style.transition = 'transform 420ms cubic-bezier(.4,0,.2,1)';

    function finger(x, id) {
      var g = svg('g', { id: id }, [
        svg('path', {
          d: 'M' + x + ' 83 L' + x + ' 132',
          stroke: 'var(--rule)', 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round'
        })
      ]);
      g.style.transformBox = 'fill-box';
      g.style.transformOrigin = 'top center';
      g.style.transition = 'transform 420ms cubic-bezier(.4,0,.2,1)';
      return g;
    }

    var fingerA = finger(150, 'f-a');
    var fingerB = finger(280, 'f-b');
    var fingerC = finger(410, 'f-c');

    // the vertical that will hold: drawn separately so it can clamp
    var holdVertical = svg('rect', {
      x: 271, y: 118, width: 18, height: 120, rx: 2, class: 'svg-panel svg-rule'
    });
    holdVertical.style.transformBox = 'fill-box';
    holdVertical.style.transformOrigin = 'center bottom';
    holdVertical.style.transition = 'transform 260ms ease, fill 260ms ease';

    var card = svg('rect', {
      x: 289, y: 126, width: 8, height: 22, rx: 1,
      fill: 'var(--paper-sunk)', stroke: 'var(--rule)', 'stroke-width': 0.8
    });
    card.style.transformBox = 'fill-box';
    card.style.transformOrigin = 'center';
    card.style.transition = 'transform 260ms ease';

    // contact springs — tip, ring, sleeve
    var contacts = svg('g', null, [0, 1, 2].map(function (i) {
      var y = 160 + i * 20;
      return svg('g', { id: 'c-' + i }, [
        svg('path', {
          d: 'M300 ' + y + ' H352', stroke: 'var(--rule)', 'stroke-width': 1.6, fill: 'none'
        }),
        svg('path', {
          id: 'cm-' + i,
          d: 'M300 ' + (y + 7) + ' H352', stroke: 'var(--rule)', 'stroke-width': 1.6, fill: 'none'
        }),
        svg('text', {
          x: 360, y: y + 7, class: 'lbl', text: ['TIP', 'RING', 'SLEEVE'][i]
        })
      ]);
    }));

    var contactMoving = [0, 1, 2].map(function (i) {
      var node = contacts.querySelector('#cm-' + i);
      node.style.transformBox = 'fill-box';
      node.style.transformOrigin = 'center';
      node.style.transition = 'transform 220ms ease, stroke 220ms ease';
      return node;
    });

    // the talking path, lit only while the contacts are closed
    var talkPath = svg('path', {
      d: 'M300 160 H352 M300 180 H352 M300 200 H352',
      class: 'wire--live', opacity: 0
    });
    talkPath.style.transition = 'opacity 220ms ease';

    var trapGlow = svg('circle', {
      cx: 283, cy: 137, r: 9, fill: 'none',
      stroke: 'var(--signal)', 'stroke-width': 2, opacity: 0
    });
    trapGlow.style.transition = 'opacity 260ms ease';

    root.appendChild(frame);
    root.appendChild(contacts);
    root.appendChild(talkPath);
    root.appendChild(holdVertical);
    root.appendChild(card);
    root.appendChild(bar);
    root.appendChild(fingerA);
    root.appendChild(fingerB);
    root.appendChild(fingerC);
    root.appendChild(trapGlow);
    root.appendChild(svg('text', { x: 280, y: 250, 'text-anchor': 'middle', class: 'lbl', text: 'VERT 7' }));

    // --- phase machine ---------------------------------------------------
    function setPhase(phase) {
      var selectOperated = phase === 1 || phase === 2;
      var trapped = phase === 2 || phase === 3;
      var holdOperated = phase === 2 || phase === 3;

      // Fingers tilt together — the bar cannot tilt one without the others.
      var tilt = selectOperated ? 'rotate(13deg)' : 'rotate(0deg)';
      fingerA.style.transform = tilt;
      fingerC.style.transform = tilt;
      // Ours stays tilted while trapped, even after the bar returns.
      fingerB.style.transform = (selectOperated || trapped) ? 'rotate(13deg)' : 'rotate(0deg)';

      bar.style.transform = selectOperated ? 'rotate(-1.1deg)' : 'rotate(0deg)';

      holdVertical.style.transform = holdOperated ? 'translateX(-5px)' : 'translateX(0)';
      holdVertical.style.fill = holdOperated ? 'var(--signal-wash)' : 'var(--paper-2)';
      card.style.transform = holdOperated ? 'translateX(-5px)' : 'translateX(0)';

      contactMoving.forEach(function (node) {
        node.style.transform = holdOperated ? 'translateY(-7px)' : 'translateY(0)';
        node.style.stroke = holdOperated ? 'var(--signal)' : 'var(--rule)';
      });
      talkPath.style.opacity = holdOperated ? 1 : 0;
      trapGlow.style.opacity = (phase === 3) ? 1 : 0;
    }

    d.mount(mount, root);
    return { setPhase: setPhase, phases: PHASES };
  }

  /* ------------------------------------------------------------------ *
   * Sheet 2 — a 200-point switch
   * ------------------------------------------------------------------ */

  function switchBoard(mount, opts) {
    opts = opts || {};
    var LEVELS = 10, VERTS = 20;
    var cell = 20, x0 = 128, y0 = 46;
    var gridW = VERTS * cell, gridH = LEVELS * cell;

    var held = {};             // "level:vertical" -> true
    var heldByVertical = {};   // vertical -> level
    var animating = false;

    var root = svg('svg', {
      viewBox: '0 0 ' + (x0 + gridW + 110) + ' ' + (y0 + gridH + 96),
      role: 'group',
      'aria-label': '200 point crossbar switch, ten levels by twenty verticals'
    });

    // --- select bars ------------------------------------------------------
    var bars = [];
    for (var b = 0; b < 5; b++) {
      var by = y0 + b * cell * 2;
      var g = svg('g', null, [
        svg('rect', {
          x: 18, y: by + 4, width: 66, height: cell * 2 - 8, rx: 2,
          class: 'svg-fill svg-rule'
        }),
        svg('text', { x: 51, y: by + cell + 3, 'text-anchor': 'middle', class: 'lbl', text: 'BAR ' + b })
      ]);
      root.appendChild(g);
      bars.push(g.firstChild);
    }
    root.appendChild(svg('text', {
      x: 51, y: y0 - 14, 'text-anchor': 'middle', text: 'SELECT'
    }));

    // --- level rails ------------------------------------------------------
    for (var lv = 0; lv < LEVELS; lv++) {
      var ly = y0 + lv * cell + cell / 2;
      root.appendChild(svg('path', {
        d: 'M' + x0 + ' ' + ly + ' H' + (x0 + gridW), class: 'svg-soft'
      }));
      root.appendChild(svg('text', {
        x: x0 - 26, y: ly + 3, 'text-anchor': 'end', text: 'L' + lv
      }));
      // which way the bar must turn to reach this level
      root.appendChild(svg('text', {
        x: x0 - 8, y: ly + 3, 'text-anchor': 'end', class: 'lbl',
        text: (lv % 2 ? '▾' : '▴')
      }));
    }

    // --- verticals and hold magnets --------------------------------------
    var holdMagnets = [];
    for (var v = 0; v < VERTS; v++) {
      var vx = x0 + v * cell + cell / 2;
      root.appendChild(svg('path', {
        d: 'M' + vx + ' ' + y0 + ' V' + (y0 + gridH), class: 'svg-soft'
      }));
      var mag = svg('rect', {
        x: vx - 6, y: y0 + gridH + 8, width: 12, height: 16, rx: 1,
        class: 'svg-fill svg-rule'
      });
      mag.style.transition = 'fill 200ms ease';
      root.appendChild(mag);
      holdMagnets.push(mag);
      if (v % 5 === 0 || v === VERTS - 1) {
        root.appendChild(svg('text', {
          x: vx, y: y0 + gridH + 38, 'text-anchor': 'middle', text: String(v)
        }));
      }
    }
    root.appendChild(svg('text', {
      x: x0 + gridW / 2, y: y0 + gridH + 56, 'text-anchor': 'middle', text: 'HOLD MAGNETS — ONE PER VERTICAL'
    }));

    // --- crosspoints ------------------------------------------------------
    var points = {};
    for (var l2 = 0; l2 < LEVELS; l2++) {
      for (var v2 = 0; v2 < VERTS; v2++) {
        (function (level, vertical) {
          var key = level + ':' + vertical;
          var cx = x0 + vertical * cell + cell / 2;
          var cy = y0 + level * cell + cell / 2;
          var pt = svg('rect', {
            x: cx - 5, y: cy - 5, width: 10, height: 10, rx: 1.5,
            class: 'xpt',
            role: 'button',
            tabindex: 0,
            'aria-label': 'Crosspoint level ' + level + ' vertical ' + vertical
          });
          pt.style.cursor = 'pointer';
          pt.style.transition = 'fill 180ms ease';
          function activate() { operate(level, vertical); }
          pt.addEventListener('click', activate);
          pt.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); activate(); }
          });
          root.appendChild(pt);
          points[key] = pt;
        })(l2, v2);
      }
    }

    var status = svg('text', { x: x0, y: 24, class: 'lbl-b', text: '' });
    status.setAttribute('font-size', '11');
    root.appendChild(status);

    function say(text, hot) {
      status.textContent = text;
      status.setAttribute('class', hot ? 'hot' : 'lbl-b');
    }

    /*
     * Operate one crosspoint, in the real order and with the real constraint:
     * one select magnet at a time, and a vertical whose hold magnet is already
     * committed to another call cannot take a second one.
     */
    function operate(level, vertical) {
      if (animating) return;
      var key = level + ':' + vertical;

      if (held[key]) {
        release(level, vertical);
        return;
      }
      if (heldByVertical[vertical] !== undefined) {
        say('Vertical ' + vertical + ' is already held on level ' +
            heldByVertical[vertical] + ' — its hold magnet is committed', true);
        flash(points[heldByVertical[vertical] + ':' + vertical]);
        return;
      }

      animating = true;
      var bar = Math.floor(level / 2);
      var direction = level % 2 ? 'down' : 'up';

      // 1. select magnet operates — the whole bar tilts
      bars[bar].style.fill = 'var(--control-wash)';
      bars[bar].style.stroke = 'var(--control)';
      say('Select magnet ' + bar + ' operates ' + direction +
          ' — level ' + level + ' chosen for every vertical');
      if (opts.onClick) opts.onClick('select');

      setTimeout(function () {
        // 2. hold magnet operates — this vertical traps the finger
        holdMagnets[vertical].style.fill = 'var(--signal)';
        points[key].setAttribute('class', 'xpt xpt--live');
        say('Hold magnet ' + vertical + ' operates — crosspoint ' +
            level + '/' + vertical + ' made');
        if (opts.onClick) opts.onClick('hold');

        setTimeout(function () {
          // 3. select magnet releases — and the crosspoint stays made
          bars[bar].style.fill = '';
          bars[bar].style.stroke = '';
          held[key] = true;
          heldByVertical[vertical] = level;
          say('Select magnet releases. Bar ' + bar + ' is free again; the ' +
              'crosspoint is held by hold magnet ' + vertical + ' alone.');
          animating = false;
          report();
        }, 480);
      }, 460);
    }

    function release(level, vertical) {
      var key = level + ':' + vertical;
      delete held[key];
      delete heldByVertical[vertical];
      points[key].setAttribute('class', 'xpt');
      holdMagnets[vertical].style.fill = '';
      say('Hold magnet ' + vertical + ' releases — crosspoint ' + level + '/' + vertical + ' opens');
      if (opts.onClick) opts.onClick('release');
      report();
    }

    function flash(node) {
      if (!node) return;
      node.setAttribute('class', 'xpt xpt--held');
      setTimeout(function () {
        node.setAttribute('class', 'xpt xpt--live');
      }, 420);
    }

    function releaseAll() {
      Object.keys(held).forEach(function (key) {
        var parts = key.split(':');
        release(+parts[0], +parts[1]);
      });
      say('All hold magnets released');
    }

    function report() {
      if (opts.onChange) {
        opts.onChange({
          held: Object.keys(held).length,
          verticalsCommitted: Object.keys(heldByVertical).length
        });
      }
    }

    say('Click any crosspoint. Watch the select bar let go afterwards.');
    d.mount(mount, root);
    report();

    return { releaseAll: releaseAll, operate: operate };
  }

  XB.ui = XB.ui || {};
  XB.ui.crosspointDetail = crosspointDetail;
  XB.ui.switchBoard = switchBoard;
})(window.XB = window.XB || {});
