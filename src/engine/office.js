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

  function originate(office, callingLine, calledStation, opts) {
    if (callingLine.state !== 'idle') return null;
    opts = opts || {};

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
      outgoingTrunkId: null,
      incomingTrunkId: null,
      senderId: null,
      incomingRegisterId: null,
      calledOffice: null,
      pulsing: null,
      lastHunt: null,
      translation: null,
      digits: '',
      outcome: null,
      log: []
    };

    // A call to a connecting office is decided here only so the demo can ask
    // for one; the marker does not learn of it until it reads the office code.
    if (opts.outgoing) {
      var offices = office.cfg.connectingOffices;
      call.kind = 'outgoing';
      call.calledOffice = opts.office ||
        offices[Math.floor((opts.rnd || Math.random)() * offices.length)];
    }

    callingLine.state = 'originating';
    callingLine.call = call.id;
    office.calls.push(call);
    office.stats.attempts++;
    office.stats.byKind[call.kind] = (office.stats.byKind[call.kind] || 0) + 1;

    log(office, call,
      'Receiver off hook at ' + callingLine.dn +
      ' — line relay operates, line link frame asks for a marker', 'origin');
    return call;
  }

  /*
   * A call arriving from a connecting office. It starts at the trunk, not at a
   * line: "An incoming call is the continuation and completion in a called
   * office of an outgoing call from a connecting office." (BSP 4.41)
   */
  function arrive(office, calledStation, pulsing, rnd) {
    rnd = rnd || Math.random;
    var call = {
      id: office.nextCallId++,
      kind: 'incoming',
      callingLineId: null,
      calledStation: calledStation,
      calledLineId: null,
      state: 'incoming-seize',
      stateSince: office.clock,
      nextAt: office.clock,
      markerId: null,
      dialingChannel: null,
      originatingChannel: null,
      terminatingChannel: null,
      intraofficeTrunkId: null,
      outgoingTrunkId: null,
      incomingTrunkId: null,
      senderId: null,
      incomingRegisterId: null,
      calledOffice: null,
      pulsing: pulsing || 'MF',
      lastHunt: null,
      translation: null,
      outcome: null,
      log: []
    };

    office.calls.push(call);
    office.stats.attempts++;
    office.stats.byKind.incoming = (office.stats.byKind.incoming || 0) + 1;

    var trunk = null;
    for (var i = 0; i < office.terminals.length; i++) {
      if (office.terminals[i].kind === 'incoming' && !office.terminals[i].state) {
        trunk = office.terminals[i];
        break;
      }
    }
    if (!trunk) {
      fail(office, call, 'All incoming trunks busy — the connecting office ' +
        'gets no answer', 'incoming-trunks-busy');
      return call;
    }
    trunk.state = Fabric.BUSY;
    trunk.call = call.id;
    call.incomingTrunkId = trunk.id;

    log(office, call, 'Seizure on ' + trunk.group + ' from a connecting office, ' +
      'calling ' + calledStation, 'origin');
    return call;
  }

  /* ------------------------------------------------------------------ *
   * The state machine
   * ------------------------------------------------------------------ */

  function advance(office, call, rnd) {
    var cfg = office.cfg;
    var T = cfg.timing;
    var callingLine = call.callingLineId === null ? null : office.lines[call.callingLineId];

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
        log(office, call, 'Subscriber dials ' +
          (call.kind === 'outgoing'
            ? call.calledOffice.code + '-' + call.calledStation
            : call.calledStation) +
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
      /*
       * "From the office code, the marker determines... that the call is to be
       * completed to a connecting office and requires a marker outgoing trunk
       * job, [and the] type of pulsing the office requires." (BSP 4.37)
       *
       * This is the fork in the road: the office code decides whether the call
       * stays in the building or needs an outgoing trunk and a sender.
       */
      case 'cm-working': {
        if (call.kind === 'outgoing') {
          log(office, call, 'Office code ' + call.calledOffice.code + ' is ' +
            call.calledOffice.name + ' — a connecting office, so this is an ' +
            'outgoing trunk job needing a ' + call.calledOffice.pulsing +
            ' sender', 'translate');
          setState(office, call, 'cm-outgoing', 60);
          break;
        }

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
       * Outgoing: BSP 4.36 to 4.40.
       *
       * The marker needs three things at once — a sender of the right pulsing
       * type, an outgoing trunk, and a channel from the calling line to that
       * trunk. It gets one recycle if the channel hunt fails, and a tone trunk
       * if the recycle fails too.
       */
      case 'cm-outgoing': {
        var dialingOut = call.dialingChannel;
        var reuseOut = dialingOut ? {
          llf: dialingOut.lineLink.llf,
          lineSwitch: dialingOut.lineLink.lineSwitch,
          channel: dialingOut.channel
        } : null;

        var sender = Fabric.seizeIdle(office.senders, call.calledOffice.pulsing);
        if (!sender) {
          releaseMarkerFor(office, call);
          fail(office, call, 'All ' + call.calledOffice.pulsing +
            ' outgoing senders busy', 'senders-busy');
          return;
        }

        var outHunt = Marker.huntWithRecycle(office, callingLine, function (t) {
          return t.kind === 'outgoing';
        }, office.rotation++, reuseOut);
        call.lastHunt = outHunt;

        if (!outHunt.found) {
          sender.state = Fabric.IDLE;
          releaseMarkerFor(office, call);
          routeToTone(office, call, callingLine,
            outHunt.failure === 'no-idle-terminal'
              ? 'All outgoing trunks to ' + call.calledOffice.name + ' busy'
              : 'No idle channel to an outgoing trunk, even after recycling',
            outHunt.failure === 'no-idle-terminal' ? 'outgoing-trunks-busy' : 'no-path-outgoing');
          return;
        }

        sender.state = Fabric.BUSY;
        sender.call = call.id;
        call.senderId = sender.id;
        log(office, call, sender.label + ' seized through the outgoing sender ' +
          'connector and given the called number; sender link joins it to ' +
          outHunt.found.terminal.group, 'marker');

        // The dialing connection goes back only once a channel is in hand, and
        // its line link may be reused (BSP 4.39).
        var reusedOut = reuseOut &&
          outHunt.found.path.channel === reuseOut.channel &&
          outHunt.found.path.lineLink.lineSwitch === reuseOut.lineSwitch;

        if (dialingOut) {
          Marker.releasePath(office, dialingOut);
          log(office, call, 'Dialing connection and originating register released' +
            (reusedOut ? ', its line link reused for the outgoing connection' : ''),
            'callback');
          call.dialingChannel = null;
        }

        call.originatingChannel = Marker.closePath(
          office, callingLine, outHunt.found.path, outHunt.found.terminal
        );
        outHunt.found.terminal.call = call.id;
        office.junctors[outHunt.found.path.junctorId].call = call.id;
        call.outgoingTrunkId = outHunt.found.terminal.id;

        log(office, call, 'Outgoing connection closed on channel ' +
          outHunt.found.path.channel + ' to ' + outHunt.found.terminal.group +
          (outHunt.recycled ? ' (after one recycle)' : ''), 'path');

        callingLine.state = 'talking';
        releaseMarkerFor(office, call);
        setState(office, call, 'outpulsing', office.cfg.timing.senderOutpulsing);
        break;
      }

      case 'outpulsing': {
        var snd = office.senders[call.senderId];
        if (snd) { snd.state = Fabric.IDLE; snd.call = null; }
        call.senderId = null;
        log(office, call, 'Sender has outpulsed ' + call.calledStation + ' to ' +
          call.calledOffice.name + ' and released itself and the sender link; ' +
          'the outgoing trunk holds supervision', 'answer');
        setState(office, call, 'talking',
          rand(rnd, office.cfg.timing.conversationMin, office.cfg.timing.conversationMax));
        break;
      }

      /*
       * Incoming: BSP 4.42 to 4.47. Note what this call does NOT need — no
       * originating register, no dialing connection, and only ONE channel.
       * The digits arrive from the connecting office, already dialled.
       */
      case 'incoming-seize': {
        var inReg = Fabric.seizeIdle(office.incomingRegisters, call.pulsing);
        if (!inReg) {
          releaseIncomingTrunk(office, call);
          fail(office, call, 'All ' + call.pulsing + ' incoming registers busy',
            'incoming-registers-busy');
          return;
        }
        inReg.state = Fabric.BUSY;
        inReg.call = call.id;
        call.incomingRegisterId = inReg.id;
        log(office, call, inReg.label + ' seized through an incoming register ' +
          'link; it records that the trunk is on TLF ' +
          office.terminals[call.incomingTrunkId].tlf, 'marker');
        setState(office, call, 'incoming-digits', office.cfg.timing.incomingPulsing);
        break;
      }

      case 'incoming-digits': {
        var icm = Marker.seizeMarker(office, 'completing');
        if (!icm) {
          office.stats.markerQueued++;
          call.nextAt = office.clock + 80;
          return;
        }
        Marker.holdMarker(office, icm, call.id, T.markerCompletingJob);
        call.markerId = icm.index;
        log(office, call, icm.id + ' seized through the incoming register ' +
          'marker connector — called digits and trunk link frame number passed over',
          'marker');
        setState(office, call, 'incoming-completing', T.numberGroupLookup);
        break;
      }

      case 'incoming-completing': {
        var inTrunk = office.terminals[call.incomingTrunkId];
        var tr = Marker.translate(office, call.calledStation);
        call.translation = tr;

        if (!tr.ok) {
          releaseIncomingRegister(office, call);
          releaseMarkerFor(office, call);
          releaseIncomingTrunk(office, call);
          fail(office, call, 'Vacant number — intercept', 'vacant');
          return;
        }

        var inCalled = office.lines[tr.lineId];
        log(office, call, 'Number group frame ' + tr.group + ' translates ' +
          call.calledStation + ' to ' + Fabric.len(inCalled), 'translate');

        if (inCalled.state !== 'idle') {
          releaseIncomingRegister(office, call);
          releaseMarkerFor(office, call);
          releaseIncomingTrunk(office, call);
          fail(office, call, 'Called line ' + inCalled.dn +
            ' is busy — busy signal set on the ringing selection switch',
            'called-busy');
          return;
        }

        // One channel, trunk to called line. No recycle is described here:
        // failing, the marker sets reorder and lets go (BSP 4.45).
        var inHunt = Marker.huntToTerminal(office, inCalled, inTrunk, office.rotation++);
        call.lastHunt = inHunt;

        if (!inHunt.found) {
          releaseIncomingRegister(office, call);
          releaseMarkerFor(office, call);
          releaseIncomingTrunk(office, call);
          fail(office, call, 'No idle channel from ' + inTrunk.group + ' to ' +
            inCalled.dn + ' — reorder set on the ringing selection switch',
            'no-path-incoming');
          return;
        }

        call.calledLineId = inCalled.id;
        call.terminatingChannel = Marker.closePath(office, inCalled, inHunt.found.path, inTrunk);
        inTrunk.call = call.id;
        office.junctors[inHunt.found.path.junctorId].call = call.id;

        log(office, call, 'Incoming connection closed on channel ' +
          inHunt.found.path.channel + ' from ' + inTrunk.group + ' to ' +
          inCalled.dn, 'path');

        inCalled.state = 'ringing';
        inCalled.call = call.id;
        releaseIncomingRegister(office, call);
        releaseMarkerFor(office, call);
        log(office, call, 'Marker, incoming register and register link all ' +
          'released. The trunk controls ringing from here.', 'marker');

        setState(office, call, 'ringing',
          rand(rnd, office.cfg.timing.answerDelayMin, office.cfg.timing.answerDelayMax));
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

        // The marker gets the trunk it picked, plus one recycle (BSP 4.29) --
        // not an exhaustive walk of every idle intraoffice trunk in the office.
        var attempts = Math.min(pool.length, 2);
        for (var i = 0; i < attempts && !choice; i++) {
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
          routeToTone(office, call, callingLine,
            'No idle channel through an intraoffice trunk to ' + called.dn +
            ', even after recycling', 'no-path-trunk');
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
        if (callingLine) callingLine.state = 'talking';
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

  function releaseIncomingTrunk(office, call) {
    if (call.incomingTrunkId === null || call.incomingTrunkId === undefined) return;
    var trunk = office.terminals[call.incomingTrunkId];
    if (trunk && trunk.call === call.id) { trunk.state = Fabric.IDLE; trunk.call = null; }
    call.incomingTrunkId = null;
  }

  function releaseIncomingRegister(office, call) {
    if (call.incomingRegisterId === null || call.incomingRegisterId === undefined) return;
    var reg = office.incomingRegisters[call.incomingRegisterId];
    if (reg && reg.call === call.id) { reg.state = Fabric.IDLE; reg.call = null; }
    call.incomingRegisterId = null;
  }

  /*
   * "the marker reroutes the call to a tone trunk" (BSP 4.29, 4.39). A tone
   * trunk is a real outlet on a trunk link frame and needs a real channel of
   * its own, so routing to tone is itself something that can fail.
   */
  function routeToTone(office, call, line, reason, key) {
    var hunt = Marker.huntToGroup(office, line, function (t) {
      return t.kind === 'tone';
    }, office.rotation++);

    if (hunt.found) {
      call.toneChannel = Marker.closePath(office, line, hunt.found.path, hunt.found.terminal);
      hunt.found.terminal.call = call.id;
      log(office, call, reason + ' — rerouted to ' + hunt.found.terminal.group +
        ' for overflow tone', 'blocked');
    } else {
      log(office, call, reason + ' — and no tone trunk reachable either', 'blocked');
    }
    fail(office, call, reason, key);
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
    Marker.releasePath(office, call.toneChannel);
    call.dialingChannel = call.originatingChannel = call.terminatingChannel = null;
    call.toneChannel = null;

    if (call.senderId !== null && call.senderId !== undefined) {
      var snd = office.senders[call.senderId];
      if (snd && snd.call === call.id) { snd.state = Fabric.IDLE; snd.call = null; }
      call.senderId = null;
    }
    releaseIncomingRegister(office, call);
    releaseIncomingTrunk(office, call);
    if (call.outgoingTrunkId !== null && call.outgoingTrunkId !== undefined) {
      var og = office.terminals[call.outgoingTrunkId];
      if (og && og.call === call.id) { og.state = Fabric.IDLE; og.call = null; }
      call.outgoingTrunkId = null;
    }

    var calling = call.callingLineId === null ? null : office.lines[call.callingLineId];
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
   * Background traffic. offeredLoad is calls per line per hour: 1 is a quiet
   * evening, 2.5 the busy hour this office is engineered for, 10 is a day
   * nobody wants.
   *
   * Three kinds of call, because the office carries three kinds. Customers
   * originate intraoffice and outgoing calls; incoming calls arrive from the
   * connecting offices on their own, whatever this office's customers are
   * doing.
   */
  function generateTraffic(office, dtMs, offeredLoad, rnd) {
    rnd = rnd || Math.random;
    var cfg = office.cfg;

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
        if (line.state !== 'idle') continue;
        var outgoing = rnd() < cfg.outgoingShare;
        originate(office, line, null, { outgoing: outgoing, rnd: rnd });
        break;
      }
    }

    // Incoming arrivals are proportional to the office's own traffic but do
    // not consume a calling line here -- they start at a trunk.
    var inExpected = (office.lines.length * offeredLoad * cfg.incomingShare * dtMs) / 3600000;
    var inAttempts = Math.floor(inExpected);
    if (rnd() < inExpected - inAttempts) inAttempts++;

    for (var b = 0; b < inAttempts; b++) {
      var target = office.lines[Math.floor(rnd() * office.lines.length)];
      var pulsing = cfg.incomingRegisters[Math.floor(rnd() * cfg.incomingRegisters.length)].type;
      arrive(office, target.station, pulsing, rnd);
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
    arrive: arrive,
    step: step,
    advance: advance,
    generateTraffic: generateTraffic,
    clearCall: clearCall,
    census: Fabric.census
  };
})(window.XB = window.XB || {});
