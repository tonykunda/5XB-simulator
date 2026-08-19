/*
 * No. 5 Crossbar — the marker.
 *
 * The marker is the reason crossbar beat step-by-step. A step office walks the
 * dialled digits straight into the mechanism, committing to each link before it
 * knows whether the next one is free; if it walks into a dead end, the call
 * fails even though a perfectly good path existed one selector over.
 *
 * The marker does the opposite. It looks at EVERY candidate path at once --
 * line link, junctor, and trunk link tested together, in parallel, by relay
 * logic -- and only then closes one. This is conditional selection, and this
 * file is where it lives.
 *
 * The marker is also the most expensive thing in the office, so it is shared:
 * a handful of them serve twenty thousand numbers. A marker is seized, works
 * for well under a second, and drops out. Nothing about a marker stays with a
 * call once the path is closed. The crosspoints hold themselves.
 */
(function (XB) {
  'use strict';

  var Fabric = XB.Fabric;

  /* ------------------------------------------------------------------ *
   * The path hunt
   * ------------------------------------------------------------------ */

  /*
   * Enumerate every path from a line to one terminal, marking each link idle
   * or busy. The UI draws this whole set -- that picture, all candidates lit
   * at once with the busy ones dropping out, IS conditional selection, and it
   * is the thing worth showing.
   *
   * Candidate count per terminal:
   *   10 channels x 5 junctors in the group x 2 trunk link appearances = 100
   */
  function enumeratePaths(office, line, terminal, exemptLineLink) {
    var cfg = office.cfg;
    var candidates = [];

    for (var channel = 0; channel < cfg.derived.channels; channel++) {
      // Link 1 -- the line link. The line's switch is fixed; the level is the
      // marker's choice, and the level IS the channel.
      var lineLinkIdle = Fabric.isLineLinkIdle(
        office, line.llf, line.lineSwitch, channel, exemptLineLink
      );

      // Link 2 -- the junctor. Pre-wired: only junctors that leave this line
      // link frame on this channel and land on the right trunk link frame are
      // even in the running.
      var junctorChoices = [];
      for (var j = 0; j < office.junctors.length; j++) {
        var junctor = office.junctors[j];
        if (junctor.llf !== line.llf) continue;
        if (junctor.channel !== channel) continue;
        if (junctor.tlf !== terminal.tlf) continue;
        junctorChoices.push(junctor);
      }

      // Link 3 -- the trunk link. Two verticals on the terminal's trunk
      // switch reach this channel's junctor switch: appearances A and B.
      var trunkLinkChoices = Fabric.trunkLinksForChannel(cfg, channel);

      for (var a = 0; a < junctorChoices.length; a++) {
        for (var b = 0; b < trunkLinkChoices.length; b++) {
          var jn = junctorChoices[a];
          var tlVertical = trunkLinkChoices[b];
          var trunkLinkIdle = Fabric.isTrunkLinkIdle(
            office, terminal.tlf, terminal.trunkSwitch, tlVertical
          );
          var junctorIdle = !jn.state;

          candidates.push({
            channel: channel,
            lineLink: {
              llf: line.llf, lineSwitch: line.lineSwitch, level: channel,
              idle: lineLinkIdle
            },
            junctor: { id: jn.id, idle: junctorIdle },
            trunkLink: {
              tlf: terminal.tlf, trunkSwitch: terminal.trunkSwitch,
              vertical: tlVertical, appearance: b === 0 ? 'A' : 'B',
              idle: trunkLinkIdle
            },
            terminalId: terminal.id,
            usable: lineLinkIdle && junctorIdle && trunkLinkIdle
          });
        }
      }
    }
    return candidates;
  }

  /*
   * Choose among the usable candidates.
   *
   * Real markers hunted in a fixed preference order but staggered where they
   * started, so load spread across the channels instead of piling onto
   * channel 0 and wearing out one set of crosspoints. We rotate the start the
   * same way.
   */
  function selectPath(candidates, rotation, preferLineLink) {
    var usable = candidates.filter(function (c) { return c.usable; });
    if (!usable.length) return null;

    var channels = XB.config.derived.channels;
    var start = rotation % channels;

    /*
     * `preferLineLink` puts the line link the call is already holding at the
     * front of the preference order. This is the reuse the Ed Bulletin
     * describes -- "the line link portion of the dialing channel may be reused
     * as part of the originating channel" -- and it is the reason the
     * originating register stores that line link and hands it back.
     *
     * The bulletin says "may", not "will", so treating it as a preference is
     * our reading; see README. Without it the behaviour is unreachable, since
     * the rotating preference order would only land on the same line link by
     * coincidence.
     */
    function reuses(c) {
      return preferLineLink &&
        c.lineLink.lineSwitch === preferLineLink.lineSwitch &&
        c.lineLink.level === preferLineLink.level ? 0 : 1;
    }

    usable.sort(function (x, y) {
      var xr = reuses(x), yr = reuses(y);
      if (xr !== yr) return xr - yr;
      var xc = (x.channel - start + channels) % channels;
      var yc = (y.channel - start + channels) % channels;
      if (xc !== yc) return xc - yc;
      if (x.junctor.id !== y.junctor.id) return x.junctor.id - y.junctor.id;
      return x.trunkLink.vertical - y.trunkLink.vertical;
    });
    return usable[0];
  }

  /*
   * Hunt from a line to a whole group of terminals -- "any idle originating
   * register", "any idle intraoffice trunk", "any trunk in the Philadelphia
   * group".
   *
   * The trunk and the path are chosen together, not one then the other. A
   * terminal that is idle but unreachable is no good to anybody, and the
   * marker knows that before it commits to either.
   */
  function huntToGroup(office, line, filter, rotation, exemptLineLink) {
    var pool = office.terminals.filter(function (t) {
      return !t.state && filter(t);
    });

    var result = {
      found: null,
      terminalsTried: 0,
      terminalsIdle: pool.length,
      candidates: [],
      failure: null
    };

    if (!pool.length) {
      result.failure = 'no-idle-terminal';
      return result;
    }

    // Stagger which terminal we look at first, same reasoning as the channels.
    var offset = rotation % pool.length;
    for (var i = 0; i < pool.length; i++) {
      var terminal = pool[(i + offset) % pool.length];
      var candidates = enumeratePaths(office, line, terminal, exemptLineLink);
      result.terminalsTried++;

      var chosen = selectPath(candidates, rotation);
      if (chosen) {
        result.found = { terminal: terminal, path: chosen };
        result.candidates = candidates;
        return result;
      }
      // Keep the first terminal's candidate set for display, so a blocked
      // call can still show what the marker was looking at.
      if (!result.candidates.length) result.candidates = candidates;
    }

    result.failure = 'no-idle-path';
    return result;
  }

  /* Hunt from a line to one specific terminal -- a called line's own path. */
  function huntToTerminal(office, line, terminal, rotation, exemptLineLink) {
    var candidates = enumeratePaths(office, line, terminal, exemptLineLink);
    var chosen = selectPath(candidates, rotation, exemptLineLink);
    return {
      found: chosen ? { terminal: terminal, path: chosen } : null,
      candidates: candidates,
      terminalsTried: 1,
      terminalsIdle: terminal.state ? 0 : 1,
      failure: chosen ? null : (terminal.state ? 'terminal-busy' : 'no-idle-path')
    };
  }

  /* ------------------------------------------------------------------ *
   * Closing and releasing a path
   * ------------------------------------------------------------------ */

  /*
   * Close the crosspoints. Each of the four switches gets a select magnet
   * operated, then the hold magnet on the chosen vertical, then the select
   * magnet releases and the bar springs back -- free for the next call while
   * this one stays held.
   *
   * The returned record is what the call carries around: it is exactly what
   * has to be handed back when the call ends.
   */
  function closePath(office, line, path, terminal) {
    Fabric.holdLineLink(office, path.lineLink.llf, path.lineLink.lineSwitch, path.lineLink.level);
    Fabric.holdTrunkLink(office, path.trunkLink.tlf, path.trunkLink.trunkSwitch, path.trunkLink.vertical);
    office.junctors[path.junctor.id].state = Fabric.BUSY;
    terminal.state = Fabric.BUSY;

    return {
      lineId: line.id,
      terminalId: terminal.id,
      channel: path.channel,
      lineLink: path.lineLink,
      junctorId: path.junctor.id,
      trunkLink: path.trunkLink,
      crosspoints: crosspointsFor(office, line, path, terminal)
    };
  }

  function releasePath(office, held) {
    if (!held) return;
    Fabric.releaseLineLink(office, held.lineLink.llf, held.lineLink.lineSwitch, held.lineLink.level);
    Fabric.releaseTrunkLink(office, held.trunkLink.tlf, held.trunkLink.trunkSwitch, held.trunkLink.vertical);
    var junctor = office.junctors[held.junctorId];
    if (junctor) { junctor.state = Fabric.IDLE; junctor.call = null; }
    var terminal = office.terminals[held.terminalId];
    if (terminal) { terminal.state = Fabric.IDLE; terminal.call = null; }
  }

  /*
   * The four crosspoints a path actually closes, in the order the marker
   * operates them. Each one names the select bar that tilts the finger and the
   * vertical whose hold magnet traps it.
   */
  function crosspointsFor(office, line, path, terminal) {
    var junctor = office.junctors[path.junctor.id];
    return [
      {
        stage: 'line switch',
        frame: 'LLF ' + line.llf,
        sw: line.lineSwitch,
        level: path.lineLink.level,
        vertical: line.vertical,
        selectBar: Math.floor(path.lineLink.level / 2),
        selectDirection: path.lineLink.level % 2 ? 'down' : 'up'
      },
      {
        stage: 'junctor switch',
        frame: 'LLF ' + line.llf,
        sw: junctor.llfJunctorSwitch,
        level: path.lineLink.level,
        vertical: junctor.llfVertical,
        selectBar: Math.floor(path.lineLink.level / 2),
        selectDirection: path.lineLink.level % 2 ? 'down' : 'up'
      },
      {
        stage: 'junctor switch',
        frame: 'TLF ' + terminal.tlf,
        sw: junctor.tlfJunctorSwitch,
        level: terminal.trunkSwitch,
        vertical: junctor.tlfVertical,
        selectBar: Math.floor(terminal.trunkSwitch / 2),
        selectDirection: terminal.trunkSwitch % 2 ? 'down' : 'up'
      },
      {
        stage: 'trunk switch',
        frame: 'TLF ' + terminal.tlf,
        sw: terminal.trunkSwitch,
        level: terminal.level,
        vertical: path.trunkLink.vertical,
        selectBar: Math.floor(terminal.level / 2),
        selectDirection: terminal.level % 2 ? 'down' : 'up'
      }
    ];
  }

  /* ------------------------------------------------------------------ *
   * Number group translation
   * ------------------------------------------------------------------ */

  /*
   * The number group frame. A directory number goes in, a line equipment
   * location comes out. In the real office this is not software and not even
   * logic -- it is a field of cross-connections, one per thousand numbers,
   * that an installer wired by hand. Moving a subscriber's number to a
   * different pair of terminals meant physically moving a wire.
   */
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
        vertical: line.vertical,
        bay: line.bay
      },
      cos: line.cos
    };
  }

  /* ------------------------------------------------------------------ *
   * Marker seizure
   * ------------------------------------------------------------------ */

  function seizeMarker(office, kind) {
    var i, m;
    // A marker of the right specialty first.
    for (i = 0; i < office.markers.length; i++) {
      m = office.markers[i];
      if (!m.state && m.kind === kind) return m;
    }
    // Combined markers will take any job.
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
    enumeratePaths: enumeratePaths,
    selectPath: selectPath,
    huntToGroup: huntToGroup,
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
