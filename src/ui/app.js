/*
 * Page wiring. Each sheet gets its own office so that loading one to
 * destruction does not disturb the others.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var el = d.el;

  /* A config with shorter human delays, so the demonstrations do not spend
     three minutes waiting out a conversation. The fabric is untouched. */
  function demoConfig() {
    var cfg = Object.create(XB.config);
    cfg.timing = Object.assign({}, XB.config.timing, {
      answerDelayMin: 1400,
      answerDelayMax: 2600,
      conversationMin: 12000,
      conversationMax: 45000
    });
    return cfg;
  }

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else { fn(); }
  }

  /* ------------------------------------------------------------------ *
   * Hero — the crosspoint, cycling
   * ------------------------------------------------------------------ */

  function initCrosspoint() {
    var stage = d.$('#hero-xpt');
    var bar = d.$('#hero-xpt-bar');
    var caption = d.$('#hero-xpt-caption');
    var stepsMount = d.$('#xpt-steps');
    if (!stage) return;

    var view = XB.ui.crosspointDetail(stage);
    var phase = 0, playing = true, elapsed = 0;

    // The five phases also appear as the sequence panel on Sheet 1.
    var stepNodes = view.phases.map(function (p, i) {
      return el('div', { class: 'step', 'data-active': 'false' }, [
        el('div', { class: 'step__no', text: String(i) }),
        el('div', { class: 'step__body' }, [
          el('div', { class: 'step__title', text: p.name }),
          el('div', { class: 'step__text', text: p.text })
        ])
      ]);
    });
    if (stepsMount) d.mount(stepsMount, stepNodes);

    var phaseLabel = el('span', { class: 'note mono' });
    var playButton = el('button', {
      type: 'button', class: 'primary', text: 'Pause',
      onclick: function () {
        playing = !playing;
        playButton.textContent = playing ? 'Pause' : 'Play';
      }
    });
    var stepButton = el('button', {
      type: 'button', text: 'Step',
      onclick: function () {
        playing = false;
        playButton.textContent = 'Play';
        show((phase + 1) % view.phases.length);
      }
    });
    d.mount(bar, [playButton, stepButton, phaseLabel]);

    function show(next) {
      phase = next;
      elapsed = 0;
      view.setPhase(phase);
      var info = view.phases[phase];
      phaseLabel.textContent = phase + ' / ' + (view.phases.length - 1) + ' · ' + info.name;
      caption.innerHTML = '<b>' + info.name + '.</b> ' + info.text;
      stepNodes.forEach(function (node, i) {
        node.setAttribute('data-active', i === phase ? 'true' : 'false');
      });
    }

    show(0);

    var ticker = d.ticker(stage, function (dt) {
      if (!playing) return;
      elapsed += dt;
      // Linger on phase 3, which is the one that matters.
      var dwell = phase === 3 ? 3400 : 1900;
      if (elapsed >= dwell) show((phase + 1) % view.phases.length);
    });
    ticker.start();
  }

  /* ------------------------------------------------------------------ *
   * Hero statistics
   * ------------------------------------------------------------------ */

  function initStats() {
    var mount = d.$('#hero-stats');
    if (!mount) return;
    var c = XB.config, dv = c.derived;
    var items = [
      [dv.totalLines.toLocaleString(), 'Subscriber lines'],
      [dv.totalJunctors.toLocaleString(), 'Junctors'],
      [String(c.markers.length), 'Markers'],
      ['100', 'Candidate paths per hunt'],
      ['< 1 s', 'Marker holding time']
    ];
    d.mount(mount, items.map(function (item) {
      return el('div', { class: 'stat' }, [
        el('div', { class: 'stat__value', text: item[0] }),
        el('div', { class: 'stat__label', text: item[1] })
      ]);
    }));
  }

  /* ------------------------------------------------------------------ *
   * Sheet 2 — the switch
   * ------------------------------------------------------------------ */

  function initSwitch() {
    var mount = d.$('#switch-board');
    if (!mount) return;
    var readout = d.$('#switch-readout');

    var board = XB.ui.switchBoard(mount, {
      onChange: function (state) {
        readout.textContent = state.held + ' crosspoint' + (state.held === 1 ? '' : 's') +
          ' held · ' + state.verticalsCommitted + ' of 20 verticals committed · ' +
          'all 5 select bars free';
      }
    });

    d.$('#switch-clear').addEventListener('click', function () { board.releaseAll(); });
  }

  /* ------------------------------------------------------------------ *
   * Sheet 3 — office schematic
   * ------------------------------------------------------------------ */

  function initSchematic() {
    var mount = d.$('#office-schematic');
    if (!mount) return;
    XB.ui.officeSchematic(mount, XB.Office.create(demoConfig()));
  }

  /* ------------------------------------------------------------------ *
   * Sheet 4 — the path hunt
   * ------------------------------------------------------------------ */

  function initHunt() {
    var mount = d.$('#hunt-ladder');
    if (!mount) return;

    var cfg = demoConfig();
    var office = XB.Office.create(cfg);
    var ladder = XB.ui.channelLadder(mount);
    var caption = d.$('#hunt-caption');
    var baseCaption = caption.innerHTML;

    function idleLine() {
      for (var i = 0; i < 400; i++) {
        var line = office.lines[Math.floor(Math.random() * office.lines.length)];
        if (line.state === 'idle') return line;
      }
      return null;
    }

    function runHunt() {
      var line = idleLine();
      if (!line) { caption.textContent = 'Every line in the office is busy.'; return; }

      var hunt = XB.Marker.huntToGroup(office, line, function (t) {
        return t.kind === 'register';
      }, office.rotation++);

      var result = ladder.show(hunt);
      var census = XB.Fabric.census(office);

      if (result.chosen) {
        caption.innerHTML = '<b>' + line.dn + '</b> off hook at LLF ' + line.llf +
          ', line switch ' + line.lineSwitch + ', vertical ' + line.vertical +
          '. The marker tested ' + result.total + ' paths together, found ' +
          result.usable + ' idle, and took channel ' + result.chosen.channel +
          '. Fabric currently holding ' + census.junctorsBusy + ' of ' +
          census.junctorsTotal + ' junctors.';
      } else {
        caption.innerHTML = '<b>Blocked.</b> ' + line.dn + ' can reach no idle ' +
          'register: all ' + result.total + ' candidate paths have at least one ' +
          'held link. In a step office this call would have failed much earlier.';
      }
    }

    /* Put real calls into the office so the red cells mean something. */
    function addTraffic() {
      for (var i = 0; i < 26; i++) {
        var line = idleLine();
        if (line) XB.Office.originate(office, line, null);
      }
      for (var t = 0; t < 240; t++) XB.Office.step(office, 50);
      runHunt();
    }

    function reset() {
      office = XB.Office.create(cfg);
      ladder.reset();
      caption.innerHTML = baseCaption;
    }

    d.$('#hunt-run').addEventListener('click', runHunt);
    d.$('#hunt-load').addEventListener('click', addTraffic);
    d.$('#hunt-reset').addEventListener('click', reset);
    runHunt();
  }

  /* ------------------------------------------------------------------ *
   * Sheet 5 — one call, end to end
   * ------------------------------------------------------------------ */

  var CALL_STEPS = [
    {
      title: 'Receiver off hook',
      text: 'The line relay operates and the line link frame asks for a marker.',
      match: function (c) { return c.state === 'off-hook'; }
    },
    {
      title: 'Dial tone marker seized',
      text: 'The marker identifies the calling line’s equipment location and reads ' +
            'its class of service.',
      match: function (c) { return c.state === 'dtm-working'; }
    },
    {
      title: 'Path hunt to an originating register',
      text: 'Register and path are chosen together — an idle register the marker ' +
            'cannot reach is no use to anybody.',
      match: function (c) { return c.state === 'dial-tone' && c.originating; }
    },
    {
      title: 'Dial tone, and the digits',
      text: 'The marker has already released. The register holds the connection and ' +
            'stores the dialled number.',
      match: function (c) { return c.state === 'dialing'; }
    },
    {
      title: 'Completing marker and number group',
      text: 'The register hands over the called number. A number group frame ' +
            'translates it to a line equipment location.',
      match: function (c) { return c.state === 'cm-working'; }
    },
    {
      title: 'Call-back — the dial tone path is released',
      text: 'Line link, junctor, trunk link and register all go back into service ' +
            'before the talking path is built.',
      match: function (c) { return c.state === 'cm-completing'; }
    },
    {
      title: 'Talking path through an intraoffice trunk',
      text: 'Two fresh paths: calling line to the trunk’s A appearance, B appearance ' +
            'to the called line.',
      match: function (c) { return c.state === 'ringing'; }
    },
    {
      title: 'Answer',
      text: 'Ringing trips, the trunk cuts through, and every crosspoint holds itself ' +
            'until somebody hangs up.',
      match: function (c) { return c.state === 'talking'; }
    }
  ];

  function initCall() {
    var mount = d.$('#call-ladder');
    if (!mount) return;

    var cfg = demoConfig();
    var office = XB.Office.create(cfg);
    var ladder = XB.ui.channelLadder(mount);
    var logMount = d.$('#call-log');
    var stepsMount = d.$('#call-steps');
    var fromInput = d.$('#call-from');
    var toInput = d.$('#call-to');

    var stepNodes = CALL_STEPS.map(function (s, i) {
      return el('div', { class: 'step', 'data-active': 'false' }, [
        el('div', { class: 'step__no', text: String(i + 1) }),
        el('div', { class: 'step__body' }, [
          el('div', { class: 'step__title', text: s.title }),
          el('div', { class: 'step__text', text: s.text })
        ])
      ]);
    });
    d.mount(stepsMount, stepNodes);

    var active = null;
    var lastHunt = null;
    var logged = 0;

    function pickPair() {
      var a = office.lines[Math.floor(Math.random() * office.lines.length)];
      var b;
      do { b = office.lines[Math.floor(Math.random() * office.lines.length)]; }
      while (b.id === a.id || b.llf === a.llf);
      fromInput.value = a.dn;
      toInput.value = b.dn;
    }

    function findLine(text) {
      var digits = String(text).replace(/\D/g, '');
      var station = +digits.slice(-4);
      for (var i = 0; i < office.lines.length; i++) {
        if (office.lines[i].station === station) return office.lines[i];
      }
      return null;
    }

    function place() {
      // A fresh office each time, so one demonstration cannot poison the next.
      office = XB.Office.create(cfg);
      logged = 0;
      lastHunt = null;
      d.clear(logMount);
      ladder.reset();

      var from = findLine(fromInput.value);
      var to = findLine(toInput.value);

      if (!from || !to || from.id === to.id) {
        appendLog({
          t: 0, tag: 'blocked',
          text: 'No such line in this office. Directory numbers run ' +
                office.lines[0].dn + ' to ' + office.lines[office.lines.length - 1].dn + '.'
        });
        return;
      }

      active = XB.Office.originate(office, from, to.station);
      ticker.start();
    }

    function appendLog(entry) {
      logMount.appendChild(el('div', { class: 'log__row', 'data-tag': entry.tag }, [
        el('span', { class: 'log__t', text: d.clock(entry.t) }),
        el('span', { class: 'log__text', text: entry.text })
      ]));
      logMount.scrollTop = logMount.scrollHeight;
    }

    function paintSteps(call) {
      stepNodes.forEach(function (node, i) {
        node.setAttribute('data-active',
          CALL_STEPS[i].match(call) ? 'true' : 'false');
      });
    }

    var ticker = d.ticker(mount, function (dt) {
      if (!active) { ticker.stop(); return; }
      XB.Office.step(office, Math.min(dt, 60));

      while (logged < active.log.length) appendLog(active.log[logged++]);
      paintSteps(active);

      if (active.lastHunt && active.lastHunt !== lastHunt) {
        lastHunt = active.lastHunt;
        ladder.show(lastHunt);
      }

      // Stop once the call is up (or has failed) rather than sitting through
      // the whole conversation.
      if (active.state === 'talking' || active.state === 'failed' || active.state === 'done') {
        paintSteps(active);
        ticker.stop();
        active = null;
      }
    });

    d.$('#call-place').addEventListener('click', place);
    d.$('#call-random').addEventListener('click', function () { pickPair(); place(); });
    [fromInput, toInput].forEach(function (input) {
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') place();
      });
    });

    pickPair();
    place();
  }

  /* ------------------------------------------------------------------ *
   * Sheet 6 — traffic
   * ------------------------------------------------------------------ */

  var FAILURE_LABELS = {
    'trunks-busy': 'All intraoffice trunks busy',
    'registers-busy': 'All originating registers busy',
    'no-path-register': 'No path to an idle register',
    'no-path-trunk': 'No path to an idle trunk',
    'no-path-called': 'No path to the called line',
    'called-busy': 'Called line busy',
    'vacant': 'Vacant number',
    'other': 'Other'
  };

  function initTraffic() {
    var mount = d.$('#traffic-boards');
    if (!mount) return;

    var office = XB.Office.create(XB.config);
    var boards = XB.ui.occupancyBoards(mount, office);
    var readout = d.$('#traffic-readout');
    var failures = d.$('#traffic-failures');
    var loadInput = d.$('#traffic-load');
    var loadValue = d.$('#traffic-load-value');
    var runButton = d.$('#traffic-run');

    var SPEED = 8;    // office seconds per wall-clock second
    var since = 0;

    function loadLabel(v) {
      if (v <= 1) return v + ' — quiet evening';
      if (v <= 3) return v + ' — busy hour';
      if (v <= 7) return v + ' — heavy';
      return v + ' — overload';
    }

    function syncLoad() { loadValue.textContent = loadLabel(+loadInput.value); }
    loadInput.addEventListener('input', syncLoad);
    syncLoad();

    function rows() {
      var c = XB.Fabric.census(office);
      var s = office.stats;
      var pct = s.attempts ? (100 * s.blocked / s.attempts) : 0;

      var items = [
        ['Office clock', Math.floor(office.clock / 1000) + ' s'],
        ['Call attempts', s.attempts.toLocaleString()],
        ['Completed', s.completed.toLocaleString()],
        ['Blocked', s.blocked.toLocaleString() + '  (' + pct.toFixed(1) + '%)'],
        ['Lines busy', c.linesBusy + ' / ' + c.linesTotal]
      ];

      var meters = [
        ['Junctors', c.junctorsBusy, c.junctorsTotal],
        ['Line links', c.lineLinksBusy, c.lineLinksTotal],
        ['Trunk links', c.trunkLinksBusy, c.trunkLinksTotal],
        ['Intraoffice trunks', c.intraofficeBusy, c.intraofficeTotal],
        ['Originating registers', c.registersBusy, c.registersTotal],
        ['Markers', c.markersBusy, c.markersTotal]
      ];

      var nodes = [];
      items.forEach(function (item) {
        nodes.push(el('dt', { text: item[0] }));
        nodes.push(el('dd', { text: item[1] }));
      });
      meters.forEach(function (m) {
        var ratio = m[2] ? m[1] / m[2] : 0;
        nodes.push(el('dt', { text: m[0] }));
        nodes.push(el('dd', { text: m[1] + ' / ' + m[2] }));
        nodes.push(el('span', { class: 'meter' }, [
          el('i', {
            style: 'width:' + (ratio * 100).toFixed(1) + '%',
            'data-hot': ratio > 0.85 ? 'true' : 'false'
          })
        ]));
      });
      d.mount(readout, nodes);

      var reasons = Object.keys(office.stats.reasons).sort(function (a, b) {
        return office.stats.reasons[b] - office.stats.reasons[a];
      });
      if (!reasons.length) {
        d.mount(failures, el('tr', null, [
          el('td', { colspan: 2, style: 'color:var(--ink-3)', text: 'No failures yet.' })
        ]));
      } else {
        d.mount(failures, reasons.map(function (key) {
          return el('tr', null, [
            el('td', { text: FAILURE_LABELS[key] || key }),
            el('td', { style: 'text-align:right', text: office.stats.reasons[key].toLocaleString() })
          ]);
        }));
      }
    }

    var ticker = d.ticker(mount, function (dt) {
      var officeMs = dt * SPEED;
      var slice = 100;
      for (var t = 0; t < officeMs; t += slice) {
        var step = Math.min(slice, officeMs - t);
        XB.Office.generateTraffic(office, step, +loadInput.value);
        XB.Office.step(office, step);
      }
      boards.draw();
      since += dt;
      if (since > 220) { since = 0; rows(); }
    });

    runButton.addEventListener('click', function () {
      if (ticker.running) { ticker.stop(); runButton.textContent = 'Run'; }
      else { ticker.start(); runButton.textContent = 'Pause'; }
    });

    d.$('#traffic-reset').addEventListener('click', function () {
      // Refill the existing office object rather than making a new one: the
      // occupancy boards hold a reference to it, and rebuilding the canvas
      // would leave the old one observing resizes forever.
      var fresh = XB.Office.create(XB.config);
      Object.keys(fresh).forEach(function (key) { office[key] = fresh[key]; });
      boards.draw();
      rows();
    });

    rows();
  }

  /* ------------------------------------------------------------------ */

  ready(function () {
    initStats();
    initCrosspoint();
    initSwitch();
    initSchematic();
    initHunt();
    initCall();
    initTraffic();
  });
})(window.XB = window.XB || {});
