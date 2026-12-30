/*
 * No. 5 Crossbar — call processing and the office clock.
 *
 * This is the sequence a 5XB call actually walks, including the one step that
 * surprises people: the call-back principle. When the completing marker is
 * ready to finish the call, it does not extend the connection the caller has
 * been sitting on. It TEARS THAT PATH DOWN -- line link, junctor, trunk link,
 * register and all -- and builds a fresh one to the intraoffice trunk.
 *
 * That looks wasteful and is the opposite. The concentrating path from a line
 * to a register is held during dialling, which is the slowest part of a call
 * by a wide margin; a human takes ten seconds to dial where the marker takes
 * under one. Dropping it the instant the digits are in gives those links back
 * to the office while the call is still being set up. The links are scarce.
 * The dial tone connection is not worth holding.
 */
(function (XB) {
  'use strict';

  var Fabric = XB.Fabric;
  var Marker = XB.Marker;

  function rand(rnd, lo, hi) { return lo + rnd() * (hi - lo); }

  function log(office, call, text, tag) {
    var entry = {
      t: office.clock,
      callId: call ? call.id : null,
      text: text,
      tag: tag || 'info'
    };
    (call ? call.log : office.log).push(entry);
    office.feed.push(entry);
    if (office.feed.length > 400) office.feed.shift();
    return entry;
  }

  /* ------------------------------------------------------------------ *
   * Originating a call
   * ------------------------------------------------------------------ */

  function originate(office, callingLine, calledStation) {
    if (callingLine.state !== 'idle') return null;

    var call = {
      id: office.nextCallId++,
      kind: 'intraoffice',
      callingLineId: callingLine.id,
      calledStation: calledStation || null,
      calledLineId: null,
      state: 'off-hook',
      stateSince: office.clock,
      nextAt: office.clock,
      markerId: null,
      // The three connections the Ed Bulletin names, in the order they exist:
      dialingChannel: null,      // calling line -> originating register
      originatingChannel: null,  // calling line -> intraoffice trunk, side A
      terminatingChannel: null,  // intraoffice trunk side B -> called line
      intraofficeTrunkId: null,
      lastHunt: null,
      translation: null,
      digits: '',
      outcome: null,
      log: []
    };

    callingLine.state = 'originating';
    callingLine.call = call.id;
    office.calls.push(call);
    office.stats.attempts++;

    log(office, call,
      'Receiver off hook at ' + callingLine.dn +
      ' — line relay operates, line link frame asks for a marker', 'origin');
    return call;
  }

  /* ------------------------------------------------------------------ *
   * The state machine
   * ------------------------------------------------------------------ */

  function advance(office, call, rnd) {
    var cfg = office.cfg;
    var T = cfg.timing;
    var callingLine = office.lines[call.callingLineId];

    switch (call.state) {

      /* ---- Dial tone marker -------------------------------------- */
      case 'off-hook': {
        var dtm = Marker.seizeMarker(office, 'dialTone');
        if (!dtm) {
          office.stats.markerQueued++;
          call.nextAt = office.clock + 60;   // wait and try again
          return;
        }
        Marker.holdMarker(office, dtm, call.id, T.markerDialToneJob);
        call.markerId = dtm.index;
        setState(office, call, 'dtm-working', T.markerDialToneJob);
        log(office, call,
          dtm.id + ' seized — identifies calling line at ' + Fabric.len(callingLine) +
          ', class ' + callingLine.cos, 'marker');
        break;
      }

      case 'dtm-working': {
        // Hunt to any idle originating register, path and register together.
        var hunt = Marker.huntToGroup(office, callingLine, function (t) {
          return t.kind === 'register';
        }, office.rotation++);
        call.lastHunt = hunt;

        if (!hunt.found) {
          releaseMarkerFor(office, call);
          fail(office, call,
            hunt.failure === 'no-idle-terminal'
              ? 'No idle originating register — caller gets no dial tone'
              : 'No idle path to any register — the fabric is blocked',
            hunt.failure === 'no-idle-terminal' ? 'registers-busy' : 'no-path-register');
          return;
        }

        call.dialingChannel = Marker.closePath(
          office, callingLine, hunt.found.path, hunt.found.terminal
        );
        office.terminals[hunt.found.terminal.id].call = call.id;
        office.junctors[hunt.found.path.junctorId].call = call.id;

        log(office, call,
          'Sketch 5 — dialing channel ' + hunt.found.path.channel + ' closed to ' +
          hunt.found.terminal.group + ' (junctor ' + hunt.found.path.junctorId +
          ', ' + (hunt.found.path.half ? 'right' : 'left') + ' half) — found in ' +
          hunt.rounds + (hunt.rounds === 1 ? ' test of ten' : ' tests of ten'), 'path');

        releaseMarkerFor(office, call);
        log(office, call, 'Marker releases. Dial tone.', 'marker');

        callingLine.state = 'dialing';
        setState(office, call, 'dial-tone', rand(rnd, 300, 900));
        break;
      }

      /* ---- Dialling ----------------------------------------------- */
      case 'dial-tone': {
        if (!call.calledStation) {
          call.calledStation = pickCalledStation(office, call, rnd);
        }
        setState(office, call, 'dialing', T.dialingPeriod);
        log(office, call, 'Subscriber dials ' + call.calledStation +
          ' — originating register stores the digits', 'dial');
        break;
      }

      case 'dialing': {
        // The register's pretranslator has decided how many digits to expect;
        // once they are in, the register seizes a completing marker.
        var cm = Marker.seizeMarker(office, 'completing');
        if (!cm) {
          office.stats.markerQueued++;
          call.nextAt = office.clock + 80;
          return;
        }
        Marker.holdMarker(office, cm, call.id, T.markerCompletingJob);
        call.markerId = cm.index;
        setState(office, call, 'cm-working', T.numberGroupLookup);
        log(office, call, cm.id + ' seized by the register — called number and ' +
          'calling line location passed over', 'marker');
        break;
      }

      /* ---- Completing marker -------------------------------------- */
      case 'cm-working': {
        var translation = Marker.translate(office, call.calledStation);
        call.translation = translation;

        if (!translation.ok) {
          releaseMarkerFor(office, call);
          fail(office, call,
            translation.reason === 'vacant'
              ? 'Vacant number — routed to intercept'
              : 'No number group frame for that thousands group',
            'vacant');
          return;
        }

        log(office, call, 'Number group frame ' + translation.group +
          ' translates ' + call.calledStation + ' to ' +
          Fabric.len(office.lines[translation.lineId]), 'translate');

        call.calledLineId = translation.lineId;
        var calledLine = office.lines[call.calledLineId];

        if (calledLine.state !== 'idle') {
          releaseMarkerFor(office, call);
          fail(office, call,
            'Called line ' + calledLine.dn + ' is busy — busy tone', 'called-busy');
          return;
        }
        if (calledLine.id === callingLine.id) {
          releaseMarkerFor(office, call);
          fail(office, call, 'Called own line', 'called-busy');
          return;
        }

        setState(office, call, 'cm-completing', 60);
        break;
      }

      /*
       * Sketches 8 to 13 of the Ed Bulletin, in the order it gives them.
       *
       * The order is not arbitrary and it is not the obvious one. The marker
       * closes the TERMINATING channel first -- intraoffice trunk to called
       * line -- and only then goes back for the ORIGINATING channel from the
       * calling line. The dialing channel the caller has been sitting on since
       * dial tone is released at that last moment, in between selecting the
       * originating channel and closing it.
       */
      case 'cm-completing': {
        var called = office.lines[call.calledLineId];
        var dialing = call.dialingChannel;

        // The line link the dialing channel is holding. The marker is about to
        // release it, so it must not block the originating channel -- the
        // bulletin notes it may be reused as part of that channel, which is
        // exactly why the register stored it and handed it back.
        var reusable = dialing ? {
          llf: dialing.lineLink.llf,
          lineSwitch: dialing.lineLink.lineSwitch,
          channel: dialing.channel
        } : null;

        /*
         * Sketch 8 and 9: check all trunk link frames for idle intraoffice
         * trunks. A trunk is only any use if BOTH its channels can be built,
         * so both are tested before any of it is committed to.
         */
        var pool = office.terminals.filter(function (t) {
          return !t.state && t.kind === 'intraoffice' && t.side === 'A' &&
                 !office.terminals[t.mate].state;
        });

        if (!pool.length) {
          releaseMarkerFor(office, call);
          fail(office, call, 'No idle intraoffice trunk — all trunks busy', 'trunks-busy');
          return;
        }

        var choice = null, lastTerminating = null, lastOriginating = null;
        var offset = office.rotation % pool.length;

        for (var i = 0; i < pool.length && !choice; i++) {
          var candidateA = pool[(i + offset) % pool.length];
          var candidateB = office.terminals[candidateA.mate];

          // Sketch 11: terminating channel, intraoffice trunk to called line.
          var terminating = Marker.huntToTerminal(
            office, called, candidateB, office.rotation++
          );
          lastTerminating = terminating;
          if (!terminating.found) continue;

          // Sketch 12: originating channel, calling line to the same trunk.
          var originating = Marker.huntToTerminal(
            office, callingLine, candidateA, office.rotation++, reusable
          );
          lastOriginating = originating;
          if (!originating.found) continue;

          choice = { a: candidateA, b: candidateB, terminating: terminating, originating: originating };
        }

        if (!choice) {
          call.lastHunt = lastTerminating || lastOriginating;
          releaseMarkerFor(office, call);
          fail(office, call,
            'No idle path through any intraoffice trunk to ' + called.dn,
            'no-path-trunk');
          return;
        }

        var trunkA = choice.a, trunkB = choice.b;
        call.intraofficeTrunkId = trunkA.id;

        // Sketch 11 closes first.
        call.lastHunt = choice.terminating;
        call.terminatingChannel = Marker.closePath(
          office, called, choice.terminating.found.path, trunkB
        );
        trunkB.call = call.id;
        office.junctors[choice.terminating.found.path.junctorId].call = call.id;
        log(office, call, 'Sketch 11 — terminating channel closed from ' +
          trunkA.group + ' to ' + called.dn + ' on channel ' +
          choice.terminating.found.path.channel +
          '; intraoffice trunk connected to the ringing selection switch', 'path');

        // Sketch 12: the call-back. Select, then release, then close.
        var reused = reusable &&
          choice.originating.found.path.channel === reusable.channel &&
          choice.originating.found.path.lineLink.lineSwitch === reusable.lineSwitch;

        if (dialing) {
          Marker.releasePath(office, dialing);
          log(office, call,
            'Sketch 12 — dialing channel and originating register released' +
            (reused ? ', its line link reused for the originating channel' :
                      ', line link, junctor and trunk link all back in service'),
            'callback');
          call.dialingChannel = null;
        }

        call.lastHunt = choice.originating;
        call.originatingChannel = Marker.closePath(
          office, callingLine, choice.originating.found.path, trunkA
        );
        trunkA.call = call.id;
        office.junctors[choice.originating.found.path.junctorId].call = call.id;
        log(office, call, 'Sketch 12 — originating channel closed from ' +
          callingLine.dn + ' to ' + trunkA.group + ' on channel ' +
          choice.originating.found.path.channel, 'path');

        called.state = 'ringing';
        called.call = call.id;
        callingLine.state = 'ringing';

        releaseMarkerFor(office, call);
        log(office, call, 'Sketch 13 — marker releases. Ringing applied to ' +
          called.dn + ' over the terminating channel.', 'marker');

        setState(office, call, 'ringing',
          rand(rnd, office.cfg.timing.answerDelayMin, office.cfg.timing.answerDelayMax));
        break;
      }

      /* ---- Talking and release ------------------------------------ */
      case 'ringing': {
        var answeredLine = office.lines[call.calledLineId];
        answeredLine.state = 'talking';
        callingLine.state = 'talking';
        log(office, call, answeredLine.dn + ' answers — the intraoffice trunk ' +
          'cuts through, ringing trips', 'answer');
        setState(office, call, 'talking',
          rand(rnd, office.cfg.timing.conversationMin, office.cfg.timing.conversationMax));
        break;
      }

      case 'talking': {
        log(office, call, 'On hook — hold magnets release, every crosspoint ' +
          'in the path opens at once', 'release');
        clearCall(office, call, 'completed');
        office.stats.completed++;
        break;
      }

      case 'failed': {
        clearCall(office, call, call.outcome || 'failed');
        break;
      }
    }
  }

  function setState(office, call, state, delayMs) {
    call.state = state;
    call.stateSince = office.clock;
    call.nextAt = office.clock + delayMs;
  }

  /*
   * Detach the call from its marker. The marker itself stays seized until its
   * holding time is up, even if the logic finished early -- the office feels
   * marker congestion according to how long a marker is really tied up, not
   * how long our state machine took to think.
   */
  function releaseMarkerFor(office, call) {
    if (call.markerId === null || call.markerId === undefined) return;
    var marker = office.markers[call.markerId];
    if (marker && marker.job === call.id) marker.job = null;
    call.markerId = null;
  }

  /*
   * `key` buckets the failure so the office can report causes the way a
   * traffic study would: all-trunks-busy and no-path-to-an-idle-trunk are
   * different problems with different fixes, and lumping them together would
   * hide the one thing the path hunt exists to prevent.
   */
  function fail(office, call, reason, key) {
    key = key || 'other';
    call.failureReason = reason;
    call.failureKey = key;
    /*
     * A called line that is busy, or a number that was never assigned, is the
     * office working correctly -- the caller gets busy tone or intercept and
     * the equipment did its job. Counting those as blocked calls would hide
     * the number that matters, which is how often the office could not carry
     * a call it should have carried.
     */
    var expected = (key === 'called-busy' || key === 'vacant');
    call.outcome = expected ? 'busy' : 'blocked';
    if (expected) office.stats.busy++; else office.stats.blocked++;
    office.stats.reasons[key] = (office.stats.reasons[key] || 0) + 1;
    log(office, call, reason, expected ? 'busy' : 'blocked');
    setState(office, call, 'failed', 2500);
  }

  function clearCall(office, call, outcome) {
    Marker.releasePath(office, call.dialingChannel);
    Marker.releasePath(office, call.originatingChannel);
    Marker.releasePath(office, call.terminatingChannel);
    call.dialingChannel = call.originatingChannel = call.terminatingChannel = null;

    var calling = office.lines[call.callingLineId];
    if (calling && calling.call === call.id) { calling.state = 'idle'; calling.call = null; }
    if (call.calledLineId !== null) {
      var called = office.lines[call.calledLineId];
      if (called && called.call === call.id) { called.state = 'idle'; called.call = null; }
    }
    releaseMarkerFor(office, call);

    call.state = 'done';
    call.outcome = outcome;
    call.endedAt = office.clock;
  }

  function pickCalledStation(office, call, rnd) {
    // Prefer an idle line on a different frame, so the junctor grouping gets
    // a workout rather than every call staying inside one line link frame.
    var calling = office.lines[call.callingLineId];
    for (var tries = 0; tries < 24; tries++) {
      var line = office.lines[Math.floor(rnd() * office.lines.length)];
      if (line.id === calling.id) continue;
      if (line.state !== 'idle') continue;
      if (tries < 12 && line.llf === calling.llf) continue;
      return line.station;
    }
    return office.lines[0].station;
  }

  /* ------------------------------------------------------------------ *
   * Clock
   * ------------------------------------------------------------------ */

  function step(office, dtMs, rnd) {
    rnd = rnd || Math.random;
    office.clock += dtMs;

    var i, marker;
    for (i = 0; i < office.markers.length; i++) {
      marker = office.markers[i];
      if (marker.state && office.clock >= marker.busyUntil && marker.job === null) {
        Marker.releaseMarker(marker);
      }
    }

    for (i = 0; i < office.calls.length; i++) {
      var call = office.calls[i];
      if (call.state === 'done') continue;
      var guard = 0;
      while (office.clock >= call.nextAt && call.state !== 'done' && guard++ < 8) {
        advance(office, call, rnd);
      }
    }

    // Retire finished calls, keeping the recent ones for the log panel.
    if (office.calls.length > 240) {
      office.calls = office.calls.filter(function (c) {
        return c.state !== 'done' || office.clock - c.endedAt < 30000;
      });
    }
  }

  /*
   * Background traffic. offeredLoad is calls per line per hour; 3 is a quiet
   * residential office, 8 is a busy hour, 20 is the afternoon a hurricane
   * makes landfall and everyone calls their mother at once.
   */
  function generateTraffic(office, dtMs, offeredLoad, rnd) {
    rnd = rnd || Math.random;
    var idle = 0;
    for (var i = 0; i < office.lines.length; i++) {
      if (office.lines[i].state === 'idle') idle++;
    }
    var expected = (idle * offeredLoad * dtMs) / 3600000;
    var attempts = Math.floor(expected);
    if (rnd() < expected - attempts) attempts++;

    for (var a = 0; a < attempts; a++) {
      for (var tries = 0; tries < 20; tries++) {
        var line = office.lines[Math.floor(rnd() * office.lines.length)];
        if (line.state === 'idle') { originate(office, line, null); break; }
      }
    }
  }

  function create(cfg, rnd) {
    var office = Fabric.build(cfg || XB.config, rnd);
    office.log = [];
    office.feed = [];
    office.rotation = 0;
    return office;
  }

  XB.Office = {
    create: create,
    originate: originate,
    step: step,
    advance: advance,
    generateTraffic: generateTraffic,
    clearCall: clearCall,
    census: Fabric.census
  };
})(window.XB = window.XB || {});
