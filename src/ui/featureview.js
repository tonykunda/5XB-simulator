/*
 * No. 5 crossbar special features, from BSP 958-110-100 4.207-4.226 (Figs
 * 36-38).
 *
 * The office as a platform. Five extensions, each attaching at a different
 * point in the machine the earlier sheets built up, and each one a different
 * kind of answer to "this office now has to do something it was not drawn
 * for".
 *
 *   Centrex (4.207)      the PBX moves INTO the office. "All extensions
 *                        terminate on the central office line equipment,
 *                        eliminating the need for switching equipment at the
 *                        customer location." Needs the 100-class-of-service
 *                        office of 4.15, with 30-99 recommended for centrex.
 *
 *   Line link pulsing    the opposite trade. The PBX stays outside, and the
 *   (4.210)              line link frame is made to pulse outward -- "allows
 *                        outward pulsing from the line link frame without
 *                        requiring a tandem switching function". A line
 *                        appearance used as a trunk (3.02 lists line link
 *                        pulsing among the things a line switch vertical may
 *                        be).
 *
 *   CCSA (4.218)         private networks sharing the public machine. One
 *                        office switches for up to four private networks
 *                        besides its own, "as well as regular No. 5 crossbar
 *                        switching functions".
 *
 *   No. 101 ESS (4.221)  the best one. The marker "connects to the No. 101 ESS
 *                        office AS IT WOULD TO A NUMBER GROUP CIRCUIT" and
 *                        gets back a line link frame appearance. A computer
 *                        pretending to be a cross-connect field so that a 1948
 *                        marker does not have to learn anything new.
 *
 *   Range extender       not about switching at all. 26-gauge loops use about
 *   (4.223-4.225)        half the copper of 22-gauge, which costs resistance,
 *                        so a range extender goes "in the line link frame
 *                        between the line link primary and the line link
 *                        secondary", mounted externally and cabled in. An
 *                        accounting decision wedged into the middle of a
 *                        switch frame.
 *
 * "Line link primary" and "line link secondary" are 4.225's words, used once
 * in the whole practice; the drawing keeps them rather than assuming they map
 * onto the line switch and junctor switch of Sheet 14.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — where each feature attaches
   * ------------------------------------------------------------------ */

  var VW = 960, VH = 384;
  var LLF = { x: 96, y: 150, w: 186, h: 132 };
  var TLF = { x: 520, y: 150, w: 186, h: 132 };
  var MK = { x: 300, y: 318, w: 180, h: 46 };
  var NG = { x: 742, y: 318, w: 150, h: 46 };

  var FEATS = {
    centrex: {
      btn: 'CENTREX', name: 'Centrex',
      at: 'the line verticals of the line link frame',
      text: 'The PBX moves into the building. Every extension terminates on central ' +
            'office line equipment, which does away with switching equipment at the ' +
            'customer\u2019s end entirely. Extensions get dialled directly from outside, ' +
            'reach each other on four or five digits, and can be billed individually. ' +
            'It needs the hundred-class office, with the classes from 30 up reserved ' +
            'for centrex groups.',
      lit: ['llf'], tag: { x: 96, y: 92, w: 186, t: 'EXTENSIONS AS ORDINARY LINES' },
      from: { x: 189, y: 118 }, to: { x: 189, y: 150 }
    },
    llp: {
      btn: 'LLP', name: 'Line link pulsing',
      at: 'outward, from the line link frame',
      text: 'The opposite bargain. The PBX stays outside and the office reaches into it, ' +
            'because line link pulsing allows outward pulsing from the line link frame ' +
            'without requiring a tandem switching function. A frame built to terminate ' +
            'lines is made to pulse out of one, and a line switch vertical is spent on a ' +
            'trunk.',
      lit: ['llf'], tag: { x: 96, y: 92, w: 186, t: 'PULSING OUT OF A LINE FRAME' },
      arrowOut: true
    },
    ccsa: {
      btn: 'CCSA', name: 'Common control switching',
      at: 'the network trunks on the trunk link frame',
      text: 'Private networks renting the public machine. Large companies and government ' +
            'agencies tie their sites together over private lines, and a No. 5 crossbar ' +
            'office does the switching for them. One office can carry four private ' +
            'networks besides its own, and still do all its ordinary work. The customer ' +
            'even gets up to twenty per cent AMA sampling of their own traffic for cost ' +
            'analysis.',
      lit: ['tlf'], tag: { x: 520, y: 92, w: 240, t: 'FOUR PRIVATE NETWORKS, PLUS ITS OWN' }
    },
    ess: {
      btn: '101 ESS', name: 'Direct access to No. 101 ESS',
      at: 'the marker\u2019s number group connector',
      text: 'A computer at the far end, and the marker never finds out. It connects to the ' +
            'No. 101 ESS as it would to a number group circuit, passes four digits, and ' +
            'gets back a line link frame appearance. The same question it has asked since ' +
            '1948, answered by something entirely new.',
      lit: ['mk', 'ng'], tag: { x: 700, y: 268, w: 234, t: 'THE ESS ANSWERS LIKE A NUMBER GROUP' }
    },
    rex: {
      btn: 'RANGE EXT', name: 'Range extension and unigauge',
      at: 'inside the line link frame, between its two stages',
      text: 'Nothing to do with switching. Thinner 26-gauge loops use about half the copper ' +
            'of the old 22-gauge, which saves a fortune and costs resistance, so the ' +
            'signalling needs more voltage and the voice needs amplifying. The range ' +
            'extender that does it goes in the line link frame between the line link ' +
            'primary and the line link secondary \u2014 mounted outside the frame and ' +
            'cabled back in.',
      lit: ['llf'], splice: true,
      tag: { x: 96, y: 92, w: 186, t: 'SPLICED INTO THE FRAME' }
    }
  };

  function attachView(mount, opts) {
    opts = opts || {};
    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'Where each of the five special features attaches to the office'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var sel = 'centrex';

    function box(b, label, sub, on) {
      layer.appendChild(svg('rect', {
        x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
        fill: on ? 'var(--signal-wash)' : 'var(--paper-2)',
        stroke: on ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': on ? 2.2 : 1.1, opacity: on ? 1 : 0.5
      }));
      layer.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + 20, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 8.5, text: label, opacity: on ? 1 : 0.5
      }));
      if (sub) layer.appendChild(svg('text', {
        x: b.x + b.w / 2, y: b.y + 34, 'text-anchor': 'middle', 'font-size': 7,
        text: sub, opacity: on ? 1 : 0.5
      }));
    }

    function render() {
      var f = FEATS[sel];
      d.clear(layer);
      var on = function (k) { return f.lit.indexOf(k) >= 0; };

      box(LLF, 'LINE LINK FRAME', '', on('llf'));
      box(TLF, 'TRUNK LINK FRAME', '', on('tlf'));
      box(MK, 'MARKER', '', on('mk'));
      box(NG, 'NUMBER GROUP', '', on('ng'));

      // the two stages inside the line link frame, so the splice has somewhere
      // to go (4.225's "primary" and "secondary")
      var midY = LLF.y + LLF.h / 2;
      ['LINE LINK PRIMARY', 'LINE LINK SECONDARY'].forEach(function (t, i) {
        layer.appendChild(svg('text', {
          x: LLF.x + LLF.w / 2, y: LLF.y + 56 + i * 48, 'text-anchor': 'middle',
          'font-size': 7, text: t, opacity: on('llf') ? 0.95 : 0.45
        }));
      });
      layer.appendChild(svg('path', {
        d: 'M' + (LLF.x + 16) + ' ' + midY + ' H' + (LLF.x + LLF.w - 16),
        stroke: 'var(--rule)', 'stroke-width': 1,
        'stroke-dasharray': f.splice ? '0' : '3 3',
        opacity: on('llf') ? 0.9 : 0.4
      }));

      // junctors between the frames, and the office's ordinary connections
      layer.appendChild(svg('path', {
        d: 'M' + (LLF.x + LLF.w) + ' ' + midY + ' H' + TLF.x,
        stroke: 'var(--rule)', 'stroke-width': 1.4, opacity: 0.5
      }));
      if (!f.splice) layer.appendChild(svg('text', {
        x: (LLF.x + LLF.w + TLF.x) / 2, y: midY - 8, 'text-anchor': 'middle',
        'font-size': 7, text: 'JUNCTORS', opacity: 0.5
      }));
      layer.appendChild(svg('path', {
        d: 'M' + (MK.x + 40) + ' ' + MK.y + ' V' + (LLF.y + LLF.h + 10) +
           ' H' + (LLF.x + LLF.w / 2) + ' V' + (LLF.y + LLF.h),
        fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1, opacity: 0.4
      }));
      layer.appendChild(svg('path', {
        d: 'M' + (MK.x + MK.w - 40) + ' ' + MK.y + ' V' + (TLF.y + TLF.h + 10) +
           ' H' + (TLF.x + TLF.w / 2) + ' V' + (TLF.y + TLF.h),
        fill: 'none', stroke: 'var(--rule)', 'stroke-width': 1, opacity: 0.4
      }));
      // marker to number group, the link the ESS stands in on
      var ngLive = on('mk') && on('ng');
      layer.appendChild(svg('path', {
        d: 'M' + (MK.x + MK.w) + ' ' + (MK.y + MK.h / 2) + ' H' + NG.x,
        stroke: ngLive ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': ngLive ? 2.4 : 1, opacity: ngLive ? 1 : 0.4
      }));

      // trunks out of the trunk link frame
      layer.appendChild(svg('path', {
        d: 'M' + (TLF.x + TLF.w) + ' ' + midY + ' H' + (TLF.x + TLF.w + 72),
        stroke: on('tlf') ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': on('tlf') ? 2.4 : 1.2, opacity: on('tlf') ? 1 : 0.45
      }));
      layer.appendChild(svg('text', {
        x: TLF.x + TLF.w + 76, y: midY + 3, 'font-size': 7, text: 'TRUNKS',
        opacity: on('tlf') ? 1 : 0.45
      }));

      // where this feature bolts on
      if (f.tag) {
        var t = f.tag;
        layer.appendChild(svg('rect', {
          x: t.x, y: t.y, width: t.w, height: 26, rx: 2,
          fill: 'var(--paper)', stroke: 'var(--signal)', 'stroke-width': 1.4,
          'stroke-dasharray': '4 3'
        }));
        var tx = svg('text', {
          x: t.x + t.w / 2, y: t.y + 16, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 7.2, text: t.t
        });
        tx.style.fill = 'var(--signal)';
        layer.appendChild(tx);
        if (f.from) layer.appendChild(svg('path', {
          d: 'M' + f.from.x + ' ' + f.from.y + ' V' + f.to.y,
          stroke: 'var(--signal)', 'stroke-width': 1.4, 'stroke-dasharray': '3 3'
        }));
      }

      // line link pulsing goes the other way, so draw it going the other way
      if (f.arrowOut) {
        var ay = LLF.y + LLF.h + 34;
        layer.appendChild(svg('path', {
          d: 'M' + (LLF.x + LLF.w / 2) + ' ' + (LLF.y + LLF.h) + ' V' + ay +
             ' H' + (LLF.x - 2),
          fill: 'none', stroke: 'var(--signal)', 'stroke-width': 2.2
        }));
        layer.appendChild(svg('path', {
          d: 'M' + (LLF.x + 8) + ' ' + (ay - 4) + ' L' + (LLF.x - 2) + ' ' + ay +
             ' L' + (LLF.x + 8) + ' ' + (ay + 4) + ' Z',
          fill: 'var(--signal)'
        }));
        var ot = svg('text', {
          x: LLF.x - 8, y: ay + 3, 'text-anchor': 'end', class: 'lbl-b',
          'font-size': 7.5, text: 'TO THE PBX'
        });
        ot.style.fill = 'var(--signal)';
        layer.appendChild(ot);
      }

      // the range extender itself, cabled in from outside the frame
      if (f.splice) {
        var sx = LLF.x + LLF.w + 24, sy = midY - 14;
        layer.appendChild(svg('rect', {
          x: sx, y: sy, width: 112, height: 28, rx: 2,
          fill: 'var(--paper)', stroke: 'var(--signal)', 'stroke-width': 1.6
        }));
        var st = svg('text', {
          x: sx + 56, y: sy + 18, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 7.2, text: 'RANGE EXTENDER'
        });
        st.style.fill = 'var(--signal)';
        layer.appendChild(st);
        layer.appendChild(svg('path', {
          d: 'M' + sx + ' ' + midY + ' H' + (LLF.x + LLF.w - 16),
          stroke: 'var(--signal)', 'stroke-width': 2, 'stroke-dasharray': '3 2'
        }));
        layer.appendChild(svg('text', {
          x: sx + 56, y: sy + 42, 'text-anchor': 'middle', 'font-size': 6.8,
          text: 'mounted outside, cabled in'
        }));
      }

      layer.appendChild(svg('text', {
        x: VW / 2, y: VH - 10, 'text-anchor': 'middle', 'font-size': 7.5,
        text: 'ATTACHES AT: ' + f.at.toUpperCase()
      }));

      if (opts.onPick) opts.onPick(f, sel);
    }

    d.mount(mount, root);
    render();
    return {
      views: FEATS,
      show: function (k) { if (FEATS[k]) { sel = k; render(); } },
      get key() { return sel; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — the ESS answering as a number group
   * ------------------------------------------------------------------ */

  var ANSWERERS = {
    ng: {
      btn: 'NUMBER GROUP', title: 'NUMBER GROUP FRAME', sub: 'cross-connections, by hand',
      line: 'WIRES SOMEBODY PLACED BY HAND, ONE NUMBER AT A TIME',
      how: 'A field of wires somebody put there by hand. One frame per thousand numbers, ' +
           'and every assignment on it is a physical connection a person made.'
    },
    ess: {
      btn: 'No. 101 ESS', title: 'No. 101 ESS', sub: 'a stored program, translating',
      line: 'A STORED PROGRAM, ARRIVING AT THE SAME ANSWER',
      how: 'A computer. It translates the four digits to work out the called customer and ' +
           'the trunk to use, then hands back that trunk\u2019s line link frame appearance ' +
           'in the form the marker expects.'
    }
  };

  function impostorView(mount, opts) {
    opts = opts || {};
    var W = 960, H = 292;
    // the two message rows run in the gaps between boxes, so their captions go
    // clear above and below the whole row rather than over a box
    var BY = 112, BH = 84;
    var M = { x: 40, y: BY, w: 190, h: BH };
    var C = { x: 330, y: BY, w: 150, h: BH };
    var A = { x: 596, y: BY, w: 320, h: BH };
    var QY = BY + 26, AY = BY + 60;

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'The marker asking the same question of a number group frame and of a No. 101 ESS'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var who = 'ng';

    function render() {
      var a = ANSWERERS[who];
      d.clear(layer);

      [[M, 'MARKER', 'unchanged since 1948', false],
       [C, 'NUMBER GROUP', 'CONNECTOR', false],
       [A, a.title, a.sub, true]].forEach(function (p) {
        var b = p[0];
        layer.appendChild(svg('rect', {
          x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
          fill: p[3] ? 'var(--signal-wash)' : 'var(--paper-2)',
          stroke: p[3] ? 'var(--signal)' : 'var(--rule)', 'stroke-width': p[3] ? 2.2 : 1.2
        }));
        layer.appendChild(svg('text', {
          x: b.x + b.w / 2, y: b.y + 32, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 9, text: p[1]
        }));
        layer.appendChild(svg('text', {
          x: b.x + b.w / 2, y: b.y + 48, 'text-anchor': 'middle', 'font-size': 7,
          text: p[2]
        }));
      });

      // the question out and the answer back, drawn only in the gaps
      [[QY, M.x + M.w, C.x, 1], [QY, C.x + C.w, A.x, 1],
       [AY, C.x, M.x + M.w, -1], [AY, A.x, C.x + C.w, -1]].forEach(function (g) {
        var y = g[0], x1 = g[1], x2 = g[2], dir = g[3];
        layer.appendChild(svg('path', {
          d: 'M' + x1 + ' ' + y + ' H' + x2,
          stroke: 'var(--signal)', 'stroke-width': 2
        }));
        layer.appendChild(svg('path', {
          d: 'M' + (x2 - 8 * dir) + ' ' + (y - 4) + ' L' + x2 + ' ' + y +
             ' L' + (x2 - 8 * dir) + ' ' + (y + 4) + ' Z',
          fill: 'var(--signal)'
        }));
      });

      layer.appendChild(svg('text', {
        x: W / 2, y: BY - 16, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 8.5, text: 'FOUR DIGITS, OUT \u2192'
      }));
      layer.appendChild(svg('text', {
        x: W / 2, y: BY + BH + 24, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 8.5, text: '\u2190 A LINE LINK FRAME APPEARANCE, BACK'
      }));

      layer.appendChild(svg('text', {
        x: W / 2, y: H - 42, 'text-anchor': 'middle', 'font-size': 7.5, text: a.line
      }));
      layer.appendChild(svg('text', {
        x: W / 2, y: H - 16, 'text-anchor': 'middle', class: 'lbl-b', 'font-size': 8.5,
        text: 'THE MARKER CANNOT TELL THE DIFFERENCE, AND DOES NOT NEED TO'
      }));

      if (opts.onPick) opts.onPick(a, who);
    }

    d.mount(mount, root);
    render();
    return {
      set: function (k) { who = k; render(); },
      get who() { return who; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.attachView = attachView;
  XB.ui.impostorView = impostorView;
})(window.XB = window.XB || {});
