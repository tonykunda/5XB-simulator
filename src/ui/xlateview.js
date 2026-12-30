/*
 * Foreign area translation and the rest of the translation chain, from BSP
 * 958-110-100 4.20-4.23, 3.22, 4.64, 4.184-4.186 and 4.193-4.194.
 *
 * The office asks three different questions about one dialled number, at three
 * different moments, with three different pieces of equipment, and the number
 * is a different thing by the end.
 *
 *   PRETRANSLATION (4.20-4.23). Before the marker is even called: "the process
 *   of determining from the first, second, or third digit how many digits the
 *   register expects to receive on a particular call." Simple numbering plans
 *   do it inside the originating register; complex ones need a pretranslator
 *   circuit, called in by its connector once the second or third digit is set.
 *   It also spots "stations delay" -- a party letter coming, so wait for one
 *   more digit.
 *
 *   FOREIGN AREA TRANSLATION (4.184-4.186). The marker, holding all the
 *   digits, asks which way out. The answer is an "area-route indication", and
 *   there are at most 200 of them, 100 for each pair of translators. The whole
 *   continent, as far as this office is concerned, has 200 different answers.
 *   Two translators minimum, six maximum, for a marker group.
 *
 *   The translator is "momentarily associated" with the marker and is released
 *   the instant its answer passes through the connector -- before the marker
 *   has even used it. A timing circuit in the marker guards against the
 *   translator or the connector failing to respond.
 *
 *   CODE CONVERSION (4.193-4.194). What to actually say to the next machine.
 *   Routing through an intermediate step-by-step office may require outpulsing
 *   "digits which do not correspond to those dialed by a customer or
 *   operator", because step-by-step trunking is "on an arbitrary code basis".
 *   Senders carry up to three arbitrary digits, which may be substituted for
 *   the directory code or prefixed ahead of it.
 *
 * 4.64 is where the dialling itself is defined: three-digit area code, seven
 * digit number, with an optional 0 or 1 in front. The 0 asks for assistance.
 * The 1 is a guard rail -- a toll access digit "to prevent incorrectly dialed
 * calls from completing to toll points".
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  /* ------------------------------------------------------------------ *
   * Figure A — three questions about the same digits
   * ------------------------------------------------------------------ */

  var STAGES = {
    pre: {
      btn: 'PRETRANSLATION', who: 'PRETRANSLATOR', when: 'before the marker',
      q: 'HOW MANY DIGITS AM I GETTING?',
      a: 'ELEVEN, AND NO PARTY LETTER',
      seen: 2, ref: 'BSP 4.20\u20134.23',
      name: 'Pretranslation',
      text: 'The register has two digits and already needs to know how long the number ' +
            'will be, because it cannot call a marker until the dialling is finished. ' +
            'Simple numbering plans work it out inside the register. Complicated ones ' +
            'call in a pretranslator, which also watches for stations delay: a party ' +
            'letter coming, so wait for one more digit.'
    },
    fat: {
      btn: 'FOREIGN AREA', who: 'FOREIGN AREA TRANSLATOR', when: 'during marker translation',
      q: 'WHICH WAY OUT?',
      a: 'AREA-ROUTE INDICATION',
      seen: 11, ref: 'BSP 4.184\u20134.186',
      name: 'Foreign area translation',
      text: 'Now the marker has everything and wants a direction. Not a place: a ' +
            'direction. What comes back is an area-route indication, and there are at ' +
            'most two hundred of them in the whole office. Every destination in the ' +
            'United States and Canada, sorted into two hundred answers, because from here ' +
            'there are only two hundred meaningfully different ways to leave.'
    },
    conv: {
      btn: 'CODE CONVERSION', who: 'OUTGOING SENDER', when: 'on the way out',
      q: 'WHAT DO I ACTUALLY SEND?',
      a: 'NOT WHAT ANYONE DIALLED',
      seen: 11, ref: 'BSP 4.193\u20134.194',
      name: 'Code conversion',
      text: 'The last question, and the strangest answer. If the call routes through a ' +
            'step-by-step office whose trunking runs on an arbitrary code basis, this ' +
            'office must outpulse digits which do not correspond to those dialled by ' +
            'anybody. Up to three arbitrary digits, either substituted for the directory ' +
            'code or prefixed in front of it.'
    }
  };

  var DIALLED = '1 415 555 0123';

  function xlateChain(mount, opts) {
    opts = opts || {};
    var VW = 960, VH = 326;

    var root = svg('svg', {
      viewBox: '0 0 ' + VW + ' ' + VH, role: 'img',
      'aria-label': 'Three translation stages asking three different questions of one dialled number'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var sel = 'pre';

    function render() {
      var s = STAGES[sel];
      d.clear(layer);

      // the number as dialled, with the digits this stage has so far
      var digits = DIALLED.replace(/ /g, '');
      var DX = 150, DY = 86, DW = 26;
      layer.appendChild(svg('text', {
        x: DX, y: DY - 18, class: 'lbl-b', 'font-size': 8.5,
        text: 'WHAT THE CUSTOMER DIALLED'
      }));
      for (var i = 0; i < digits.length; i++) {
        var got = i < s.seen;
        layer.appendChild(svg('rect', {
          x: DX + i * DW, y: DY, width: DW - 4, height: 32, rx: 2,
          fill: got ? 'var(--signal)' : 'var(--paper-2)',
          stroke: got ? 'var(--signal)' : 'var(--rule)', 'stroke-width': 1.2,
          opacity: got ? 0.92 : 0.5
        }));
        var dt = svg('text', {
          x: DX + i * DW + (DW - 4) / 2, y: DY + 21, 'text-anchor': 'middle',
          class: 'lbl-b', 'font-size': 11, text: digits[i]
        });
        dt.style.fill = got ? 'var(--paper)' : 'var(--ink-3)';
        layer.appendChild(dt);
      }
      layer.appendChild(svg('text', {
        x: DX + digits.length * DW + 14, y: DY + 21, 'font-size': 7.5,
        text: s.seen + ' of ' + digits.length + ' in hand'
      }));
      // what the 1 and the 0 are for (4.64)
      layer.appendChild(svg('text', {
        x: DX, y: DY + 50, 'font-size': 7,
        text: 'the leading 1 is a toll access digit, there to stop a call reaching a toll point by mistake. A 0 there asks for an operator.'
      }));

      // who is asking, and what they get back
      var BX = 150, BY = 176, BW = 300, BH = 74;
      var AX = 540, AW = 300;
      layer.appendChild(svg('rect', {
        x: BX, y: BY, width: BW, height: BH, rx: 2,
        fill: 'var(--signal-wash)', stroke: 'var(--signal)', 'stroke-width': 2.2
      }));
      layer.appendChild(svg('text', {
        x: BX + BW / 2, y: BY + 28, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 9.5, text: s.who
      }));
      layer.appendChild(svg('text', {
        x: BX + BW / 2, y: BY + 44, 'text-anchor': 'middle', 'font-size': 7.5,
        text: s.when
      }));
      layer.appendChild(svg('text', {
        x: BX + BW / 2, y: BY + 60, 'text-anchor': 'middle', 'font-size': 7,
        text: s.ref
      }));

      layer.appendChild(svg('path', {
        d: 'M' + (BX + BW) + ' ' + (BY + BH / 2) + ' H' + AX,
        stroke: 'var(--signal)', 'stroke-width': 2
      }));
      layer.appendChild(svg('path', {
        d: 'M' + (AX - 9) + ' ' + (BY + BH / 2 - 4) + ' L' + AX + ' ' + (BY + BH / 2) +
           ' L' + (AX - 9) + ' ' + (BY + BH / 2 + 4) + ' Z',
        fill: 'var(--signal)'
      }));

      layer.appendChild(svg('text', {
        x: BX + BW / 2, y: BY - 14, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 10, text: s.q
      }));
      layer.appendChild(svg('rect', {
        x: AX, y: BY + 14, width: AW, height: 46, rx: 2,
        fill: 'var(--paper)', stroke: 'var(--signal)', 'stroke-width': 1.6,
        'stroke-dasharray': '5 3'
      }));
      var at = svg('text', {
        x: AX + AW / 2, y: BY + 42, 'text-anchor': 'middle', class: 'lbl-b',
        'font-size': 10, text: s.a
      });
      at.style.fill = 'var(--signal)';
      layer.appendChild(at);

      layer.appendChild(svg('text', {
        x: VW / 2, y: VH - 10, 'text-anchor': 'middle', 'font-size': 7.5,
        text: 'THE NUMBER ABOVE IS ILLUSTRATIVE. THE QUESTIONS ARE NOT.'
      }));

      if (opts.onPick) opts.onPick(s, sel);
    }

    d.mount(mount, root);
    render();
    return {
      views: STAGES,
      show: function (k) { if (STAGES[k]) { sel = k; render(); } },
      get key() { return sel; }
    };
  }

  /* ------------------------------------------------------------------ *
   * Figure B — borrowed for a moment
   * ------------------------------------------------------------------ */

  var LIFE = [
    { on: ['mk', 'conn'], busy: false, held: false, reach: 'pref',
      name: 'The marker wants a direction',
      text: 'The completing marker has the dialled digits, the class of call, and where ' +
            'the call came from, and it has worked out that this one needs foreign area ' +
            'translation. It reaches for a translator through a foreign area translator ' +
            'connector, and starts a timing circuit as it does.' },
    { on: ['mk', 'conn', 'alt'], busy: true, held: false, reach: 'alt',
      name: 'The preferred one is busy',
      text: 'There are between two and six translators for the whole marker group, so ' +
            'finding one engaged is ordinary. A transfer arrangement in the connector ' +
            'reaches the idle alternate instead. The same preferred-then-alternate habit ' +
            'as the routes on the last sheet.' },
    { on: ['mk', 'conn', 'alt'], busy: true, held: true, reach: 'alt',
      name: 'One indication comes back',
      text: 'Two pairs of translators hold at most two hundred area-route indications, a ' +
            'hundred to a pair, and exactly one of them is passed to the marker. That is ' +
            'the entire answer: a number that means a direction.' },
    { on: ['mk', 'conn'], busy: true, held: false,
      name: 'And the translator is gone',
      text: 'The moment the indication passes through the connector, the translator is ' +
            'released. Not when the call connects, not when the marker finishes: the ' +
            'instant it has answered. It is scarce, it has done its one job, and holding ' +
            'it any longer would be waste.' },
    { on: ['mk'], busy: false, held: false,
      name: 'The marker finishes alone',
      text: 'With the indication in hand the marker connects the call to the proper ' +
            'outgoing trunk, completes its functions, and releases. When the marker ' +
            'releases, the connector releases too, and nothing anywhere remembers that ' +
            'the question was ever asked.' }
  ];

  function faTranslator(mount, opts) {
    opts = opts || {};
    var W = 960, H = 300;
    var MK = { x: 40, y: 118, w: 190, h: 74 };
    var CN = { x: 320, y: 118, w: 180, h: 74 };
    var T1 = { x: 596, y: 70, w: 320, h: 58 };
    var T2 = { x: 596, y: 164, w: 320, h: 58 };

    var root = svg('svg', {
      viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'A marker borrowing a foreign area translator and releasing it as soon as it answers'
    });
    var layer = svg('g', null);
    root.appendChild(layer);
    var idx = 0;

    function render() {
      var s = LIFE[idx];
      var on = function (k) { return s.on.indexOf(k) >= 0; };
      d.clear(layer);

      [[MK, 'COMPLETING MARKER', on('mk') ? 'timing circuit running' : ''],
       [CN, 'TRANSLATOR', 'CONNECTOR']].forEach(function (p) {
        var b = p[0], lit = p[0] === MK ? on('mk') : on('conn');
        layer.appendChild(svg('rect', {
          x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
          fill: lit ? 'var(--signal-wash)' : 'var(--paper-2)',
          stroke: lit ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': lit ? 2.2 : 1.1, opacity: lit ? 1 : 0.4
        }));
        layer.appendChild(svg('text', {
          x: b.x + b.w / 2, y: b.y + 30, 'text-anchor': 'middle', class: 'lbl-b',
          'font-size': 9, text: p[1], opacity: lit ? 1 : 0.4
        }));
        if (p[2]) layer.appendChild(svg('text', {
          x: b.x + b.w / 2, y: b.y + 46, 'text-anchor': 'middle', 'font-size': 7,
          text: p[2], opacity: lit ? 1 : 0.4
        }));
      });

      [[T1, 'PREFERRED TRANSLATOR', s.busy, false],
       [T2, 'ALTERNATE TRANSLATOR', false, on('alt')]].forEach(function (p) {
        var b = p[0], busy = p[2], lit = p[3];
        layer.appendChild(svg('rect', {
          x: b.x, y: b.y, width: b.w, height: b.h, rx: 2,
          fill: lit && s.held ? 'var(--signal-wash)' : 'var(--paper-2)',
          stroke: lit ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': lit ? 2.2 : 1.1, opacity: lit || busy ? 1 : 0.4
        }));
        layer.appendChild(svg('text', {
          x: b.x + 14, y: b.y + 24, class: 'lbl-b', 'font-size': 8.5,
          text: p[1], opacity: lit || busy ? 1 : 0.45
        }));
        layer.appendChild(svg('text', {
          x: b.x + 14, y: b.y + 40, 'font-size': 7,
          text: '100 area-route indications to a pair',
          opacity: lit || busy ? 0.9 : 0.4
        }));
        if (busy && !lit) {
          var bt = svg('text', {
            x: b.x + b.w - 14, y: b.y + 24, 'text-anchor': 'end', class: 'lbl-b',
            'font-size': 8, text: 'BUSY'
          });
          bt.style.fill = 'var(--signal)';
          layer.appendChild(bt);
        }
        if (lit && s.held) {
          var ht = svg('text', {
            x: b.x + b.w - 14, y: b.y + 24, 'text-anchor': 'end', class: 'lbl-b',
            'font-size': 8, text: 'ANSWERING'
          });
          ht.style.fill = 'var(--signal)';
          layer.appendChild(ht);
        }
      });

      layer.appendChild(svg('path', {
        d: 'M' + (MK.x + MK.w) + ' ' + (MK.y + MK.h / 2) + ' H' + CN.x,
        stroke: on('conn') ? 'var(--signal)' : 'var(--rule)',
        'stroke-width': on('conn') ? 2.2 : 1, opacity: on('conn') ? 1 : 0.35
      }));
      if (s.reach) {
        var tgt = s.reach === 'alt' ? T2 : T1;
        layer.appendChild(svg('path', {
          d: 'M' + (CN.x + CN.w) + ' ' + (CN.y + CN.h / 2) + ' H 548 V' +
             (tgt.y + tgt.h / 2) + ' H' + tgt.x,
          fill: 'none', stroke: s.held ? 'var(--signal)' : 'var(--rule)',
          'stroke-width': s.held ? 2.2 : 1, opacity: s.held ? 1 : 0.35
        }));
      }

      layer.appendChild(svg('text', {
        x: 40, y: 30, class: 'lbl-b', 'font-size': 9,
        text: 'TWO TO SIX TRANSLATORS FOR THE WHOLE MARKER GROUP'
      }));
      layer.appendChild(svg('text', {
        x: 40, y: 46, 'font-size': 7.5,
        text: 'at most 200 area-route indications between them, and the entire continent sorted into those 200'
      }));

      layer.appendChild(svg('text', {
        x: W / 2, y: H - 10, 'text-anchor': 'middle', 'font-size': 7.5,
        text: s.name.toUpperCase()
      }));

      if (opts.onStep) opts.onStep(s, idx, LIFE.length);
    }

    d.mount(mount, root);
    render();
    return {
      steps: LIFE,
      go: function (i) { idx = Math.max(0, Math.min(LIFE.length - 1, i)); render(); },
      get idx() { return idx; }
    };
  }

  XB.ui = XB.ui || {};
  XB.ui.xlateChain = xlateChain;
  XB.ui.faTranslator = faTranslator;
})(window.XB = window.XB || {});
