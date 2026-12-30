/*
 * The trouble recorder and the alarm system, from BSP 958-110-100 1.xx,
 * 3.13(g), 4.205-4.206 and 6.03-6.31.
 *
 * Two ideas carry this sheet.
 *
 * The first is 4.205 and 4.206 read together. A marker that runs into trouble
 * does not fail the call; the connector picks a different marker, "and in this
 * way, as long as there is an off-hook condition on the line, markers continue
 * to be selected until the call is completed". Meanwhile:
 *
 *   4.206  "Before it releases, each marker which encounters trouble causes
 *           the trouble recorder to make a trouble record."
 *
 * Retry with failover, and every failed attempt leaves a structured record
 * behind before it lets go. The customer gets their call; the maintenance
 * force gets a card per failure. Function (g) of the marker adds that
 * "abnormally delayed operation" starts the recorder too, so a timeout is
 * logged as readily as a hard fault.
 *
 * The second is 6.26-6.28. The alarm system locates a fault by lighting pilot
 * lamps from coarse to fine -- floor, main aisle, cross aisle, aisle, and then
 * the individual lamp on the frame itself. The building is the stack trace,
 * and you read it by walking it.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — trouble, retry, and a card for every attempt
   * ------------------------------------------------------------------ */

  var CHAIN = [
    { name: 'Line off hook', marker: 0, state: 'working', cards: 0,
      text: 'Somebody lifts a receiver. The marker connector picks a dial tone marker ' +
            'and hands it the call, exactly as on Sheet 5.' },
    { name: 'Trouble on marker 0', marker: 0, state: 'trouble', cards: 0,
      text: 'Something goes wrong. The practice is not fussy about what: a trouble ' +
            'condition, or merely abnormally delayed operation. A marker taking too ' +
            'long counts as a marker in trouble.' },
    { name: 'A card, then release', marker: 0, state: 'punch', cards: 1,
      text: 'Before it releases, the marker starts the trouble recorder, which punches ' +
            'a permanent card record of what was happening and which circuit units ' +
            'were on the call. Then, and only then, the marker lets go.' },
    { name: 'Another marker', marker: 1, state: 'working', cards: 1,
      text: 'The marker signals its connector to select another marker. Nothing was ' +
            'returned to the customer and nothing was given up on; the call simply ' +
            'moves to different hardware.' },
    { name: 'Trouble on marker 1', marker: 1, state: 'trouble', cards: 1,
      text: 'The second marker has trouble too. Maybe it is the marker, maybe it is ' +
            'whatever they are both reaching for. The office does not need to know ' +
            'which to keep going.' },
    { name: 'A second card', marker: 1, state: 'punch', cards: 2,
      text: 'Another card. Each marker that encounters trouble makes its own record, so ' +
            'the stack ends up describing the whole episode: which markers, in what ' +
            'order, reaching for what.' },
    { name: 'Marker 2 takes it', marker: 2, state: 'working', cards: 2,
      text: 'The process repeats, and as long as the line is still off hook, markers ' +
            'keep being selected. The retry loop is bounded by the customer, not by a ' +
            'counter: it stops when they give up or when the call goes through.' },
    { name: 'Call completed', marker: 2, state: 'done', cards: 2,
      text: 'It goes through. The customer heard a slightly long pause and nothing else. ' +
            'In the maintenance centre there are two cards that were not there a minute ' +
            'ago, and they are enough to go and find the fault.' }
  ];

  function troubleChain(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 280;
    var LINE = { x: 36, y: 96, w: 124, h: 56 };
    var MK = { y: 70, w: 136, h: 72, xs: [228, 396, 564] };
    var REC = { x: 744, y: 72, w: 180, h: 68 };

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A call moving between markers, each failure punching a card'
    });

    var base = svg('g', null);
    var live = svg('g', null);
    root.appendChild(base);
    root.appendChild(live);

    // the customer, who is unaware of all of this
    base.appendChild(svg('rect', {
      x: LINE.x, y: LINE.y, width: LINE.w, height: LINE.h, rx: 2,
      fill: 'var(--paper-2)', stroke: 'var(--signal)', 'stroke-width': 1.8
    }));
    base.appendChild(svg('text', {
      x: LINE.x + LINE.w / 2, y: LINE.y + 24, 'text-anchor': 'middle',
      class: 'lbl-b', 'font-size': 10, text: 'CUSTOMER LINE'
    }));
    base.appendChild(svg('text', {
      x: LINE.x + LINE.w / 2, y: LINE.y + 40, 'text-anchor': 'middle',
      'font-size': 8, text: 'still off hook'
    }));

    base.appendChild(svg('rect', {
      x: REC.x, y: REC.y, width: REC.w, height: REC.h, rx: 2,
      fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.2
    }));
    base.appendChild(svg('text', {
      x: REC.x + REC.w / 2, y: REC.y + 26, 'text-anchor': 'middle',
      class: 'lbl-b', 'font-size': 10, text: 'TROUBLE RECORDER'
    }));
    base.appendChild(svg('text', {
      x: REC.x + REC.w / 2, y: REC.y + 42, 'text-anchor': 'middle',
      'font-size': 8, text: 'at the master test frame'
    }));

    var idx = 0;

    function render() {
      var s = CHAIN[idx];
      d.clear(live);

      MK.xs.forEach(function (x, i) {
        var here = s.marker === i;
        var bad = here && (s.state === 'trouble' || s.state === 'punch');
        var done = i < s.marker;
        var g = svg('g', null);
        g.appendChild(svg('rect', {
          x: x, y: MK.y, width: MK.w, height: MK.h, rx: 2,
          fill: here ? 'var(--signal-wash)' : 'var(--paper-2)',
          stroke: here ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': here ? 2 : 1.1
        }));
        g.appendChild(svg('text', {
          x: x + MK.w / 2, y: MK.y + 26, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 10, text: 'MARKER ' + i
        }));
        g.appendChild(svg('text', {
          x: x + MK.w / 2, y: MK.y + 44, 'text-anchor': 'middle', 'font-size': 8,
          text: bad ? 'TROUBLE' : here ? (s.state === 'done' ? 'COMPLETED' : 'HANDLING THE CALL')
                : done ? 'released' : 'idle'
        }));
        if (bad) {
          g.appendChild(svg('path', {
            d: 'M' + (x + 14) + ' ' + (MK.y + 56) + ' h' + (MK.w - 28),
            stroke: 'var(--signal)', 'stroke-width': 2.4, fill: 'none',
            'stroke-dasharray': '5 4'
          }));
        }
        if (!here && !done) g.style.opacity = 0.42;
        live.appendChild(g);
      });

      // the connector reaching the marker in use
      var mx = MK.xs[s.marker];
      live.appendChild(svg('path', {
        d: 'M' + (LINE.x + LINE.w) + ' ' + (LINE.y + LINE.h / 2) +
           ' H' + (mx - 14) + ' V' + (MK.y + MK.h / 2) + ' H' + mx,
        stroke: 'var(--signal)', 'stroke-width': 2, fill: 'none'
      }));
      live.appendChild(svg('text', {
        x: LINE.x + LINE.w + 10, y: LINE.y + LINE.h / 2 - 7, 'font-size': 7.5,
        text: 'MARKER CONNECTOR'
      }));

      // the card being punched, and the ones already on the desk
      if (s.state === 'punch') {
        // routed over the top, because a straight run would cross the markers
        // between this one and the recorder
        live.appendChild(svg('path', {
          d: 'M' + (mx + MK.w / 2) + ' ' + MK.y + ' V44 H' + (REC.x + REC.w / 2) +
             ' V' + REC.y,
          stroke: 'var(--signal)', 'stroke-width': 2.2, fill: 'none'
        }));
        var startLbl = svg('text', {
          x: (mx + MK.w / 2 + REC.x + REC.w / 2) / 2, y: 38, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 8, text: 'START RECORDER'
        });
        startLbl.style.fill = 'var(--signal)';
        live.appendChild(startLbl);
      }

      for (var c = 0; c < s.cards; c++) {
        var cy = REC.y + REC.h + 24 + c * 34;
        var fresh = (s.state === 'punch' && c === s.cards - 1);
        var cg = svg('g', null);
        cg.appendChild(svg('rect', {
          x: REC.x + 18, y: cy, width: REC.w - 36, height: 26, rx: 1.5,
          fill: fresh ? 'var(--signal-wash)' : 'var(--paper)',
          stroke: fresh ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': fresh ? 1.8 : 1
        }));
        for (var h = 0; h < 10; h++) {
          cg.appendChild(svg('circle', {
            cx: REC.x + 28 + h * 13, cy: cy + 9, r: 1.6,
            fill: (h + c) % 3 === 0 ? 'var(--ink-3)' : 'none',
            stroke: (h + c) % 3 === 0 ? 'none' : 'var(--rule-soft)', 'stroke-width': 0.5
          }));
        }
        cg.appendChild(svg('text', {
          x: REC.x + 24, y: cy + 21, 'font-size': 6.8,
          text: 'MARKER ' + c + ' \u00B7 UNITS ON CALL'
        }));
        live.appendChild(cg);
      }
      if (s.cards) {
        live.appendChild(svg('text', {
          x: REC.x + REC.w / 2, y: VH - 8, 'text-anchor': 'middle', 'font-size': 7.5,
          text: s.cards === 1 ? 'ONE CARD' : s.cards + ' CARDS'
        }));
      }

      if (opts.onStep) opts.onStep(s, idx, CHAIN.length);
    }

    d.mount(mount, root);
    render();

    return {
      steps: CHAIN,
      go: function (i) { idx = Math.max(0, Math.min(CHAIN.length - 1, i)); render(); },
      get idx() { return idx; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — walking the pilot lamps to the fault
   * ------------------------------------------------------------------ */

  var TIERS = [
    { key: 'none', lamp: 'ALARM SOUNDS', where: 'somewhere in the building',
      text: 'An alarm goes off. For a major alarm it is the tone bar; for a minor one, ' +
            'an ordinary customer telephone set, wired up as a sounder because the ' +
            'office had plenty of them and they already made a noise people recognised.' },
    { key: 'floor', lamp: 'FLOOR PILOT', where: 'which floor',
      text: 'The first lamp tells you the floor. That is all it tells you, and in a ' +
            'building with several floors of switching equipment it is a real answer.' },
    { key: 'main', lamp: 'MAIN AISLE PILOT', where: 'which main aisle',
      text: 'The main aisle pilot narrows it to one length of the room. You are walking ' +
            'now, and each lamp you reach has already removed most of the building from ' +
            'consideration.' },
    { key: 'cross', lamp: 'CROSS AISLE PILOT', where: 'which cross aisle',
      text: 'The cross aisle pilot turns you. The search is a tree, and the lamps are ' +
            'the branches, laid out in the floor plan itself.' },
    { key: 'aisle', lamp: 'AISLE PILOT', where: 'which aisle',
      text: 'Each aisle has a red pilot lamp for major alarms and a green one for minor. ' +
            'The colour has already told you how worried to be before you can see which ' +
            'frame it is.' },
    { key: 'frame', lamp: 'EQUIPMENT LAMP', where: 'which frame',
      text: 'And an individual lamp indicates the equipment causing the alarm. You are ' +
            'standing in front of it. The building has just told you where its fault is, ' +
            'one lamp at a time, and you found it by walking.' }
  ];

  function alarmPlan(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 300;
    var FLOOR = { x: 36, y: 56, w: 596, h: 212 };
    var MAIN = { x: 44, y: 212, w: 580, h: 16 };
    var CROSS = { x: 268, y: 68, w: 14, h: 144 };
    var AISLES = [352, 420, 488, 556];
    var COLUMNS = [300, 364, 432, 500, 568];
    var ROWS = [96, 150];
    var TARGET_AISLE = 488;
    var TARGET_FRAME = { col: 500, row: 150 };

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'A floor plan with pilot lamps narrowing down to one frame'
    });

    var plan = svg('g', null);
    var legend = svg('g', null);
    root.appendChild(plan);
    root.appendChild(legend);

    var idx = 0;

    function lit(on) {
      return on ? 'var(--signal)' : 'var(--rule)';
    }

    function render() {
      var tier = TIERS[idx];
      var reached = idx;  // how far down the tree the lamps have taken us
      d.clear(plan);
      d.clear(legend);

      // the floor
      plan.appendChild(svg('rect', {
        x: FLOOR.x, y: FLOOR.y, width: FLOOR.w, height: FLOOR.h, rx: 2,
        fill: reached >= 1 ? 'var(--signal-wash)' : 'var(--paper-2)',
        stroke: lit(reached >= 1), 'stroke-width': reached >= 1 ? 1.8 : 1
      }));
      plan.appendChild(svg('text', {
        x: FLOOR.x + 10, y: FLOOR.y + 16, class: 'lbl-b', 'font-size': 8,
        text: 'SWITCHING FLOOR'
      }));

      // frame rows, so the aisles have something to be between
      ROWS.forEach(function (ry) {
        COLUMNS.forEach(function (cx) {
          var isTarget = cx === TARGET_FRAME.col && ry === TARGET_FRAME.row;
          var on = isTarget && reached >= 5;
          plan.appendChild(svg('rect', {
            x: cx, y: ry, width: 46, height: 30, rx: 1,
            fill: on ? 'var(--signal)' : 'var(--paper)',
            stroke: on ? 'var(--signal)' : 'var(--rule-soft)',
            'stroke-width': on ? 2.2 : 0.8
          }));
          if (on) {
            var t = svg('text', {
              x: cx + 23, y: ry + 19, 'text-anchor': 'middle', 'font-size': 7.5,
              text: 'HERE'
            });
            t.style.fill = 'var(--paper)';
            plan.appendChild(t);
          }
        });
      });

      // main aisle
      plan.appendChild(svg('rect', {
        x: MAIN.x, y: MAIN.y, width: MAIN.w, height: MAIN.h, rx: 1,
        fill: reached >= 2 ? 'var(--signal-wash)' : 'none',
        stroke: lit(reached >= 2), 'stroke-width': reached >= 2 ? 1.8 : 0.8
      }));
      plan.appendChild(svg('text', {
        x: MAIN.x + 8, y: MAIN.y + 12, 'font-size': 7, text: 'MAIN AISLE'
      }));

      // cross aisle
      plan.appendChild(svg('rect', {
        x: CROSS.x, y: CROSS.y, width: CROSS.w, height: CROSS.h, rx: 1,
        fill: reached >= 3 ? 'var(--signal-wash)' : 'none',
        stroke: lit(reached >= 3), 'stroke-width': reached >= 3 ? 1.8 : 0.8
      }));

      // the aisles themselves
      AISLES.forEach(function (ax) {
        var on = reached >= 4 && ax === TARGET_AISLE;
        plan.appendChild(svg('rect', {
          x: ax, y: 76, width: 10, height: 132, rx: 1,
          fill: on ? 'var(--signal-wash)' : 'none',
          stroke: lit(on), 'stroke-width': on ? 1.8 : 0.8
        }));
        // every aisle carries a red lamp and a green one
        plan.appendChild(svg('circle', {
          cx: ax + 5, cy: 70, r: on ? 4 : 2.6,
          fill: on ? 'var(--signal)' : 'var(--rule)'
        }));
        if (on) plan.appendChild(svg('text', {
          x: ax + 5, y: 62, 'text-anchor': 'middle', class: 'lbl-b', 'font-size': 7,
          text: 'RED \u00B7 MAJOR'
        }));
      });

      // the legend, which is the search itself written down
      TIERS.forEach(function (t, i) {
        var on = i <= idx;
        var y = 72 + i * 38;
        legend.appendChild(svg('circle', {
          cx: 684, cy: y - 4, r: i === idx ? 6 : 4,
          fill: on ? 'var(--signal)' : 'var(--rule-soft)'
        }));
        legend.appendChild(svg('text', {
          x: 700, y: y, class: 'lbl-b', 'font-size': 9, text: t.lamp
        })).style.opacity = on ? 1 : 0.4;
        legend.appendChild(svg('text', {
          x: 700, y: y + 13, 'font-size': 7.5, text: t.where
        })).style.opacity = on ? 1 : 0.4;
        if (i < TIERS.length - 1) {
          legend.appendChild(svg('path', {
            d: 'M684 ' + (y + 3) + ' V' + (y + 30),
            stroke: on && i < idx ? 'var(--signal)' : 'var(--rule-soft)',
            'stroke-width': on && i < idx ? 2 : 1, fill: 'none'
          }));
        }
      });

      if (opts.onStep) opts.onStep(tier, idx, TIERS.length);
    }

    d.mount(mount, root);
    render();

    return {
      tiers: TIERS,
      go: function (i) { idx = Math.max(0, Math.min(TIERS.length - 1, i)); render(); },
      get idx() { return idx; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.troubleChain = troubleChain;
  XB.ui.alarmPlan = alarmPlan;
})(window.XB = window.XB || {});
