/*
 * The 200-point crossbar switch, drawn whole.
 *
 * An axonometric view of the switch described in BSP 958-110-100 Fig. 1,
 * with the parts it names. Click a part in the list and every instance of it
 * lights up, which is the only honest way to show that a switch is mostly the
 * same few pieces repeated a hundred times.
 *
 *   "There are five horizontal selecting bars mounted across the face of each
 *    switch. Each selecting bar has flexible selecting fingers attached to it,
 *    one finger for each vertical path."                           (BSP 2.04)
 *   "Ten or 20 vertical units are mounted on the switch and each unit forms
 *    one vertical path. Each unit operates under control of a holding magnet
 *    and has ten groups of contacts."                              (BSP 2.05)
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  // Cabinet projection: depth runs up and to the right at half scale.
  var DX = 0.44, DY = -0.30;
  function px(x, z) { return x + z * DX; }
  function py(y, z) { return y + z * DY; }

  /* A box in axonometric: returns a <g> of its three visible faces. */
  function box(x, y, z, w, h, dpt, opts) {
    opts = opts || {};
    var g = svg('g', null);
    function p(ax, ay, az) { return px(x + ax, z + az) + ',' + py(y + ay, z + az); }

    // top face
    g.appendChild(svg('polygon', {
      points: [p(0, 0, 0), p(w, 0, 0), p(w, 0, dpt), p(0, 0, dpt)].join(' '),
      fill: opts.top || 'var(--paper-3)', stroke: 'var(--rule)', 'stroke-width': opts.sw || 0.7
    }));
    // right face
    g.appendChild(svg('polygon', {
      points: [p(w, 0, 0), p(w, h, 0), p(w, h, dpt), p(w, 0, dpt)].join(' '),
      fill: opts.side || 'var(--paper-sunk)', stroke: 'var(--rule)', 'stroke-width': opts.sw || 0.7
    }));
    // front face
    g.appendChild(svg('polygon', {
      points: [p(0, 0, 0), p(w, 0, 0), p(w, h, 0), p(0, h, 0)].join(' '),
      fill: opts.front || 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': opts.sw || 0.7
    }));
    return g;
  }

  var PARTS = {
    'selecting-bar': {
      name: 'Selecting bar',
      ref: 'BSP 2.04',
      text: 'Five, running across the face of the switch. Rotating one tilts every ' +
            'finger on it at the same moment.'
    },
    'selecting-magnet': {
      name: 'Selecting magnet',
      ref: 'BSP 2.04',
      text: 'One to a bar. Only ever energised while a connection is being set up, ' +
            'never during the call.'
    },
    'selecting-finger': {
      name: 'Selecting finger',
      ref: 'BSP 2.04',
      text: 'One for every vertical path on every bar, so a hundred of them. At rest ' +
            'each lies in the gap between two groups of contacts, touching neither.'
    },
    'vertical-unit': {
      name: 'Vertical unit',
      ref: 'BSP 2.05',
      text: 'Twenty here, one per vertical path, each carrying ten groups of ' +
            'contacts. Ten of them would make this a 100-point switch.'
    },
    'holding-magnet': {
      name: 'Holding magnet',
      ref: 'BSP 2.05, 2.08',
      text: 'One to a vertical unit. It drives the holding bar, which does the actual ' +
            'closing, and it stays energised for the whole call. Nothing else does.'
    },
    'contact-multiple': {
      name: 'Contact multiple',
      ref: 'BSP 2.06',
      text: 'Three to six pairs of springs at every crosspoint. Three carry tip, ring ' +
            'and sleeve; the trunk switches use six.'
    },
    'terminals': {
      name: 'Soldering terminals',
      ref: 'BSP Fig. 1',
      text: 'Horizontal multiple along one edge, vertical multiple along the other. ' +
            'Every wire into and out of the switch was soldered by hand.'
    }
  };

  function switchView(mount, opts) {
    opts = opts || {};
    var VERTICALS = 20, BARS = 5;
    var VX = 24, BY = 36;            // spacing of verticals and bars
    var UNIT_D = 66;                 // depth of a vertical unit
    var X0 = 120, Y0 = 72;

    var W = X0 + VERTICALS * VX + UNIT_D * DX + 70;
    var H = Y0 + BARS * BY + 110;

    var root = svg('svg', {
      viewBox: '0 0 ' + Math.round(W) + ' ' + Math.round(H),
      role: 'img',
      'aria-label': '200-point crossbar switch with five selecting bars and twenty vertical units'
    });

    var groups = {};
    function tag(part, node) {
      (groups[part] || (groups[part] = [])).push(node);
      node.setAttribute('data-part', part);
      return node;
    }

    var faceH = BARS * BY;

    // ---- vertical units, drawn back to front ----------------------------
    for (var v = VERTICALS - 1; v >= 0; v--) {
      var x = X0 + v * VX;
      var unit = tag('vertical-unit',
        box(x, Y0, 10, 12, faceH, UNIT_D - 10, {
          front: v % 2 ? 'var(--paper-2)' : 'var(--paper-3)',
          top: 'var(--paper-3)', side: 'var(--paper-sunk)', sw: 0.8
        }));
      root.appendChild(unit);

      // contact multiple: ten groups per unit, two either side of each bar
      var stacks = svg('g', null);
      for (var b = 0; b < BARS; b++) {
        for (var side = 0; side < 2; side++) {
          var cy = Y0 + b * BY + (side ? BY * 0.66 : BY * 0.2);
          stacks.appendChild(svg('path', {
            d: 'M' + px(x + 1, 28) + ' ' + py(cy, 28) +
               ' L' + px(x + 11, 28) + ' ' + py(cy, 28),
            stroke: 'var(--rule-soft)', 'stroke-width': 1.6, fill: 'none'
          }));
        }
      }
      root.appendChild(tag('contact-multiple', stacks));

      // holding magnet at the foot of each vertical unit
      root.appendChild(tag('holding-magnet',
        box(x, Y0 + faceH + 6, 16, 12, 22, 26, {
          front: 'var(--paper-3)', top: 'var(--paper-sunk)', side: 'var(--paper-sunk)', sw: 0.9
        })));
    }

    // ---- selecting bars and their fingers -------------------------------
    for (var bar = 0; bar < BARS; bar++) {
      var by = Y0 + bar * BY + BY * 0.42;

      // fingers: one per vertical path, reaching back into the contact stacks
      var fingers = svg('g', null);
      for (var fv = 0; fv < VERTICALS; fv++) {
        var fx = X0 + fv * VX + 6;
        fingers.appendChild(svg('path', {
          d: 'M' + px(fx, 2) + ' ' + py(by + 4, 2) +
             ' L' + px(fx, 50) + ' ' + py(by + 4, 50),
          stroke: 'var(--rule)', 'stroke-width': 1.2, fill: 'none', 'stroke-linecap': 'round'
        }));
      }
      root.appendChild(tag('selecting-finger', fingers));

      // the bar itself, in front of everything
      root.appendChild(tag('selecting-bar',
        box(X0 - 16, by, 0, VERTICALS * VX + 22, 9, 10, {
          front: 'var(--paper-sunk)', top: 'var(--paper-3)', side: 'var(--paper-2)', sw: 1.1
        })));

      // selecting magnet at the near end
      root.appendChild(tag('selecting-magnet',
        box(X0 - 80, by - 5, 0, 58, 19, 16, {
          front: 'var(--paper-3)', top: 'var(--paper-2)', side: 'var(--paper-sunk)', sw: 1
        })));
      // winding hatch
      var coil = svg('g', null);
      for (var c = 1; c < 6; c++) {
        var cx = X0 - 80 + c * 10;
        coil.appendChild(svg('path', {
          d: 'M' + px(cx, 0) + ' ' + py(by - 5, 0) + ' L' + px(cx, 0) + ' ' + py(by + 14, 0),
          stroke: 'var(--rule-soft)', 'stroke-width': 0.7, fill: 'none'
        }));
      }
      root.appendChild(tag('selecting-magnet', coil));
    }

    // ---- soldering terminals along the back edge ------------------------
    var terms = svg('g', null);
    for (var t = 0; t < VERTICALS; t++) {
      var tx = X0 + t * VX + 5;
      terms.appendChild(svg('path', {
        d: 'M' + px(tx, UNIT_D) + ' ' + py(Y0 - 4, UNIT_D) +
           ' L' + px(tx, UNIT_D + 12) + ' ' + py(Y0 - 9, UNIT_D + 12),
        stroke: 'var(--rule)', 'stroke-width': 1.1, fill: 'none'
      }));
    }
    root.appendChild(tag('terminals', terms));

    // ---- callouts -------------------------------------------------------
    root.appendChild(svg('text', {
      x: 10, y: Y0 - 26, class: 'lbl', text: 'FIVE SELECTING BARS'
    }));
    root.appendChild(svg('text', {
      x: X0 + VERTICALS * VX * 0.5, y: Y0 + faceH + 78, 'text-anchor': 'middle',
      class: 'lbl', text: 'TWENTY VERTICAL UNITS, EACH WITH ITS OWN HOLDING MAGNET'
    }));

    d.mount(mount, root);

    /* Highlighting. Everything not in the chosen part fades back. */
    function highlight(part) {
      Object.keys(groups).forEach(function (key) {
        var on = (part === null) || key === part;
        groups[key].forEach(function (node) {
          node.style.opacity = on ? 1 : 0.3;
          node.style.transition = 'opacity 200ms ease';
          if (key === part) {
            node.querySelectorAll('polygon').forEach(function (poly) {
              poly.style.stroke = 'var(--signal)';
              poly.style.strokeWidth = 1.3;
            });
            node.querySelectorAll('path').forEach(function (p2) {
              p2.style.stroke = 'var(--signal)';
            });
          } else {
            node.querySelectorAll('polygon').forEach(function (poly) {
              poly.style.stroke = '';
              poly.style.strokeWidth = '';
            });
            node.querySelectorAll('path').forEach(function (p2) { p2.style.stroke = ''; });
          }
        });
      });
    }

    return { highlight: highlight, parts: PARTS };
  }

  XB.ui = XB.ui || {};
  XB.ui.switchView = switchView;
  XB.ui.SWITCH_PARTS = PARTS;
})(window.XB = window.XB || {});
