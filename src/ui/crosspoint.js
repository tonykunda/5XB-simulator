/*
 * A whole 200-point switch you can operate, crosspoint by crosspoint.
 *
 * The mechanism of a single crosspoint is drawn in mechanism.js; this is the
 * grid it is repeated across, and the point of it is the refusal you get when
 * you ask a vertical to do two things at once.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * The grid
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
            heldByVertical[vertical] + '. Its hold magnet is spoken for.', true);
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
          '. Level ' + level + ' is now chosen for every vertical.');
      if (opts.onClick) opts.onClick('select');

      setTimeout(function () {
        // 2. hold magnet operates — this vertical traps the finger
        holdMagnets[vertical].style.fill = 'var(--signal)';
        points[key].setAttribute('class', 'xpt xpt--live');
        say('Hold magnet ' + vertical + ' operates. Crosspoint ' +
            level + '/' + vertical + ' is made.');
        if (opts.onClick) opts.onClick('hold');

        setTimeout(function () {
          // 3. select magnet releases — and the crosspoint stays made
          bars[bar].style.fill = '';
          bars[bar].style.stroke = '';
          held[key] = true;
          heldByVertical[vertical] = level;
          say('Select magnet releases. Bar ' + bar + ' is free again, and hold ' +
              'magnet ' + vertical + ' is holding the crosspoint on its own.');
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
      say('Hold magnet ' + vertical + ' releases. Crosspoint ' + level + '/' + vertical + ' opens.');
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

    say('Click any crosspoint, then watch the select bar let go afterwards.');
    d.mount(mount, root);
    report();

    return { releaseAll: releaseAll, operate: operate };
  }

  XB.ui = XB.ui || {};
  XB.ui.switchBoard = switchBoard;
})(window.XB = window.XB || {});
