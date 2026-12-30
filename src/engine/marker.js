/*
 * No. 5 Crossbar — the marker.
 *
 * A step-by-step office walks the dialled digits straight into the mechanism,
 * committing to each link before it knows whether the next one is free. Walk
 * into a dead end and the call fails, even though a perfectly good path
 * existed one selector over.
 *
 * The marker does the opposite, and the BSP says exactly how:
 *
 *   "An idle channel is selected by testing the 10 channels at the same
 *    time... Additional tests are required if an idle channel is not found
 *    when the first 10 channels are tested."                      (BSP 2.34)
 *
 * Ten at a time, in parallel, by relay logic — and because a channel is a
 * whole path, testing a channel tests its line link, its junctor and its
 * trunk link together. That is conditional selection.
 */
(function (XB) {
  'use strict';

  var Fabric = XB.Fabric;

  /* ------------------------------------------------------------------ *
   * The path hunt
   * ------------------------------------------------------------------ */

  /*
   * Every channel between a line and one outlet, each marked idle or busy.
   *
   * A channel IS a junctor: its junctor switch number is the channel number,
   * which names the line link on the calling line's line switch and the trunk
   * link on the outlet's trunk switch. Nothing else is left to choose — which
   * is why this returns one entry per junctor in the group, not a product of
   * independent choices.
   */
  function enumerateChannels(office, line, terminal, exemptLineLink) {
    var group = office.junctorGroups[line.llf + ':' + terminal.tlf] || [];
    var channels = [];

    for (var i = 0; i < group.length; i++) {
      var junctor = group[i];
      var c = junctor.channel;

      // Link 1 — the line link: horizontal c of this line's line switch.
      var lineLinkIdle = Fabric.isLineLinkIdle(
        office, line.llf, line.lineSwitch, c, exemptLineLink
      );
      // Link 2 — the junctor itself.
      var junctorIdle = !junctor.state;
      // Link 3 — the trunk link: vertical c of the outlet's trunk switch, in
      // the same half the junctor landed on. Left connects only to left.
      var trunkLinkIdle = Fabric.isTrunkLinkIdle(
        office, terminal.tlf, terminal.trunkSwitch, c, junctor.half
      );

      channels.push({
        channel: c,
        junctorId: junctor.id,
        half: junctor.half,
        lineLink: {
          llf: line.llf, lineSwitch: line.lineSwitch, channel: c,
          idle: lineLinkIdle
        },
        junctor: { id: junctor.id, idle: junctorIdle },
        trunkLink: {
          tlf: terminal.tlf, trunkSwitch: terminal.trunkSwitch,
          channel: c, half: junctor.half,
          idle: trunkLinkIdle
        },
        terminalId: terminal.id,
        idle: lineLinkIdle && junctorIdle && trunkLinkIdle
      });
    }
    return channels;
  }

  /*
   * Choose a channel, ten at a time.
   *
   * The marker tests a batch of ten simultaneously; if none of those ten is
   * idle it tests the next ten. We report how many rounds it took, because
   * that is the difference between a quiet office and a loaded one and it is
   * visible nowhere else.
   */
  function selectChannel(office, channels, rotation) {
    var perTest = office.cfg.derived.channelsPerTest;
    var order = channels.slice();

    // The preference chain is fixed but the point of entry rotates, so load
    // spreads instead of piling onto channel 0 (BSP 4.187).
    var start = rotation % (order.length || 1);
    order = order.slice(start).concat(order.slice(0, start));

    for (var round = 0; round * perTest < order.length; round++) {
      var batch = order.slice(round * perTest, (round + 1) * perTest);
      for (var i = 0; i < batch.length; i++) {
        if (batch[i].idle) {
          return { chosen: batch[i], rounds: round + 1, tested: round * perTest + batch.length };
        }
      }
    }
    return { chosen: null, rounds: Math.ceil(order.length / perTest), tested: order.length };
  }

  /*
   * Hunt from a line to a group of outlets — any idle originating register,
   * any idle intraoffice trunk.
   *
   * "the marker seizes a trunk link frame on which there is at least one idle
   * circuit" (BSP 4.191), and it takes the frames in numerical order from a
   * frame memory circuit rather than rotating them (BSP 4.192). So the frame
   * is chosen first, and the channel hunt happens within it.
   */
  function huntToGroup(office, line, filter, rotation, exemptLineLink) {
    var cfg = office.cfg;
    var result = {
      found: null, channels: [], rounds: 0, tested: 0,
      framesTried: 0, terminalsIdle: 0, failure: null
    };

    var pool = office.terminals.filter(function (t) { return !t.state && filter(t); });
    result.terminalsIdle = pool.length;
    if (!pool.length) { result.failure = 'no-idle-terminal'; return result; }

    // Frames in ascending order, starting above the last frame used.
    var frames = [];
    for (var n = 0; n < cfg.trunkLinkFrames; n++) {
      frames.push((office.frameMemory + 1 + n) % cfg.trunkLinkFrames);
    }

    for (var fi = 0; fi < frames.length; fi++) {
      var frame = frames[fi];
      var onFrame = pool.filter(function (t) { return t.tlf === frame; });
      if (!onFrame.length) continue;
      result.framesTried++;

      // Rotating preference picks which idle circuit on the frame (BSP 4.191).
      var offset = rotation % onFrame.length;
      for (var i = 0; i < onFrame.length; i++) {
        var terminal = onFrame[(i + offset) % onFrame.length];
        var channels = enumerateChannels(office, line, terminal, exemptLineLink);
        var pick = selectChannel(office, channels, rotation);

        if (pick.chosen) {
          office.frameMemory = frame;
          result.found = { terminal: terminal, path: pick.chosen };
          result.channels = channels;
          result.rounds = pick.rounds;
          result.tested = pick.tested;
          return result;
        }
        if (!result.channels.length) {
          result.channels = channels;
          result.rounds = pick.rounds;
          result.tested = pick.tested;
        }
      }
    }

    result.failure = 'no-idle-path';
    return result;
  }

  /*
   * Hunt with one recycle, which is what the marker actually does:
   *
   *   "If there is no idle channel available, the marker recycles by releasing
   *    the intraoffice trunk it was holding and selecting another one (usually
   *    on another frame). If there is no idle channel on this recycle, the
   *    marker reroutes the call to a tone trunk."              (BSP 4.29)
   *
   * So it gets two attempts at an outlet, not an exhaustive search of every
   * idle circuit in the office. The second attempt deliberately prefers a
   * different trunk link frame, because a frame whose channels are congested
   * for one outlet is likely congested for its neighbours too.
   */
  function huntWithRecycle(office, line, filter, rotation, exemptLineLink) {
    var first = huntToGroup(office, line, filter, rotation, exemptLineLink);
    if (first.found || first.failure === 'no-idle-terminal') {
      first.recycled = false;
      return first;
    }

    var blockedFrame = first.channels.length
      ? office.terminals[first.channels[0].terminalId].tlf : -1;

    var second = huntToGroup(office, line, function (t) {
      return filter(t) && t.tlf !== blockedFrame;
    }, rotation + 1, exemptLineLink);

    if (!second.found && second.failure === 'no-idle-terminal') {
      // Nothing on another frame; give the same frame one more go.
      second = huntToGroup(office, line, filter, rotation + 1, exemptLineLink);
    }
    second.recycled = true;
    if (!second.channels.length) second.channels = first.channels;
    return second;
  }

  /* Hunt from a line to one named outlet — a called line's own path. */
  function huntToTerminal(office, line, terminal, rotation, exemptLineLink) {
    var channels = enumerateChannels(office, line, terminal, exemptLineLink);
    var pick = selectChannel(office, channels, rotation);
    return {
      found: pick.chosen ? { terminal: terminal, path: pick.chosen } : null,
      channels: channels,
      rounds: pick.rounds,
      tested: pick.tested,
      framesTried: 1,
      terminalsIdle: terminal.state ? 0 : 1,
      failure: pick.chosen ? null : (terminal.state ? 'terminal-busy' : 'no-idle-path')
    };
  }

  /* ------------------------------------------------------------------ *
   * Closing and releasing a channel
   * ------------------------------------------------------------------ */

  /*
   * Close the crosspoints. On each switch a select magnet operates, then the
   * hold magnet on the chosen vertical, then the select magnet releases and
   * the bar springs back — free for the next call while this one stays held.
   */
  function closePath(office, line, path, terminal) {
    Fabric.holdLineLink(office, path.lineLink.llf, path.lineLink.lineSwitch, path.channel);
    Fabric.holdTrunkLink(office, path.trunkLink.tlf, path.trunkLink.trunkSwitch,
                         path.channel, path.half);
    office.junctors[path.junctorId].state = Fabric.BUSY;
    terminal.state = Fabric.BUSY;

    return {
      lineId: line.id,
      terminalId: terminal.id,
      channel: path.channel,
      half: path.half,
      lineLink: path.lineLink,
      junctorId: path.junctorId,
      trunkLink: path.trunkLink,
      crosspoints: crosspointsFor(office, line, path, terminal)
    };
  }

  function releasePath(office, held) {
    if (!held) return;
    Fabric.releaseLineLink(office, held.lineLink.llf, held.lineLink.lineSwitch, held.channel);
    Fabric.releaseTrunkLink(office, held.trunkLink.tlf, held.trunkLink.trunkSwitch,
                            held.channel, held.half);
    var junctor = office.junctors[held.junctorId];
    if (junctor) { junctor.state = Fabric.IDLE; junctor.call = null; }
    var terminal = office.terminals[held.terminalId];
    if (terminal) { terminal.state = Fabric.IDLE; terminal.call = null; }
  }

  /*
   * The four crosspoints a channel closes, in the order the marker operates
   * them, each naming the select bar that tilts the finger and the vertical
   * whose hold magnet traps it.
   */
  function crosspointsFor(office, line, path, terminal) {
    var junctor = office.junctors[path.junctorId];
    function bar(h) { return { selectBar: Math.floor(h / 2), selectDirection: h % 2 ? 'down' : 'up' }; }

    return [
      Object.assign({
        stage: 'line switch', frame: 'LLF ' + line.llf,
        sw: line.lineSwitch, horizontal: path.channel, vertical: line.vertical
      }, bar(path.channel)),
      Object.assign({
        stage: 'junctor switch', frame: 'LLF ' + line.llf,
        sw: junctor.llfJunctorSwitch, horizontal: line.lineSwitch, vertical: junctor.llfVertical
      }, bar(line.lineSwitch)),
      Object.assign({
        stage: 'junctor switch', frame: 'TLF ' + terminal.tlf,
        sw: junctor.tlfJunctorSwitch, horizontal: junctor.tlfHorizontal,
        vertical: terminal.trunkSwitch
      }, bar(junctor.tlfHorizontal)),
      Object.assign({
        stage: 'trunk switch', frame: 'TLF ' + terminal.tlf,
        sw: terminal.trunkSwitch, horizontal: terminal.level, vertical: path.channel
      }, bar(terminal.level))
    ];
  }

  /* ------------------------------------------------------------------ *
   * Number group translation
   * ------------------------------------------------------------------ */

  function translate(office, station) {
    var group = Math.floor(station / office.cfg.numberGroupSize);
    var table = office.numberGroups[group];
    if (!table) return { ok: false, reason: 'no-number-group', group: group };
    var lineId = table[station];
    if (lineId === undefined) return { ok: false, reason: 'vacant', group: group };

    var line = office.lines[lineId];
    return {
      ok: true,
      group: group,
      lineId: lineId,
      len: {
        llf: line.llf,
        lineSwitch: line.lineSwitch,
        verticalGroup: line.verticalGroup,
        verticalFile: line.verticalFile
      },
      cos: line.cos
    };
  }

  /* ------------------------------------------------------------------ *
   * Marker seizure
   * ------------------------------------------------------------------ */

  function seizeMarker(office, kind) {
    var i, m;
    for (i = 0; i < office.markers.length; i++) {
      m = office.markers[i];
      if (!m.state && m.kind === kind) return m;
    }
    for (i = 0; i < office.markers.length; i++) {
      m = office.markers[i];
      if (!m.state && m.kind === 'combined') return m;
    }
    return null;
  }

  function holdMarker(office, marker, job, durationMs) {
    marker.state = Fabric.BUSY;
    marker.job = job;
    marker.busyUntil = office.clock + durationMs;
    marker.seizures++;
    marker.totalHoldMs += durationMs;
  }

  function releaseMarker(marker) {
    marker.state = Fabric.IDLE;
    marker.job = null;
    marker.busyUntil = 0;
  }

  XB.Marker = {
    enumerateChannels: enumerateChannels,
    selectChannel: selectChannel,
    huntToGroup: huntToGroup,
    huntWithRecycle: huntWithRecycle,
    huntToTerminal: huntToTerminal,
    closePath: closePath,
    releasePath: releasePath,
    crosspointsFor: crosspointsFor,
    translate: translate,
    seizeMarker: seizeMarker,
    holdMarker: holdMarker,
    releaseMarker: releaseMarker
  };
})(window.XB = window.XB || {});
