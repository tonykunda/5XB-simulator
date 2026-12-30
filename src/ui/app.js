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
   * Hero — the mechanism, cycling
   * ------------------------------------------------------------------ */

  function initHero() {
    var stage = d.$('#hero-xpt');
    var bar = d.$('#hero-xpt-bar');
    var caption = d.$('#hero-xpt-caption');
    if (!stage) return;

    var view = XB.ui.mechanism(stage, { compact: true });
    var playing = true, dwell = 0;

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
        show(view.index + 1);
      }
    });
    d.mount(bar, [playButton, stepButton, phaseLabel]);

    function show(next) {
      view.goTo(next);
      dwell = 0;
      var info = view.phases[view.index];
      phaseLabel.textContent = view.index + ' / ' + (view.phases.length - 1) + ' · ' + info.name;
      caption.innerHTML = '<b>' + info.name + '.</b> ' + info.text;
    }
    show(0);

    var ticker = d.ticker(stage, function (dt) {
      if (view.advance(dt)) return;
      if (!playing) return;
      dwell += dt;
      // Linger on the phase where the bar goes home and the finger does not.
      if (dwell >= (view.index === 3 ? 3600 : 2000)) show(view.index + 1);
    });
    ticker.start();
  }

  /* ------------------------------------------------------------------ *
   * Sheet 1 — the switch, with a parts list
   * ------------------------------------------------------------------ */

  function initSwitchView() {
    var mount = d.$('#switch-view');
    if (!mount) return;
    var barEl = d.$('#switch-parts');
    var caption = d.$('#switch-caption');

    var view = XB.ui.switchView(mount);
    var keys = Object.keys(view.parts);
    var current = null;

    var DEFAULT = 'Drawn after the practice\u2019s own Fig. 1. Pick a part and every one ' +
      'of them lights up, which is the quickest way to see how little of a crossbar ' +
      'switch is unique and how much of it is the same thing over and over.';

    function render() {
      if (!current) {
        caption.innerHTML = DEFAULT;
      } else {
        var part = view.parts[current];
        caption.innerHTML = '<b>' + part.name + '.</b> ' + part.text +
          ' <span class="mono" style="color:var(--ink-3)">' + part.ref + '</span>';
      }
      buttons.forEach(function (b, i) {
        b.setAttribute('aria-pressed', keys[i] === current ? 'true' : 'false');
      });
      view.highlight(current);
    }

    var buttons = keys.map(function (key) {
      return el('button', {
        type: 'button', text: view.parts[key].name, 'aria-pressed': 'false',
        onclick: function () { current = (current === key) ? null : key; render(); }
      });
    });
    d.mount(barEl, buttons);
    render();
  }

  /* ------------------------------------------------------------------ *
   * Sheet 2 — the selection elements, stepped
   * ------------------------------------------------------------------ */

  function initMechanism() {
    var stage = d.$('#mech-stage');
    if (!stage) return;
    var bar = d.$('#mech-bar');
    var caption = d.$('#mech-caption');
    var stepsMount = d.$('#mech-steps');

    var view = XB.ui.mechanism(stage);
    var playing = false, dwell = 0;

    var stepNodes = view.phases.map(function (phase, i) {
      var node = el('div', {
        class: 'step', 'data-active': 'false', role: 'button', tabindex: 0,
        style: 'cursor:pointer'
      }, [
        el('div', { class: 'step__no', text: String(i) }),
        el('div', { class: 'step__body' }, [
          el('div', { class: 'step__title', text: phase.name }),
          el('div', { class: 'step__text', text: phase.text })
        ])
      ]);
      function pick() { playing = false; playButton.textContent = 'Play'; show(i); }
      node.addEventListener('click', pick);
      node.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); }
      });
      return node;
    });
    d.mount(stepsMount, stepNodes);

    var playButton = el('button', {
      type: 'button', class: 'primary', text: 'Play',
      onclick: function () {
        playing = !playing;
        playButton.textContent = playing ? 'Pause' : 'Play';
        dwell = 0;
      }
    });
    var phaseLabel = el('span', { class: 'note mono' });
    d.mount(bar, [
      playButton,
      el('button', { type: 'button', text: 'Back',
        onclick: function () { playing = false; playButton.textContent = 'Play'; show(view.index - 1); } }),
      el('button', { type: 'button', text: 'Next',
        onclick: function () { playing = false; playButton.textContent = 'Play'; show(view.index + 1); } }),
      phaseLabel
    ]);

    function show(next) {
      view.goTo(next);
      dwell = 0;
      var phase = view.phases[view.index];
      phaseLabel.textContent = 'Phase ' + view.index + ' · ' + phase.name;
      caption.innerHTML = '<b>' + phase.name + '.</b> ' + phase.text;
      stepNodes.forEach(function (node, i) {
        node.setAttribute('data-active', i === view.index ? 'true' : 'false');
      });
    }
    show(0);

    var ticker = d.ticker(stage, function (dt) {
      if (view.advance(dt)) return;
      if (!playing) return;
      dwell += dt;
      if (dwell >= (view.index === 3 ? 3800 : 2200)) show(view.index + 1);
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
      [String(dv.channelsPerConnection), 'Channels per connection'],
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

  /* ------------------------------------------------------------------ *
   * Sheet 5 — the marker and its connectors
   * ------------------------------------------------------------------ */

  function initMarkerBoard() {
    var mount = d.$('#marker-board');
    if (!mount) return;
    var caption = d.$('#marker-caption');
    var barEl = d.$('#marker-bar');

    var board = XB.ui.markerBoard(mount, {
      onPick: function (spec) {
        stop();
        step = -1;
        paintSteps();
        caption.innerHTML = '<b>' + spec.unit.join(' ').toLowerCase()
          .replace(/^./, function (c) { return c.toUpperCase(); }) + '.</b> ' +
          spec.text + ' <span class="note mono">' + spec.ref + '</span>';
      }
    });

    var seq = board.sequence;
    var step = 0, timer = null;

    function render() {
      var s2 = seq[step];
      board.show(s2.cols, s2.cols.length > 0);
      caption.innerHTML = '<b>' + s2.label + '.</b> ' + s2.text;
      paintSteps();
    }

    function paintSteps() {
      stepButtons.forEach(function (b, i) {
        b.setAttribute('aria-pressed', i === step ? 'true' : 'false');
      });
      counter.textContent = step < 0
        ? 'CONNECTOR DETAIL'
        : (step + ' / ' + (seq.length - 1) + ' \u00B7 ' + seq[step].label);
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      playBtn.textContent = 'PLAY';
    }

    function play() {
      if (timer) { stop(); return; }
      if (step < 0 || step >= seq.length - 1) step = 0;
      render();
      playBtn.textContent = 'PAUSE';
      timer = setInterval(function () {
        if (step >= seq.length - 1) { stop(); return; }
        step += 1; render();
      }, 1700);
    }

    var playBtn = el('button', { type: 'button', class: 'step', text: 'PLAY',
      onclick: play });
    var nextBtn = el('button', { type: 'button', class: 'step', text: 'STEP',
      onclick: function () {
        stop();
        step = (step < 0 || step >= seq.length - 1) ? 0 : step + 1;
        render();
      } });
    var counter = el('span', { class: 'note mono', text: '' });

    var stepButtons = seq.map(function (s2, i) {
      return el('button', {
        type: 'button', class: 'pip', text: String(i), 'aria-label': s2.label,
        onclick: function () { stop(); step = i; render(); }
      });
    });

    d.mount(barEl, [
      el('div', { class: 'pips', style: 'align-items:center' },
        [playBtn, nextBtn, counter]),
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'ONE INTRAOFFICE CALL' })]
          .concat(stepButtons))
    ]);
    render();
  }

  function initMarkerRecycle() {
    var mount = d.$('#marker-recycle');
    if (!mount) return;
    var caption = d.$('#recycle-caption');
    var view = XB.ui.markerRecycle(mount);
    var buttons = [];

    function pick(key) {
      view.show(key);
      caption.innerHTML = '<b>' + view.routes[key].label + '.</b> ' + view.routes[key].text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.route === key ? 'true' : 'false');
      });
    }

    ['first', 'recycle', 'fail'].forEach(function (key) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.routes[key].btn,
        onclick: function () { pick(key); }
      });
      b.dataset.route = key;
      buttons.push(b);
    });
    d.mount(d.$('#recycle-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    pick('first');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 7 — registers and senders
   * ------------------------------------------------------------------ */

  function initPulsing() {
    var mount = d.$('#pulsing-view');
    if (!mount) return;
    var caption = d.$('#pulsing-caption');
    var view = XB.ui.pulsingView(mount);
    var buttons = [];

    function pick(key) {
      var t = view.select(key);
      var html = '<b>' + t.name + ' (' + t.abbr + ').</b> ' + t.text;
      if (t.quote) {
        html += '<span class="note" style="display:block;margin-top:.6rem;' +
                'border-left:2px solid var(--rule);padding-left:.8rem">' +
                'The practice\u2019s own definition: \u201C' + t.quote + '\u201D</span>';
      }
      caption.innerHTML = html;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
      });
    }

    view.types.forEach(function (t) {
      var b = el('button', {
        type: 'button', class: 'step', text: t.abbr,
        'aria-label': t.name,
        onclick: function () { pick(t.key); }
      });
      b.dataset.key = t.key;
      buttons.push(b);
    });

    d.mount(d.$('#pulsing-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'OUTGOING SENDER TYPE' })].concat(buttons))
    ]);
    pick('mf');
  }

  function initRegisterPaths() {
    var mount = d.$('#register-paths');
    if (!mount) return;
    var caption = d.$('#paths-caption');
    var buttons = [];

    var view = XB.ui.registerPaths(mount, {
      onPick: function (spec) { say(spec); }
    });

    function say(spec) {
      caption.innerHTML = '<b>' + spec.to[0].toLowerCase()
        .replace(/^./, function (c) { return c.toUpperCase(); }) + '.</b> ' + spec.text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === spec.key ? 'true' : 'false');
      });
    }

    view.rows.forEach(function (r) {
      var b = el('button', {
        type: 'button', class: 'step', text: r.btn,
        onclick: function () { say(view.select(r.key)); }
      });
      b.dataset.key = r.key;
      buttons.push(b);
    });

    d.mount(d.$('#paths-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    say(view.select('out'));
  }

  /* ------------------------------------------------------------------ *
   * Sheet 8 — the number group
   * ------------------------------------------------------------------ */

  function initNumberGroup() {
    var mount = d.$('#ng-view');
    if (!mount) return;
    var caption = d.$('#ng-caption');
    var office = XB.Office.create(demoConfig());
    // Stations are not numbered from zero, so take the real span from the office
    // rather than assuming one.
    var stations = office.lines.map(function (l) { return l.station; });
    var lowSt = Math.min.apply(null, stations), highSt = Math.max.apply(null, stations);
    function pad4(n) { return String(n).padStart(4, '0'); }
    var rangeHint = pad4(lowSt) + ' to ' + pad4(highSt);

    var view = XB.ui.numberGroupView(mount, office, {
      onState: function (st) {
        if (st.stage === 'dialling') {
          caption.innerHTML = st.digits.length
            ? '<b>Dialling.</b> ' + st.digits.join('') + '\u2026 the frame does nothing ' +
              'until all four digits are in.'
            : '<b>Dial a number.</b> Four digits on the keypad. ' + rangeHint +
              ' is a real line in the simulated office; anything else has no ' +
              'cross-connection on the frame.';
          return;
        }
        if (!st.ok) {
          caption.innerHTML = '<b>' + st.dn + ' is not assigned.</b> There is no ' +
            'cross-connection on the frame for this number, so the frame reports it ' +
            'blank, and the marker routes the call to an intercept trunk \u2014 which ' +
            'it reaches exactly as it would reach any other line.';
          return;
        }
        caption.innerHTML = '<b>' + st.dn + '</b> is on line link frame ' + st.line.llf +
          ', vertical group ' + String(st.line.verticalGroup).padStart(2, '0') +
          ', vertical file ' + st.line.verticalFile + ', horizontal group ' +
          st.line.lineSwitch + '. Class of service: ' + st.cos + '. ' +
          'That location is a fact about where the wire physically runs, and nothing ' +
          'in the dialled number hints at it.';
      }
    });

    var keys = [];
    for (var n = 0; n < 10; n++) {
      (function (digit) {
        keys.push(el('button', {
          type: 'button', class: 'pip', text: String(digit),
          onclick: function () { view.press(digit); }
        }));
      })(n);
    }

    d.mount(d.$('#ng-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'DIAL' })].concat(keys)),
      el('div', { class: 'pips', style: 'align-items:center' }, [
        el('button', { type: 'button', class: 'step', text: 'CLEAR',
          onclick: function () { view.clear(); } }),
        el('button', { type: 'button', class: 'step', text: 'REAL LINE',
          onclick: function () {
            var l = office.lines[Math.floor(Math.random() * office.lines.length)];
            view.dial(l.station);
          } }),
        el('button', { type: 'button', class: 'step', text: 'UNASSIGNED',
          onclick: function () {
            var n, guard = 0;
            do { n = Math.floor(Math.random() * 10000); guard += 1; }
            while (XB.Marker.translate(office, n).ok && guard < 200);
            view.dial(n);
          } })
      ])
    ]);
    view.dial(office.lines[517] ? office.lines[517].station : lowSt);
  }

  function initHuntingGroup() {
    var mount = d.$('#hunt-group');
    if (!mount) return;
    var caption = d.$('#hunt-group-caption');
    var view = XB.ui.huntingGroupView(mount);
    var buttons = [];

    function pick(key) {
      var c = view.show(key);
      caption.innerHTML = '<b>' + c.label + '.</b> ' + c.text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
      });
    }

    Object.keys(view.cases).forEach(function (key) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.cases[key].btn,
        onclick: function () { pick(key); }
      });
      b.dataset.key = key;
      buttons.push(b);
    });
    d.mount(d.$('#hunt-group-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    pick('some');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 9 — trunks
   * ------------------------------------------------------------------ */

  function initTrunks() {
    var mount = d.$('#trunk-appear');
    if (!mount) return;
    var caption = d.$('#trunk-caption');
    var view = XB.ui.trunkAppearances(mount);
    var buttons = [];

    function pick(key) {
      var kind = view.show(key);
      caption.innerHTML = '<b>' + kind.name + '.</b> ' + kind.text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
      });
    }

    view.kinds.forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: k.btn,
        'aria-label': k.name,
        onclick: function () { pick(k.key); }
      });
      b.dataset.key = k.key;
      buttons.push(b);
    });
    d.mount(d.$('#trunk-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    pick('intra');
  }

  function initReverting() {
    var mount = d.$('#revert-view');
    if (!mount) return;
    var caption = d.$('#revert-caption');
    var view = XB.ui.revertingView(mount);
    var step = 0, timer = null;

    function render() {
      var s = view.go(step);
      caption.innerHTML = '<b>' + s.label + '.</b> ' + s.text;
      pips.forEach(function (b, i) {
        b.setAttribute('aria-pressed', i === step ? 'true' : 'false');
      });
      counter.textContent = step + ' / ' + (view.steps.length - 1) + ' \u00B7 ' + s.label;
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      playBtn.textContent = 'PLAY';
    }

    function play() {
      if (timer) { stop(); return; }
      if (step >= view.steps.length - 1) step = 0;
      render();
      playBtn.textContent = 'PAUSE';
      timer = setInterval(function () {
        if (step >= view.steps.length - 1) { stop(); return; }
        step += 1; render();
      }, 2600);
    }

    var playBtn = el('button', { type: 'button', class: 'step', text: 'PLAY',
      onclick: play });
    var nextBtn = el('button', { type: 'button', class: 'step', text: 'STEP',
      onclick: function () {
        stop();
        step = (step >= view.steps.length - 1) ? 0 : step + 1;
        render();
      } });
    var counter = el('span', { class: 'note mono', text: '' });
    var pips = view.steps.map(function (s, i) {
      return el('button', {
        type: 'button', class: 'pip', text: String(i), 'aria-label': s.label,
        onclick: function () { stop(); step = i; render(); }
      });
    });

    d.mount(d.$('#revert-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, [playBtn, nextBtn, counter]),
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'A REVERTING CALL' })].concat(pips))
    ]);
    render();
  }

  /* ------------------------------------------------------------------ *
   * Sheet 10 — billing
   * ------------------------------------------------------------------ */

  function initAmaTape() {
    var mount = d.$('#ama-tape');
    if (!mount) return;
    var caption = d.$('#ama-caption');
    var callButtons = [], modeButtons = [];

    var view = XB.ui.amaTape(mount, {
      onPick: function (c, key, mode) {
        caption.innerHTML = '<b>' + c.label + ', on circuit ' + c.id + '.</b> ' +
          (mode === 'punched'
            ? 'Its three entries are scattered down the tape, with other calls\u2019 ' +
              'entries in between, because all four calls were happening at once. The ' +
              'only thing tying them together is ' + c.id + ', punched into every one ' +
              'of them. ' + c.note.charAt(0).toUpperCase() + c.note.slice(1) + '.'
            : 'Sorted by circuit identity, the call reads as a call: initial, answer, ' +
              'disconnect. This is the accounting centre\u2019s view, reconstructed ' +
              'after the fact from a tape that never stored it this way.');
        callButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
        });
        modeButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false');
        });
      }
    });

    Object.keys(view.calls).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.calls[k].id,
        'aria-label': view.calls[k].label,
        onclick: function () { view.select(k); }
      });
      b.dataset.key = k;
      callButtons.push(b);
    });
    [['punched', 'PUNCHED'], ['sorted', 'SORTED']].forEach(function (pair) {
      var b = el('button', {
        type: 'button', class: 'step', text: pair[1],
        onclick: function () { view.setMode(pair[0]); }
      });
      b.dataset.mode = pair[0];
      modeButtons.push(b);
    });

    d.mount(d.$('#ama-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'FOLLOW' })].concat(callButtons)),
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'TAPE' })].concat(modeButtons))
    ]);
    view.select('A');
  }

  function initTranslation() {
    var mount = d.$('#translate-view');
    if (!mount) return;
    var caption = d.$('#translate-caption');
    var view = XB.ui.translationView(mount);
    var buttons = [];

    function pick(key) {
      var dir = view.show(key);
      caption.innerHTML = '<b>' + dir.title + '.</b> ' + dir.text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
      });
    }

    Object.keys(view.directions).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.directions[k].btn,
        onclick: function () { pick(k); }
      });
      b.dataset.key = k;
      buttons.push(b);
    });
    d.mount(d.$('#translate-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    pick('bill');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 11 — coin
   * ------------------------------------------------------------------ */

  function initCoin() {
    var mount = d.$('#coin-view');
    if (!mount) return;
    var caption = d.$('#coin-caption');
    var outButtons = [], pips = [];

    // These views render once on creation, and that first render calls back.
    // Anything the callback touches has to exist before the view is made.
    var pipWrap = el('div', { class: 'pips' });
    var readout = el('span', { class: 'note mono', text: '' });

    function rebuildPips(n, active) {
      d.clear(pipWrap);
      pips = [];
      for (var i = 0; i < n; i++) {
        (function (j) {
          var b = el('button', {
            type: 'button', class: 'pip', text: String(j + 1),
            'aria-label': 'Step ' + (j + 1),
            'aria-pressed': j === active ? 'true' : 'false',
            onclick: function () { view.go(j); }
          });
          pips.push(b);
          pipWrap.appendChild(b);
        })(i);
      }
    }

    var view = XB.ui.coinView(mount, {
      onStep: function (step, i, outcome, key) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        outButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
        });
        if (readout) {
          readout.textContent = (i + 1) + ' / ' + outcome.steps.length +
            ' \u00B7 COIN ' + outcome.fate;
        }
        rebuildPips(outcome.steps.length, i);
      }
    });

    Object.keys(view.outcomes).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.outcomes[k].btn,
        onclick: function () { view.setOutcome(k); }
      });
      b.dataset.key = k;
      outButtons.push(b);
    });

    d.mount(d.$('#coin-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % view.count); }
        })].concat(outButtons).concat([readout])),
      pipWrap
    ]);
    view.setOutcome('collect');
  }

  function initJunctor() {
    var mount = d.$('#junctor-view');
    if (!mount) return;
    var caption = d.$('#junctor-caption');
    var pips = [];  // declared before the view, which renders on creation

    var view = XB.ui.junctorView(mount, {
      onStep: function (step, i) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        pips.forEach(function (b, j) {
          b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
      }
    });

    view.steps.forEach(function (s, i) {
      pips.push(el('button', {
        type: 'button', class: 'pip', text: String(i + 1),
        'aria-label': s.name,
        onclick: function () { view.go(i); }
      }));
    });
    d.mount(d.$('#junctor-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % view.steps.length); }
        })].concat(pips))
    ]);
    view.go(0);
  }

  /* ------------------------------------------------------------------ *
   * Sheet 12 — trouble
   * ------------------------------------------------------------------ */

  // Both of these views render once on creation and that render calls back,
  // so the pip array has to exist before the view is made.
  function stepper(mountId, barId, captionId, make) {
    var mount = d.$(mountId);
    if (!mount) return;
    var caption = d.$(captionId);
    var pips = [];

    var view = make(mount, {
      onStep: function (step, i) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        pips.forEach(function (b, j) {
          b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
      }
    });

    var items = view.steps || view.tiers;
    items.forEach(function (s, i) {
      pips.push(el('button', {
        type: 'button', class: 'pip', text: String(i + 1),
        'aria-label': s.name || s.lamp,
        onclick: function () { view.go(i); }
      }));
    });
    d.mount(d.$(barId), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % items.length); }
        })].concat(pips))
    ]);
    view.go(0);
  }

  function initTroubleChain() {
    stepper('#trouble-chain', '#trouble-bar', '#trouble-caption', XB.ui.troubleChain);
  }

  function initAlarmPlan() {
    stepper('#alarm-plan', '#alarm-bar', '#alarm-caption', function (m, o) {
      var v = XB.ui.alarmPlan(m, {
        onStep: function (t, i, n) { o.onStep({ name: t.lamp, text: t.text }, i, n); }
      });
      return v;
    });
  }

  /* ------------------------------------------------------------------ *
   * Sheet 13 — the master test frame
   * ------------------------------------------------------------------ */

  function initPulseGen() {
    var mount = d.$('#pulse-gen');
    if (!mount) return;
    var caption = d.$('#pulse-caption');
    // built before the view, which renders (and calls back) on creation
    var speedBtns = [], ratioBtns = [];

    var view = XB.ui.pulseGenerator(mount, {
      onChange: function (sp, ra, st) {
        var art = 'aeiou'.indexOf(ra.btn.charAt(0).toLowerCase()) >= 0 ? 'an' : 'a';
        caption.innerHTML = '<b>' + sp.btn + ' at ' + art + ' ' +
          ra.btn.toLowerCase() + ' ratio.</b> ' + sp.note.charAt(0).toUpperCase() + sp.note.slice(1) +
          ', and ' + ra.note + '. A dial gives you one point on this chart and no ' +
          'choice about it; the generator gives you the whole range, which is what ' +
          'makes finding the edge possible at all.';
        speedBtns.forEach(function (b, i) {
          b.setAttribute('aria-pressed', i === st.speed ? 'true' : 'false');
        });
        ratioBtns.forEach(function (b, i) {
          b.setAttribute('aria-pressed', i === st.ratio ? 'true' : 'false');
        });
      }
    });

    view.speeds.forEach(function (s, i) {
      speedBtns.push(el('button', {
        type: 'button', class: 'step', text: s.btn,
        onclick: function () { view.setSpeed(i); }
      }));
    });
    view.ratios.forEach(function (r, i) {
      ratioBtns.push(el('button', {
        type: 'button', class: 'step', text: r.btn,
        onclick: function () { view.setRatio(i); }
      }));
    });

    d.mount(d.$('#pulse-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'SPEED' })].concat(speedBtns)),
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'RATIO' })].concat(ratioBtns))
    ]);
    view.setSpeed(1);
  }

  function initVerify() {
    var mount = d.$('#verify-view');
    if (!mount) return;
    var caption = d.$('#verify-caption');
    var buttons = [];

    var view = XB.ui.verifyView(mount, {
      onCase: function (c, key) {
        caption.innerHTML = '<b>' + (c.bad ? 'Mismatch' : 'Verified') + '.</b> ' + c.text;
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
        });
      }
    });

    Object.keys(view.cases).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.cases[k].btn,
        onclick: function () { view.show(k); }
      });
      b.dataset.key = k;
      buttons.push(b);
    });
    d.mount(d.$('#verify-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'MIS-STRAP' })].concat(buttons))
    ]);
    view.show('ok');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 14 — the line link frame
   * ------------------------------------------------------------------ */

  // Shared by both figures here: a row of buttons choosing one of a set of
  // named cases. The buttons are built before the view, which renders (and
  // calls back) as soon as it is made.
  function caseBar(mountId, barId, captionId, make, label, titleOf, first) {
    var mount = d.$(mountId);
    if (!mount) return;
    var caption = d.$(captionId);
    var buttons = [];

    var view = make(mount, {
      onPick: function (c, key) {
        caption.innerHTML = '<b>' + titleOf(c) + '</b> ' + c.text;
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
        });
      }
    });

    var set = view.callers || view.views;
    Object.keys(set).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: set[k].btn,
        onclick: function () { view.show(k); }
      });
      b.dataset.key = k;
      buttons.push(b);
    });
    d.mount(d.$(barId), [
      el('div', { class: 'pips', style: 'align-items:center' },
        (label ? [el('span', { class: 'note mono', text: label })] : []).concat(buttons))
    ]);
    view.show(first);
  }

  function initFrameAnatomy() {
    caseBar('#llf-anatomy', '#llf-bar', '#llf-caption',
      function (m, o) {
        return XB.ui.frameAnatomy(m, { onView: o.onPick });
      },
      '', function (c) { return c.sum + '.'; }, 'capacity');
  }

  function initNoTest() {
    caseBar('#notest-view', '#notest-bar', '#notest-caption',
      XB.ui.noTestView, '',
      function (c) { return c.who.charAt(0) + c.who.slice(1).toLowerCase() + ', ' +
        c.result.toLowerCase() + '.'; }, 'ordinary');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 15 — the trunk link frame
   * ------------------------------------------------------------------ */

  function initMirror() {
    caseBar('#mirror-view', '#mirror-bar', '#mirror-caption',
      XB.ui.mirrorView, '',
      function (m) { return 'Line link frame: ' + m.llf.toLowerCase() +
        '. Trunk link frame: ' + m.tlf.toLowerCase() + '.'; }, 'verticals');
  }

  function initTrunkSwitch() {
    var mount = d.$('#tswitch-view');
    if (!mount) return;
    var caption = d.$('#tswitch-caption');
    // built ahead of the view, which renders and calls back on creation
    var pips = [], sideBtns = [];

    var view = XB.ui.trunkSwitchView(mount, {
      onStep: function (step, i, n, side) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        pips.forEach(function (b, j) {
          b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
        sideBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.side === side ? 'true' : 'false');
        });
      }
    });

    view.steps.forEach(function (s, i) {
      pips.push(el('button', {
        type: 'button', class: 'pip', text: String(i + 1), 'aria-label': s.name,
        onclick: function () { view.go(i); }
      }));
    });
    ['A', 'B'].forEach(function (v) {
      var b = el('button', {
        type: 'button', class: 'step', text: v,
        'aria-label': v + ' appearance',
        onclick: function () { view.setSide(v); }
      });
      b.dataset.side = v;
      sideBtns.push(b);
    });

    d.mount(d.$('#tswitch-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % view.steps.length); }
        })].concat(pips).concat(
          [el('span', { class: 'note mono', text: 'REACH' })]).concat(sideBtns))
    ]);
    view.go(0);
  }

  /* ------------------------------------------------------------------ *
   * Sheet 16 — toll and DSA
   * ------------------------------------------------------------------ */

  function initSwitchboard() {
    stepper('#board-view', '#board-bar', '#board-caption', function (m, o) {
      var v = XB.ui.switchboardView(m, {
        onPick: function (L, i, n) {
          o.onStep({ name: L.label, text: L.text }, i, n);
        }
      });
      v.steps = v.lamps.map(function (L) { return { name: L.label }; });
      return v;
    });
  }

  function initPulseConv() {
    var mount = d.$('#conv-view');
    if (!mount) return;
    var caption = d.$('#conv-caption');
    // built before the view, which renders and calls back on creation
    var pips = [], farBtns = [];

    var view = XB.ui.pulseConvView(mount, {
      onStep: function (step, i, n, far) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        pips.forEach(function (b, j) {
          b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
        farBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.far === far ? 'true' : 'false');
        });
      }
    });

    view.steps.forEach(function (s, i) {
      pips.push(el('button', {
        type: 'button', class: 'pip', text: String(i + 1), 'aria-label': s.name,
        onclick: function () { view.go(i); }
      }));
    });
    ['dp', 'rp'].forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: k === 'dp' ? 'DIAL' : 'REVERTIVE',
        'aria-label': k === 'dp' ? 'Dial pulse' : 'Revertive pulse',
        onclick: function () { view.setFar(k); }
      });
      b.dataset.far = k;
      farBtns.push(b);
    });

    d.mount(d.$('#conv-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % view.steps.length); }
        })].concat(pips).concat(
          [el('span', { class: 'note mono', text: 'FAR OFFICE' })]).concat(farBtns))
    ]);
    view.go(0);
  }

  /* ------------------------------------------------------------------ *
   * Sheet 17 — special features
   * ------------------------------------------------------------------ */

  function initFeatures() {
    caseBar('#feat-view', '#feat-bar', '#feat-caption',
      function (m, o) {
        return XB.ui.attachView(m, { onPick: o.onPick });
      },
      '', function (f) { return f.name + '.'; }, 'centrex');
  }

  function initImpostor() {
    var mount = d.$('#imp-view');
    if (!mount) return;
    var caption = d.$('#imp-caption');
    // created before the view, which renders and calls back on construction
    var btns = [];

    var view = XB.ui.impostorView(mount, {
      onPick: function (a, who) {
        caption.innerHTML = '<b>' + a.title + '.</b> ' + a.how;
        btns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.who === who ? 'true' : 'false');
        });
      }
    });

    ['ng', 'ess'].forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step',
        text: k === 'ng' ? 'NUMBER GROUP' : 'No. 101 ESS',
        onclick: function () { view.set(k); }
      });
      b.dataset.who = k;
      btns.push(b);
    });

    d.mount(d.$('#imp-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'ANSWERED BY' })].concat(btns))
    ]);
    view.set('ng');
  }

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
   * Sheet 4 — link distribution, line side and trunk side
   * ------------------------------------------------------------------ */

  function wireLinkView(spec) {
    var mount = d.$(spec.stage);
    if (!mount) return;
    var caption = d.$(spec.caption);
    var barEl = d.$(spec.bar);
    // Declared before the view, because linkView renders once on creation and
    // that first render calls straight back into onSelect.
    var buttons = [];
    var halfButtons = [];

    var view = XB.ui.linkView(mount, Object.assign({}, spec.view, {
      onSelect: function (side, index, half) {
        caption.innerHTML = spec.describe(side, index, half);
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed',
            (b.dataset.side === side && +b.dataset.index === index) ? 'true' : 'false');
        });
        halfButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', +b.dataset.half === half ? 'true' : 'false');
        });
      }
    }));

    function row(side, label) {
      var wrap = el('span', { class: 'legend__item', style: 'gap:.3rem' },
        [el('span', { class: 'note mono', text: label })]);
      for (var i = 0; i < 10; i++) {
        (function (idx) {
          var b = el('button', {
            type: 'button', class: 'pip', text: String(idx),
            'aria-label': label + ' ' + idx,
            onclick: function () { view.select(side, idx); }
          });
          b.dataset.side = side; b.dataset.index = String(idx);
          buttons.push(b); wrap.appendChild(b);
        })(i);
      }
      return wrap;
    }

    var rows = [
      el('div', { class: 'pips', style: 'align-items:center' }, [row('top', spec.topLabel)]),
      el('div', { class: 'pips', style: 'align-items:center' }, [row('bot', spec.botLabel)])
    ];

    if (spec.view.halves === 2) {
      var hw = el('span', { class: 'legend__item', style: 'gap:.3rem' },
        [el('span', { class: 'note mono', text: 'SHOW' })]);
      [['BOTH', -1], ['LEFT', 0], ['RIGHT', 1]].forEach(function (pair) {
        var b = el('button', {
          type: 'button', class: 'step', text: pair[0],
          onclick: function () { view.setHalf(pair[1]); }
        });
        b.dataset.half = String(pair[1]);
        halfButtons.push(b); hw.appendChild(b);
      });
      rows.push(el('div', { class: 'pips', style: 'align-items:center' }, [hw]));
    }

    d.mount(barEl, rows);
    view.select(spec.initial || 'top', spec.initialIndex === undefined ? 3 : spec.initialIndex);
  }

  function initLinkView() {
    wireLinkView({
      stage: '#link-view', caption: '#link-caption', bar: '#link-bar',
      topLabel: 'LINE SWITCH', botLabel: 'JUNCTOR SWITCH',
      view: {},
      describe: function (side, i) {
        if (side === 'top') {
          return '<b>Line switch ' + i + '.</b> Its ten line links go to ten different ' +
            'junctor switches, and every one of them arrives at the same port: horizontal ' +
            i + '. The link to junctor switch 7, for instance, leaves line switch ' + i +
            ' on horizontal 7 and lands on junctor switch 7 at horizontal ' + i + '.';
        }
        return '<b>Junctor switch ' + i + '.</b> Ten line links arrive here, one from each ' +
          'line switch, and every one of them left its line switch on the same horizontal: ' +
          'number ' + i + '. Which is the same rule read backwards.';
      }
    });
  }

  function initTrunkLinkView() {
    wireLinkView({
      stage: '#trunk-link-view', caption: '#trunk-link-caption', bar: '#trunk-link-bar',
      topLabel: 'JUNCTOR SWITCH', botLabel: 'TRUNK SWITCH',
      view: {
        halves: 2,
        topName: 'JUNCTOR SWITCH', botName: 'TRUNK SWITCH', linkName: 'TRUNK LINK',
        inLabel: '200 JUNCTORS IN FROM THE JUNCTOR GROUPING FRAME, TWENTY TO A SWITCH',
        outLabel: '160 OUTLETS, SIXTEEN TO A SWITCH: TRUNKS, REGISTERS AND SENDERS'
      },
      describe: function (side, i, half) {
        var only = half < 0 ? '' :
          ' Showing the ' + (half === 0 ? 'left' : 'right') + ' half only.';
        if (side === 'top') {
          return '<b>Junctor switch ' + i + '.</b> Twenty trunk links leave it, ten from the ' +
            'left half and ten from the right, and every one arrives at vertical ' + i +
            ' of the trunk switch it reaches. The two fans never cross: a left-half vertical ' +
            'only ever wires to a left-half vertical.' + only;
        }
        return '<b>Trunk switch ' + i + '.</b> Twenty trunk links arrive, one from each ' +
          'junctor switch in each half, and every one of them left its junctor switch on ' +
          'vertical ' + i + '.' + only;
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * Sheet 5 — the marker and its connectors
   * ------------------------------------------------------------------ */

  function initMarkerBoard() {
    var mount = d.$('#marker-board');
    if (!mount) return;
    var caption = d.$('#marker-caption');
    var barEl = d.$('#marker-bar');

    var board = XB.ui.markerBoard(mount, {
      onPick: function (spec) {
        stop();
        step = -1;
        paintSteps();
        caption.innerHTML = '<b>' + spec.unit.join(' ').toLowerCase()
          .replace(/^./, function (c) { return c.toUpperCase(); }) + '.</b> ' +
          spec.text + ' <span class="note mono">' + spec.ref + '</span>';
      }
    });

    var seq = board.sequence;
    var step = 0, timer = null;

    function render() {
      var s2 = seq[step];
      board.show(s2.cols, s2.cols.length > 0);
      caption.innerHTML = '<b>' + s2.label + '.</b> ' + s2.text;
      paintSteps();
    }

    function paintSteps() {
      stepButtons.forEach(function (b, i) {
        b.setAttribute('aria-pressed', i === step ? 'true' : 'false');
      });
      counter.textContent = step < 0
        ? 'CONNECTOR DETAIL'
        : (step + ' / ' + (seq.length - 1) + ' \u00B7 ' + seq[step].label);
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      playBtn.textContent = 'PLAY';
    }

    function play() {
      if (timer) { stop(); return; }
      if (step < 0 || step >= seq.length - 1) step = 0;
      render();
      playBtn.textContent = 'PAUSE';
      timer = setInterval(function () {
        if (step >= seq.length - 1) { stop(); return; }
        step += 1; render();
      }, 1700);
    }

    var playBtn = el('button', { type: 'button', class: 'step', text: 'PLAY',
      onclick: play });
    var nextBtn = el('button', { type: 'button', class: 'step', text: 'STEP',
      onclick: function () {
        stop();
        step = (step < 0 || step >= seq.length - 1) ? 0 : step + 1;
        render();
      } });
    var counter = el('span', { class: 'note mono', text: '' });

    var stepButtons = seq.map(function (s2, i) {
      return el('button', {
        type: 'button', class: 'pip', text: String(i), 'aria-label': s2.label,
        onclick: function () { stop(); step = i; render(); }
      });
    });

    d.mount(barEl, [
      el('div', { class: 'pips', style: 'align-items:center' },
        [playBtn, nextBtn, counter]),
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'ONE INTRAOFFICE CALL' })]
          .concat(stepButtons))
    ]);
    render();
  }

  function initMarkerRecycle() {
    var mount = d.$('#marker-recycle');
    if (!mount) return;
    var caption = d.$('#recycle-caption');
    var view = XB.ui.markerRecycle(mount);
    var buttons = [];

    function pick(key) {
      view.show(key);
      caption.innerHTML = '<b>' + view.routes[key].label + '.</b> ' + view.routes[key].text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.route === key ? 'true' : 'false');
      });
    }

    ['first', 'recycle', 'fail'].forEach(function (key) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.routes[key].btn,
        onclick: function () { pick(key); }
      });
      b.dataset.route = key;
      buttons.push(b);
    });
    d.mount(d.$('#recycle-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    pick('first');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 7 — registers and senders
   * ------------------------------------------------------------------ */

  function initPulsing() {
    var mount = d.$('#pulsing-view');
    if (!mount) return;
    var caption = d.$('#pulsing-caption');
    var view = XB.ui.pulsingView(mount);
    var buttons = [];

    function pick(key) {
      var t = view.select(key);
      var html = '<b>' + t.name + ' (' + t.abbr + ').</b> ' + t.text;
      if (t.quote) {
        html += '<span class="note" style="display:block;margin-top:.6rem;' +
                'border-left:2px solid var(--rule);padding-left:.8rem">' +
                'The practice\u2019s own definition: \u201C' + t.quote + '\u201D</span>';
      }
      caption.innerHTML = html;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
      });
    }

    view.types.forEach(function (t) {
      var b = el('button', {
        type: 'button', class: 'step', text: t.abbr,
        'aria-label': t.name,
        onclick: function () { pick(t.key); }
      });
      b.dataset.key = t.key;
      buttons.push(b);
    });

    d.mount(d.$('#pulsing-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'OUTGOING SENDER TYPE' })].concat(buttons))
    ]);
    pick('mf');
  }

  function initRegisterPaths() {
    var mount = d.$('#register-paths');
    if (!mount) return;
    var caption = d.$('#paths-caption');
    var buttons = [];

    var view = XB.ui.registerPaths(mount, {
      onPick: function (spec) { say(spec); }
    });

    function say(spec) {
      caption.innerHTML = '<b>' + spec.to[0].toLowerCase()
        .replace(/^./, function (c) { return c.toUpperCase(); }) + '.</b> ' + spec.text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === spec.key ? 'true' : 'false');
      });
    }

    view.rows.forEach(function (r) {
      var b = el('button', {
        type: 'button', class: 'step', text: r.btn,
        onclick: function () { say(view.select(r.key)); }
      });
      b.dataset.key = r.key;
      buttons.push(b);
    });

    d.mount(d.$('#paths-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    say(view.select('out'));
  }

  /* ------------------------------------------------------------------ *
   * Sheet 8 — the number group
   * ------------------------------------------------------------------ */

  function initNumberGroup() {
    var mount = d.$('#ng-view');
    if (!mount) return;
    var caption = d.$('#ng-caption');
    var office = XB.Office.create(demoConfig());
    // Stations are not numbered from zero, so take the real span from the office
    // rather than assuming one.
    var stations = office.lines.map(function (l) { return l.station; });
    var lowSt = Math.min.apply(null, stations), highSt = Math.max.apply(null, stations);
    function pad4(n) { return String(n).padStart(4, '0'); }
    var rangeHint = pad4(lowSt) + ' to ' + pad4(highSt);

    var view = XB.ui.numberGroupView(mount, office, {
      onState: function (st) {
        if (st.stage === 'dialling') {
          caption.innerHTML = st.digits.length
            ? '<b>Dialling.</b> ' + st.digits.join('') + '\u2026 the frame does nothing ' +
              'until all four digits are in.'
            : '<b>Dial a number.</b> Four digits on the keypad. ' + rangeHint +
              ' is a real line in the simulated office; anything else has no ' +
              'cross-connection on the frame.';
          return;
        }
        if (!st.ok) {
          caption.innerHTML = '<b>' + st.dn + ' is not assigned.</b> There is no ' +
            'cross-connection on the frame for this number, so the frame reports it ' +
            'blank, and the marker routes the call to an intercept trunk \u2014 which ' +
            'it reaches exactly as it would reach any other line.';
          return;
        }
        caption.innerHTML = '<b>' + st.dn + '</b> is on line link frame ' + st.line.llf +
          ', vertical group ' + String(st.line.verticalGroup).padStart(2, '0') +
          ', vertical file ' + st.line.verticalFile + ', horizontal group ' +
          st.line.lineSwitch + '. Class of service: ' + st.cos + '. ' +
          'That location is a fact about where the wire physically runs, and nothing ' +
          'in the dialled number hints at it.';
      }
    });

    var keys = [];
    for (var n = 0; n < 10; n++) {
      (function (digit) {
        keys.push(el('button', {
          type: 'button', class: 'pip', text: String(digit),
          onclick: function () { view.press(digit); }
        }));
      })(n);
    }

    d.mount(d.$('#ng-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'DIAL' })].concat(keys)),
      el('div', { class: 'pips', style: 'align-items:center' }, [
        el('button', { type: 'button', class: 'step', text: 'CLEAR',
          onclick: function () { view.clear(); } }),
        el('button', { type: 'button', class: 'step', text: 'REAL LINE',
          onclick: function () {
            var l = office.lines[Math.floor(Math.random() * office.lines.length)];
            view.dial(l.station);
          } }),
        el('button', { type: 'button', class: 'step', text: 'UNASSIGNED',
          onclick: function () {
            var n, guard = 0;
            do { n = Math.floor(Math.random() * 10000); guard += 1; }
            while (XB.Marker.translate(office, n).ok && guard < 200);
            view.dial(n);
          } })
      ])
    ]);
    view.dial(office.lines[517] ? office.lines[517].station : lowSt);
  }

  function initHuntingGroup() {
    var mount = d.$('#hunt-group');
    if (!mount) return;
    var caption = d.$('#hunt-group-caption');
    var view = XB.ui.huntingGroupView(mount);
    var buttons = [];

    function pick(key) {
      var c = view.show(key);
      caption.innerHTML = '<b>' + c.label + '.</b> ' + c.text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
      });
    }

    Object.keys(view.cases).forEach(function (key) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.cases[key].btn,
        onclick: function () { pick(key); }
      });
      b.dataset.key = key;
      buttons.push(b);
    });
    d.mount(d.$('#hunt-group-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    pick('some');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 9 — trunks
   * ------------------------------------------------------------------ */

  function initTrunks() {
    var mount = d.$('#trunk-appear');
    if (!mount) return;
    var caption = d.$('#trunk-caption');
    var view = XB.ui.trunkAppearances(mount);
    var buttons = [];

    function pick(key) {
      var kind = view.show(key);
      caption.innerHTML = '<b>' + kind.name + '.</b> ' + kind.text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
      });
    }

    view.kinds.forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: k.btn,
        'aria-label': k.name,
        onclick: function () { pick(k.key); }
      });
      b.dataset.key = k.key;
      buttons.push(b);
    });
    d.mount(d.$('#trunk-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    pick('intra');
  }

  function initReverting() {
    var mount = d.$('#revert-view');
    if (!mount) return;
    var caption = d.$('#revert-caption');
    var view = XB.ui.revertingView(mount);
    var step = 0, timer = null;

    function render() {
      var s = view.go(step);
      caption.innerHTML = '<b>' + s.label + '.</b> ' + s.text;
      pips.forEach(function (b, i) {
        b.setAttribute('aria-pressed', i === step ? 'true' : 'false');
      });
      counter.textContent = step + ' / ' + (view.steps.length - 1) + ' \u00B7 ' + s.label;
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      playBtn.textContent = 'PLAY';
    }

    function play() {
      if (timer) { stop(); return; }
      if (step >= view.steps.length - 1) step = 0;
      render();
      playBtn.textContent = 'PAUSE';
      timer = setInterval(function () {
        if (step >= view.steps.length - 1) { stop(); return; }
        step += 1; render();
      }, 2600);
    }

    var playBtn = el('button', { type: 'button', class: 'step', text: 'PLAY',
      onclick: play });
    var nextBtn = el('button', { type: 'button', class: 'step', text: 'STEP',
      onclick: function () {
        stop();
        step = (step >= view.steps.length - 1) ? 0 : step + 1;
        render();
      } });
    var counter = el('span', { class: 'note mono', text: '' });
    var pips = view.steps.map(function (s, i) {
      return el('button', {
        type: 'button', class: 'pip', text: String(i), 'aria-label': s.label,
        onclick: function () { stop(); step = i; render(); }
      });
    });

    d.mount(d.$('#revert-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, [playBtn, nextBtn, counter]),
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'A REVERTING CALL' })].concat(pips))
    ]);
    render();
  }

  /* ------------------------------------------------------------------ *
   * Sheet 10 — billing
   * ------------------------------------------------------------------ */

  function initAmaTape() {
    var mount = d.$('#ama-tape');
    if (!mount) return;
    var caption = d.$('#ama-caption');
    var callButtons = [], modeButtons = [];

    var view = XB.ui.amaTape(mount, {
      onPick: function (c, key, mode) {
        caption.innerHTML = '<b>' + c.label + ', on circuit ' + c.id + '.</b> ' +
          (mode === 'punched'
            ? 'Its three entries are scattered down the tape, with other calls\u2019 ' +
              'entries in between, because all four calls were happening at once. The ' +
              'only thing tying them together is ' + c.id + ', punched into every one ' +
              'of them. ' + c.note.charAt(0).toUpperCase() + c.note.slice(1) + '.'
            : 'Sorted by circuit identity, the call reads as a call: initial, answer, ' +
              'disconnect. This is the accounting centre\u2019s view, reconstructed ' +
              'after the fact from a tape that never stored it this way.');
        callButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
        });
        modeButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false');
        });
      }
    });

    Object.keys(view.calls).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.calls[k].id,
        'aria-label': view.calls[k].label,
        onclick: function () { view.select(k); }
      });
      b.dataset.key = k;
      callButtons.push(b);
    });
    [['punched', 'PUNCHED'], ['sorted', 'SORTED']].forEach(function (pair) {
      var b = el('button', {
        type: 'button', class: 'step', text: pair[1],
        onclick: function () { view.setMode(pair[0]); }
      });
      b.dataset.mode = pair[0];
      modeButtons.push(b);
    });

    d.mount(d.$('#ama-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'FOLLOW' })].concat(callButtons)),
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'TAPE' })].concat(modeButtons))
    ]);
    view.select('A');
  }

  function initTranslation() {
    var mount = d.$('#translate-view');
    if (!mount) return;
    var caption = d.$('#translate-caption');
    var view = XB.ui.translationView(mount);
    var buttons = [];

    function pick(key) {
      var dir = view.show(key);
      caption.innerHTML = '<b>' + dir.title + '.</b> ' + dir.text;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
      });
    }

    Object.keys(view.directions).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.directions[k].btn,
        onclick: function () { pick(k); }
      });
      b.dataset.key = k;
      buttons.push(b);
    });
    d.mount(d.$('#translate-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' }, buttons)
    ]);
    pick('bill');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 11 — coin
   * ------------------------------------------------------------------ */

  function initCoin() {
    var mount = d.$('#coin-view');
    if (!mount) return;
    var caption = d.$('#coin-caption');
    var outButtons = [], pips = [];

    // These views render once on creation, and that first render calls back.
    // Anything the callback touches has to exist before the view is made.
    var pipWrap = el('div', { class: 'pips' });
    var readout = el('span', { class: 'note mono', text: '' });

    function rebuildPips(n, active) {
      d.clear(pipWrap);
      pips = [];
      for (var i = 0; i < n; i++) {
        (function (j) {
          var b = el('button', {
            type: 'button', class: 'pip', text: String(j + 1),
            'aria-label': 'Step ' + (j + 1),
            'aria-pressed': j === active ? 'true' : 'false',
            onclick: function () { view.go(j); }
          });
          pips.push(b);
          pipWrap.appendChild(b);
        })(i);
      }
    }

    var view = XB.ui.coinView(mount, {
      onStep: function (step, i, outcome, key) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        outButtons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
        });
        if (readout) {
          readout.textContent = (i + 1) + ' / ' + outcome.steps.length +
            ' \u00B7 COIN ' + outcome.fate;
        }
        rebuildPips(outcome.steps.length, i);
      }
    });

    Object.keys(view.outcomes).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.outcomes[k].btn,
        onclick: function () { view.setOutcome(k); }
      });
      b.dataset.key = k;
      outButtons.push(b);
    });

    d.mount(d.$('#coin-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % view.count); }
        })].concat(outButtons).concat([readout])),
      pipWrap
    ]);
    view.setOutcome('collect');
  }

  function initJunctor() {
    var mount = d.$('#junctor-view');
    if (!mount) return;
    var caption = d.$('#junctor-caption');
    var pips = [];  // declared before the view, which renders on creation

    var view = XB.ui.junctorView(mount, {
      onStep: function (step, i) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        pips.forEach(function (b, j) {
          b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
      }
    });

    view.steps.forEach(function (s, i) {
      pips.push(el('button', {
        type: 'button', class: 'pip', text: String(i + 1),
        'aria-label': s.name,
        onclick: function () { view.go(i); }
      }));
    });
    d.mount(d.$('#junctor-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % view.steps.length); }
        })].concat(pips))
    ]);
    view.go(0);
  }

  /* ------------------------------------------------------------------ *
   * Sheet 12 — trouble
   * ------------------------------------------------------------------ */

  // Both of these views render once on creation and that render calls back,
  // so the pip array has to exist before the view is made.
  function stepper(mountId, barId, captionId, make) {
    var mount = d.$(mountId);
    if (!mount) return;
    var caption = d.$(captionId);
    var pips = [];

    var view = make(mount, {
      onStep: function (step, i) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        pips.forEach(function (b, j) {
          b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
      }
    });

    var items = view.steps || view.tiers;
    items.forEach(function (s, i) {
      pips.push(el('button', {
        type: 'button', class: 'pip', text: String(i + 1),
        'aria-label': s.name || s.lamp,
        onclick: function () { view.go(i); }
      }));
    });
    d.mount(d.$(barId), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % items.length); }
        })].concat(pips))
    ]);
    view.go(0);
  }

  function initTroubleChain() {
    stepper('#trouble-chain', '#trouble-bar', '#trouble-caption', XB.ui.troubleChain);
  }

  function initAlarmPlan() {
    stepper('#alarm-plan', '#alarm-bar', '#alarm-caption', function (m, o) {
      var v = XB.ui.alarmPlan(m, {
        onStep: function (t, i, n) { o.onStep({ name: t.lamp, text: t.text }, i, n); }
      });
      return v;
    });
  }

  /* ------------------------------------------------------------------ *
   * Sheet 13 — the master test frame
   * ------------------------------------------------------------------ */

  function initPulseGen() {
    var mount = d.$('#pulse-gen');
    if (!mount) return;
    var caption = d.$('#pulse-caption');
    // built before the view, which renders (and calls back) on creation
    var speedBtns = [], ratioBtns = [];

    var view = XB.ui.pulseGenerator(mount, {
      onChange: function (sp, ra, st) {
        var art = 'aeiou'.indexOf(ra.btn.charAt(0).toLowerCase()) >= 0 ? 'an' : 'a';
        caption.innerHTML = '<b>' + sp.btn + ' at ' + art + ' ' +
          ra.btn.toLowerCase() + ' ratio.</b> ' + sp.note.charAt(0).toUpperCase() + sp.note.slice(1) +
          ', and ' + ra.note + '. A dial gives you one point on this chart and no ' +
          'choice about it; the generator gives you the whole range, which is what ' +
          'makes finding the edge possible at all.';
        speedBtns.forEach(function (b, i) {
          b.setAttribute('aria-pressed', i === st.speed ? 'true' : 'false');
        });
        ratioBtns.forEach(function (b, i) {
          b.setAttribute('aria-pressed', i === st.ratio ? 'true' : 'false');
        });
      }
    });

    view.speeds.forEach(function (s, i) {
      speedBtns.push(el('button', {
        type: 'button', class: 'step', text: s.btn,
        onclick: function () { view.setSpeed(i); }
      }));
    });
    view.ratios.forEach(function (r, i) {
      ratioBtns.push(el('button', {
        type: 'button', class: 'step', text: r.btn,
        onclick: function () { view.setRatio(i); }
      }));
    });

    d.mount(d.$('#pulse-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'SPEED' })].concat(speedBtns)),
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'RATIO' })].concat(ratioBtns))
    ]);
    view.setSpeed(1);
  }

  function initVerify() {
    var mount = d.$('#verify-view');
    if (!mount) return;
    var caption = d.$('#verify-caption');
    var buttons = [];

    var view = XB.ui.verifyView(mount, {
      onCase: function (c, key) {
        caption.innerHTML = '<b>' + (c.bad ? 'Mismatch' : 'Verified') + '.</b> ' + c.text;
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
        });
      }
    });

    Object.keys(view.cases).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: view.cases[k].btn,
        onclick: function () { view.show(k); }
      });
      b.dataset.key = k;
      buttons.push(b);
    });
    d.mount(d.$('#verify-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'MIS-STRAP' })].concat(buttons))
    ]);
    view.show('ok');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 14 — the line link frame
   * ------------------------------------------------------------------ */

  // Shared by both figures here: a row of buttons choosing one of a set of
  // named cases. The buttons are built before the view, which renders (and
  // calls back) as soon as it is made.
  function caseBar(mountId, barId, captionId, make, label, titleOf, first) {
    var mount = d.$(mountId);
    if (!mount) return;
    var caption = d.$(captionId);
    var buttons = [];

    var view = make(mount, {
      onPick: function (c, key) {
        caption.innerHTML = '<b>' + titleOf(c) + '</b> ' + c.text;
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.key === key ? 'true' : 'false');
        });
      }
    });

    var set = view.callers || view.views;
    Object.keys(set).forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: set[k].btn,
        onclick: function () { view.show(k); }
      });
      b.dataset.key = k;
      buttons.push(b);
    });
    d.mount(d.$(barId), [
      el('div', { class: 'pips', style: 'align-items:center' },
        (label ? [el('span', { class: 'note mono', text: label })] : []).concat(buttons))
    ]);
    view.show(first);
  }

  function initFrameAnatomy() {
    caseBar('#llf-anatomy', '#llf-bar', '#llf-caption',
      function (m, o) {
        return XB.ui.frameAnatomy(m, { onView: o.onPick });
      },
      '', function (c) { return c.sum + '.'; }, 'capacity');
  }

  function initNoTest() {
    caseBar('#notest-view', '#notest-bar', '#notest-caption',
      XB.ui.noTestView, '',
      function (c) { return c.who.charAt(0) + c.who.slice(1).toLowerCase() + ', ' +
        c.result.toLowerCase() + '.'; }, 'ordinary');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 15 — the trunk link frame
   * ------------------------------------------------------------------ */

  function initMirror() {
    caseBar('#mirror-view', '#mirror-bar', '#mirror-caption',
      XB.ui.mirrorView, '',
      function (m) { return 'Line link frame: ' + m.llf.toLowerCase() +
        '. Trunk link frame: ' + m.tlf.toLowerCase() + '.'; }, 'verticals');
  }

  function initTrunkSwitch() {
    var mount = d.$('#tswitch-view');
    if (!mount) return;
    var caption = d.$('#tswitch-caption');
    // built ahead of the view, which renders and calls back on creation
    var pips = [], sideBtns = [];

    var view = XB.ui.trunkSwitchView(mount, {
      onStep: function (step, i, n, side) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        pips.forEach(function (b, j) {
          b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
        sideBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.side === side ? 'true' : 'false');
        });
      }
    });

    view.steps.forEach(function (s, i) {
      pips.push(el('button', {
        type: 'button', class: 'pip', text: String(i + 1), 'aria-label': s.name,
        onclick: function () { view.go(i); }
      }));
    });
    ['A', 'B'].forEach(function (v) {
      var b = el('button', {
        type: 'button', class: 'step', text: v,
        'aria-label': v + ' appearance',
        onclick: function () { view.setSide(v); }
      });
      b.dataset.side = v;
      sideBtns.push(b);
    });

    d.mount(d.$('#tswitch-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % view.steps.length); }
        })].concat(pips).concat(
          [el('span', { class: 'note mono', text: 'REACH' })]).concat(sideBtns))
    ]);
    view.go(0);
  }

  /* ------------------------------------------------------------------ *
   * Sheet 16 — toll and DSA
   * ------------------------------------------------------------------ */

  function initSwitchboard() {
    stepper('#board-view', '#board-bar', '#board-caption', function (m, o) {
      var v = XB.ui.switchboardView(m, {
        onPick: function (L, i, n) {
          o.onStep({ name: L.label, text: L.text }, i, n);
        }
      });
      v.steps = v.lamps.map(function (L) { return { name: L.label }; });
      return v;
    });
  }

  function initPulseConv() {
    var mount = d.$('#conv-view');
    if (!mount) return;
    var caption = d.$('#conv-caption');
    // built before the view, which renders and calls back on creation
    var pips = [], farBtns = [];

    var view = XB.ui.pulseConvView(mount, {
      onStep: function (step, i, n, far) {
        caption.innerHTML = '<b>' + step.name + '.</b> ' + step.text;
        pips.forEach(function (b, j) {
          b.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
        farBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.far === far ? 'true' : 'false');
        });
      }
    });

    view.steps.forEach(function (s, i) {
      pips.push(el('button', {
        type: 'button', class: 'pip', text: String(i + 1), 'aria-label': s.name,
        onclick: function () { view.go(i); }
      }));
    });
    ['dp', 'rp'].forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step', text: k === 'dp' ? 'DIAL' : 'REVERTIVE',
        'aria-label': k === 'dp' ? 'Dial pulse' : 'Revertive pulse',
        onclick: function () { view.setFar(k); }
      });
      b.dataset.far = k;
      farBtns.push(b);
    });

    d.mount(d.$('#conv-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('button', {
          type: 'button', class: 'step', text: 'STEP',
          onclick: function () { view.go((view.idx + 1) % view.steps.length); }
        })].concat(pips).concat(
          [el('span', { class: 'note mono', text: 'FAR OFFICE' })]).concat(farBtns))
    ]);
    view.go(0);
  }

  /* ------------------------------------------------------------------ *
   * Sheet 17 — special features
   * ------------------------------------------------------------------ */

  function initFeatures() {
    caseBar('#feat-view', '#feat-bar', '#feat-caption',
      function (m, o) {
        return XB.ui.attachView(m, { onPick: o.onPick });
      },
      '', function (f) { return f.name + '.'; }, 'centrex');
  }

  function initImpostor() {
    var mount = d.$('#imp-view');
    if (!mount) return;
    var caption = d.$('#imp-caption');
    // created before the view, which renders and calls back on construction
    var btns = [];

    var view = XB.ui.impostorView(mount, {
      onPick: function (a, who) {
        caption.innerHTML = '<b>' + a.title + '.</b> ' + a.how;
        btns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.who === who ? 'true' : 'false');
        });
      }
    });

    ['ng', 'ess'].forEach(function (k) {
      var b = el('button', {
        type: 'button', class: 'step',
        text: k === 'ng' ? 'NUMBER GROUP' : 'No. 101 ESS',
        onclick: function () { view.set(k); }
      });
      b.dataset.who = k;
      btns.push(b);
    });

    d.mount(d.$('#imp-bar'), [
      el('div', { class: 'pips', style: 'align-items:center' },
        [el('span', { class: 'note mono', text: 'ANSWERED BY' })].concat(btns))
    ]);
    view.set('ng');
  }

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
   * Sheet 4 — line link distribution
   * ------------------------------------------------------------------ */

  function initLinkView() {
    var mount = d.$('#link-view');
    if (!mount) return;
    var caption = d.$('#link-caption');
    var barEl = d.$('#link-bar');
    // Declared before the view, because linkView renders once on creation and
    // that first render calls straight back into onSelect.
    var buttons = [];

    var view = XB.ui.linkView(mount, {
      onSelect: function (side, index) {
        if (side === 'top') {
          caption.innerHTML = '<b>Line switch ' + index + '.</b> Its ten line links go ' +
            'to ten different junctor switches, and every one of them arrives at the ' +
            'same port: horizontal ' + index + '. The link to junctor switch 7, for ' +
            'instance, leaves line switch ' + index + ' on horizontal 7 and lands on ' +
            'junctor switch 7 at horizontal ' + index + '.';
        } else {
          caption.innerHTML = '<b>Junctor switch ' + index + '.</b> Ten line links arrive ' +
            'here, one from each line switch, and every one of them left its line switch ' +
            'on the same horizontal: number ' + index + '. Which is the same rule read ' +
            'backwards.';
        }
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed',
            (b.dataset.side === side && +b.dataset.index === index) ? 'true' : 'false');
        });
      }
    });

    function row(side, label) {
      var wrap = el('span', { class: 'legend__item', style: 'gap:.3rem' },
        [el('span', { class: 'note mono', text: label })]);
      for (var i = 0; i < 10; i++) {
        (function (idx) {
          var b = el('button', {
            type: 'button', class: 'pip', text: String(idx),
            'aria-label': label + ' ' + idx,
            onclick: function () { view.select(side, idx); }
          });
          b.dataset.side = side;
          b.dataset.index = String(idx);
          buttons.push(b);
          wrap.appendChild(b);
        })(i);
      }
      return wrap;
    }

    d.mount(barEl, [
      el('div', { class: 'pips', style: 'align-items:center' }, [row('top', 'LINE SWITCH')]),
      el('div', { class: 'pips', style: 'align-items:center' }, [row('bot', 'JUNCTOR SWITCH')])
    ]);
    view.select('top', 3);
  }

  /* ------------------------------------------------------------------ *
   * Sheet 4 — the path hunt
   * ------------------------------------------------------------------ */

  function initHunt() {
    var mount = d.$('#hunt-ladder');
    if (!mount) return;

    var BATCH = 25;

    /*
     * A demonstration bench, not a clock. Conversations are made long so that
     * calls added by the button STAY up: this sheet is about showing the
     * fabric at a given occupancy, and with ordinary holding times the calls
     * expired as fast as they were added and the office simply plateaued.
     */
    var cfg = Object.create(XB.config);
    cfg.timing = Object.assign({}, XB.config.timing, {
      answerDelayMin: 300,
      answerDelayMax: 700,
      conversationMin: 600000,
      conversationMax: 900000
    });
    var office = XB.Office.create(cfg);
    var ladder = XB.ui.channelLadder(mount);
    var caption = d.$('#hunt-caption');
    var state = d.$('#hunt-state');

    /*
     * The calling line is PINNED. Re-rolling it on every press was the whole
     * problem: the ladder redrew for a different subscriber each time, so
     * there was no way to watch one line's options being eaten away by
     * traffic. Now the line stays put until you deliberately change it, and
     * every other button is measured against it.
     */
    var callingLine = null;

    function idleLine() {
      for (var i = 0; i < 400; i++) {
        var line = office.lines[Math.floor(Math.random() * office.lines.length)];
        if (line.state === 'idle') return line;
      }
      return null;
    }

    function pickLine() {
      callingLine = idleLine();
      runHunt();
    }

    function showState() {
      var census = XB.Fabric.census(office);
      var calls = office.calls.filter(function (c) { return c.state !== 'done'; }).length;
      state.textContent = calls + ' calls up · ' +
        census.junctorsBusy + '/' + census.junctorsTotal + ' junctors · ' +
        census.registersBusy + '/' + census.registersTotal + ' registers held';
    }

    /*
     * A demonstration hunt: it works out what the marker would do right now
     * and draws it, but deliberately does NOT close the path. Nothing on this
     * sheet becomes busy by looking at it — only Add calls changes the office.
     */
    function runHunt() {
      if (!callingLine || callingLine.state !== 'idle') callingLine = idleLine();
      if (!callingLine) {
        caption.innerHTML = '<b>Every line in the office is busy.</b> ' +
          'Clear it out and start again.';
        showState();
        return;
      }

      var hunt = XB.Marker.huntToGroup(office, callingLine, function (t) {
        return t.kind === 'register';
      }, office.rotation++);

      var result = ladder.show(hunt);
      var where = callingLine.dn + ' at ' + XB.Fabric.len(callingLine);

      if (result.chosen) {
        caption.innerHTML = '<b>' + where + '</b> has gone off hook. Of the ' +
          result.total + ' channels to that trunk link frame, <b>' + result.idle +
          '</b> are idle all the way through. The marker took channel ' +
          result.chosen.channel + ' in ' + result.rounds +
          (result.rounds === 1 ? ' test' : ' tests') + ' of ten. Drawing this did not ' +
          'seize anything, so press <b>Add ' + BATCH + ' calls</b> to put some real ' +
          'traffic in the way and try the same line again.';
      } else {
        caption.innerHTML = '<b>Blocked. ' + where + '.</b> Every one of the ' +
          result.total + ' channels has at least one link held, so there is no way ' +
          'through to an idle register. Worth noting how loaded the office had to get ' +
          'first: a step office would have given up long before this, and on calls ' +
          'that had a free path going spare.';
      }
      showState();
    }

    /*
     * Real calls seizing real links.
     *
     * Part of each batch is drawn from the calling line's OWN line switch and
     * the switch multipled with it, because that is where contention actually
     * bites for one subscriber: thirty-odd lines on those two switches share
     * the same ten line links, so they are the first thing this line runs out
     * of. Spraying the batch across the whole office instead barely moved this
     * line's options at all, which made the button look like it did nothing.
     */
    /*
     * Another line on the calling line's own line switch. Those 29 lines share
     * the switch's ten line links, so they are what this subscriber runs out
     * of first. (An earlier version also picked from a "multipled" partner
     * switch; there is no such multipling -- BSP 2.33 gives one line link per
     * line switch per junctor switch and no sharing between switches.)
     */
    function neighbourLine() {
      if (!callingLine) return null;
      var pool = office.lines.filter(function (line) {
        return line.state === 'idle' &&
               line.id !== callingLine.id &&
               line.llf === callingLine.llf &&
               line.lineSwitch === callingLine.lineSwitch;
      });
      if (!pool.length) return null;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function addTraffic() {
      for (var i = 0; i < BATCH; i++) {
        // A few of each batch land on the calling line's own switch: enough
        // that its line links visibly go, gradually rather than all at once.
        var line = (i % 9 === 0 ? neighbourLine() : null) || idleLine();
        if (line && line !== callingLine) XB.Office.originate(office, line, null);
      }
      // Let the batch settle into conversation so it is holding talking
      // paths, not sitting in registers part-way through dialling.
      for (var t = 0; t < 150; t++) XB.Office.step(office, 50);
      runHunt();
    }

    function reset() {
      office = XB.Office.create(cfg);
      callingLine = null;
      pickLine();
    }

    d.$('#hunt-run').addEventListener('click', runHunt);
    d.$('#hunt-load').addEventListener('click', addTraffic);
    d.$('#hunt-line').addEventListener('click', pickLine);
    d.$('#hunt-reset').addEventListener('click', reset);
    pickLine();
  }

  /* ------------------------------------------------------------------ *
   * Sheet 5 — one call, end to end
   * ------------------------------------------------------------------ */

  var CALL_STEPS = [
    {
      title: 'Receiver off hook',
      text: 'The line relay operates, and the frame goes looking for a marker.',
      match: function (c) { return c.state === 'off-hook'; }
    },
    {
      title: 'Dial tone marker seized',
      text: 'It works out where the calling line is and reads its class of service.',
      match: function (c) { return c.state === 'dtm-working'; }
    },
    {
      title: 'Path hunt to an originating register',
      text: 'Register and path get chosen together. An idle register you cannot ' +
            'reach is no use to anyone.',
      match: function (c) { return c.state === 'dial-tone' && c.originating; }
    },
    {
      title: 'Dial tone, and the digits',
      text: 'The marker has already gone. The register holds the connection and ' +
            'stores the number as it is dialled.',
      match: function (c) { return c.state === 'dialing'; }
    },
    {
      title: 'Completing marker and number group',
      text: 'The register hands over the number, and a number group frame turns it ' +
            'into an equipment location.',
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
      text: 'Two fresh paths: calling line to the trunk’s A appearance, and B ' +
            'appearance out to the called line.',
      match: function (c) { return c.state === 'ringing'; }
    },
    {
      title: 'Answer',
      text: 'Ringing trips, the trunk cuts through, and every crosspoint holds on by ' +
            'itself until somebody hangs up.',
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
   * Sheet 6 — Completion of a call, three ways
   * ------------------------------------------------------------------ */

  /*
   * Run one call of a given kind to the talking state, recording what the
   * marker actually chose. The channels have to be snapshotted as they are
   * built, because the dialing connection is released before the call is up --
   * that is the whole point of the call-back, and it means the finished call
   * no longer knows what it used.
   */
  function traceCall(office, kind, from, to) {
    var call;
    if (kind === 'incoming') {
      call = XB.Office.arrive(office, to.station, 'MF');
    } else if (kind === 'outgoing') {
      call = XB.Office.originate(office, from, 5000,
        { outgoing: true, office: XB.config.connectingOffices[0] });
    } else {
      call = XB.Office.originate(office, from, to.station);
    }
    if (!call) return null;

    var census = XB.Fabric.census(office);
    var trace = {
      kind: kind,
      callingDn: from ? from.dn : null,
      callingLen: from ? XB.Fabric.len(from) : null,
      callingCos: from ? from.cos : null,
      calledDn: kind === 'outgoing'
        ? XB.config.connectingOffices[0].code + '-5000'
        : (to ? to.dn : null),
      calledLen: to ? XB.Fabric.len(to) : null,
      registersIdle: census.registersTotal - census.registersBusy,
      registersTotal: census.registersTotal,
      trunksIdle: (census.intraofficeTotal - census.intraofficeBusy) / 2,
      trunksTotal: census.intraofficeTotal / 2,
      lineLinkReused: false
    };

    if (kind === 'outgoing') {
      var co = XB.config.connectingOffices[0];
      trace.officeCode = co.code;
      trace.officeName = co.name;
      trace.pulsing = co.pulsing;
    }

    var elapsed = 0;
    while (call.state !== 'talking' && call.state !== 'done' &&
           call.state !== 'failed' && elapsed < 200000) {
      var before = call.state;
      XB.Office.step(office, 25);
      elapsed += 25;

      if (!trace.dialing && call.dialingChannel) {
        trace.dialing = call.dialingChannel;
        var reg = office.terminals[call.dialingChannel.terminalId];
        trace.registerGroup = reg.group;
        trace.registerTlf = reg.tlf;
        trace.dialToneMarker = markerNameFrom(call, 'dialTone');
      }
      if (!trace.completingMarker &&
          (before === 'cm-working' || before === 'incoming-digits')) {
        trace.completingMarker = markerNameFrom(call, 'completing');
      }
      if (!trace.senderLabel && call.senderId !== null && call.senderId !== undefined) {
        trace.senderLabel = office.senders[call.senderId].label;
      }
      if (!trace.incomingRegisterLabel &&
          call.incomingRegisterId !== null && call.incomingRegisterId !== undefined) {
        trace.incomingRegisterLabel = office.incomingRegisters[call.incomingRegisterId].label;
      }
      if (kind === 'incoming' && !trace.trunkGroup &&
          call.incomingTrunkId !== null && call.incomingTrunkId !== undefined) {
        var it = office.terminals[call.incomingTrunkId];
        if (it) { trace.trunkGroup = it.group; trace.trunkTlf = it.tlf; }
      }
      if (!trace.terminating && call.terminatingChannel) {
        trace.terminating = call.terminatingChannel;
        var term = office.terminals[call.terminatingChannel.terminalId];
        if (kind !== 'incoming') { trace.trunkGroup = term.group; trace.trunkTlf = term.tlf; }
      }
      if (!trace.originating && call.originatingChannel) {
        trace.originating = call.originatingChannel;
        var ot = office.terminals[call.originatingChannel.terminalId];
        if (kind === 'outgoing') { trace.trunkGroup = ot.group; trace.trunkTlf = ot.tlf; }
        trace.lineLinkReused = !!(trace.dialing &&
          trace.dialing.channel === call.originatingChannel.channel &&
          trace.dialing.lineLink.lineSwitch === call.originatingChannel.lineLink.lineSwitch);
      }
    }

    if (call.state !== 'talking') return null;

    trace.numberGroup = call.translation ? call.translation.group : '\u2014';
    trace.sameMarker = trace.dialToneMarker === trace.completingMarker;
    trace.call = call;
    return trace;
  }

  function markerNameFrom(call, kind) {
    for (var i = 0; i < call.log.length; i++) {
      var m = call.log[i].text.match(/^(DTM \d+|CM \d+)/);
      if (m) {
        var isDtm = m[1].indexOf('DTM') === 0;
        if ((kind === 'dialTone') === isDtm) return m[1];
      }
    }
    return kind === 'dialTone' ? 'DTM 0' : 'CM 0';
  }

  function initBulletin() {
    var mount = d.$('#bulletin-diagram');
    if (!mount) return;

    var titleEl = d.$('#bulletin-title');
    var numberEl = d.$('#bulletin-number');
    var textEl = d.$('#bulletin-text');
    var detailEl = d.$('#bulletin-detail');
    var railEl = d.$('#bulletin-rail');
    var playButton = d.$('#bulletin-play');
    var kindEl = d.$('#bulletin-kind');
    var sourceEl = d.$('#bulletin-source');

    var cfg = demoConfig();
    var diagram = null, sketches = [], trace = null, railNodes = [];
    var index = 0, playing = false, elapsed = 0;
    var kind = 'intraoffice';

    function traceFor(which) {
      for (var attempt = 0; attempt < 14; attempt++) {
        var office = XB.Office.create(cfg);
        var from = office.lines[Math.floor(Math.random() * office.lines.length)];
        var to;
        do { to = office.lines[Math.floor(Math.random() * office.lines.length)]; }
        while (to.id === from.id || to.llf === from.llf);
        var got = traceCall(office, which, from, to);
        if (got) return got;
      }
      return null;
    }

    function build(which) {
      kind = which;
      diagram = XB.ui.frameDiagram(mount, which);
      sketches = diagram.sketches;
      trace = traceFor(which);
      if (sourceEl) sourceEl.textContent = diagram.board.source;

      railNodes = sketches.map(function (sketch, i) {
        return el('button', {
          type: 'button', class: 'pip', text: String(sketch.n),
          'aria-label': 'Step ' + sketch.n + ': ' + sketch.title,
          onclick: function () { pause(); show(i); }
        });
      });
      d.mount(railEl, railNodes);
      show(0);
    }

    function show(next) {
      index = (next + sketches.length) % sketches.length;
      elapsed = 0;
      var sketch = sketches[index];
      diagram.setStep(sketch);
      numberEl.textContent = (kind === 'intraoffice' ? 'Sketch ' : 'Step ') +
        sketch.n + ' of ' + sketches.length;
      titleEl.textContent = sketch.title;
      textEl.textContent = sketch.text;
      detailEl.textContent = trace ? sketch.detail(trace) : '';
      railNodes.forEach(function (node, i) {
        node.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
    }

    function pause() {
      playing = false;
      playButton.textContent = 'Play sequence';
      playButton.setAttribute('aria-pressed', 'false');
    }

    var kinds = [['intraoffice', 'Intraoffice'], ['outgoing', 'Outgoing'], ['incoming', 'Incoming']];
    var kindButtons = kinds.map(function (k) {
      return el('button', {
        type: 'button', text: k[1],
        'aria-pressed': k[0] === 'intraoffice' ? 'true' : 'false',
        onclick: function () {
          pause();
          kindButtons.forEach(function (b, i) {
            b.setAttribute('aria-pressed', kinds[i][0] === k[0] ? 'true' : 'false');
          });
          build(k[0]);
        }
      });
    });
    d.mount(kindEl, kindButtons);

    playButton.addEventListener('click', function () {
      playing = !playing;
      playButton.textContent = playing ? 'Pause' : 'Play sequence';
      playButton.setAttribute('aria-pressed', playing ? 'true' : 'false');
      elapsed = 0;
    });
    d.$('#bulletin-prev').addEventListener('click', function () { pause(); show(index - 1); });
    d.$('#bulletin-next').addEventListener('click', function () { pause(); show(index + 1); });

    var ticker = d.ticker(mount, function (dt) {
      if (!playing) return;
      elapsed += dt;
      if (elapsed >= 4200) show(index + 1);
    });
    ticker.start();

    build('intraoffice');
  }

  /* ------------------------------------------------------------------ *
   * Sheet 7 — traffic
   * ------------------------------------------------------------------ */

  var FAILURE_LABELS = {
    'trunks-busy': 'All intraoffice trunks busy',
    'registers-busy': 'All originating registers busy',
    'no-path-register': 'No path to an idle register',
    'no-path-trunk': 'No path to an intraoffice trunk',
    'no-path-called': 'No path to the called line',
    'outgoing-trunks-busy': 'All outgoing trunks busy',
    'no-path-outgoing': 'No path to an outgoing trunk',
    'senders-busy': 'All senders of that type busy',
    'incoming-trunks-busy': 'All incoming trunks busy',
    'incoming-registers-busy': 'All incoming registers busy',
    'no-path-incoming': 'No path from the incoming trunk',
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

      var kinds = s.byKind || {};
      var items = [
        ['Office clock', Math.floor(office.clock / 1000) + ' s'],
        ['Call attempts', s.attempts.toLocaleString()],
        ['  intraoffice / out / in',
          (kinds.intraoffice || 0) + ' / ' + (kinds.outgoing || 0) + ' / ' + (kinds.incoming || 0)],
        ['Completed', s.completed.toLocaleString()],
        ['Blocked', s.blocked.toLocaleString() + '  (' + pct.toFixed(1) + '%)'],
        ['Busy or vacant', (s.busy || 0).toLocaleString()],
        ['Lines busy', c.linesBusy + ' / ' + c.linesTotal]
      ];

      var meters = [
        ['Junctors', c.junctorsBusy, c.junctorsTotal],
        ['Line links', c.lineLinksBusy, c.lineLinksTotal],
        ['Trunk links', c.trunkLinksBusy, c.trunkLinksTotal],
        ['Intraoffice trunks', c.intraofficeBusy, c.intraofficeTotal],
        ['Outgoing trunks', c.outgoingBusy, c.outgoingTotal],
        ['Incoming trunks', c.incomingBusy, c.incomingTotal],
        ['Originating registers', c.registersBusy, c.registersTotal],
        ['Outgoing senders', c.sendersBusy, c.sendersTotal],
        ['Incoming registers', c.incomingRegistersBusy, c.incomingRegistersTotal],
        ['Tone trunks', c.toneBusy, c.toneTotal],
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
    initHero();
    initSwitchView();
    initMechanism();
    initSwitch();
    if (XB.ui.initNav) XB.ui.initNav();
    initSchematic();
    initLinkView();
    initTrunkLinkView();
    initMarkerBoard();
    initMarkerRecycle();
    initPulsing();
    initRegisterPaths();
    initNumberGroup();
    initHuntingGroup();
    initTrunks();
    initReverting();
    initAmaTape();
    initTranslation();
    initCoin();
    initJunctor();
    initTroubleChain();
    initAlarmPlan();
    initPulseGen();
    initVerify();
    initFrameAnatomy();
    initNoTest();
    initMirror();
    initTrunkSwitch();
    initSwitchboard();
    initPulseConv();
    initFeatures();
    initImpostor();
    initHunt();
    initCall();
    initBulletin();
    initTraffic();
  });
})(window.XB = window.XB || {});
