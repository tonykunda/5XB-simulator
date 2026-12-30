/*
 * No. 5 Crossbar — the switching fabric.
 *
 * Built to BSP 958-110-100 Issue 3. The thing worth understanding before
 * reading any of this is what the BSP calls a CHANNEL:
 *
 *   "THE CHANNEL NUMBER ALWAYS CORRESPONDS TO THE LINE SWITCH HORIZONTAL
 *    NUMBER OF THE LINE LINK, THE TRUNK SWITCH VERTICAL NUMBER OF THE TRUNK
 *    LINK, AND THE JUNCTOR SWITCH NUMBER."                        (Fig. 12)
 *
 * One number names all three links at once. Pick a junctor and you have not
 * merely chosen the middle link — you have chosen the whole path, because the
 * line link and the trunk link that go with it are already wired. A channel is
 * a junctor, seen end to end.
 *
 *   line -[line switch]- LINE LINK -[junctor switch]- JUNCTOR
 *        -[junctor switch]- TRUNK LINK -[trunk switch]- trunk
 *        \______ line link frame ______/ \______ trunk link frame ______/
 */
(function (XB) {
  'use strict';

  var IDLE = 0;
  var BUSY = 1;

  /* ------------------------------------------------------------------ *
   * Line equipment
   * ------------------------------------------------------------------ */

  function pickClassOfService(cfg, rnd) {
    var total = 0, i;
    for (i = 0; i < cfg.classesOfService.length; i++) {
      total += cfg.classesOfService[i].weight;
    }
    var roll = rnd() * total;
    for (i = 0; i < cfg.classesOfService.length; i++) {
      roll -= cfg.classesOfService[i].weight;
      if (roll <= 0) return cfg.classesOfService[i].code;
    }
    return cfg.classesOfService[0].code;
  }

  /*
   * A line's equipment location is its vertical group, vertical file and
   * horizontal group (BSP 4.188). The horizontal group is the level, which is
   * also the line switch; vertical group and file together pick one of the
   * thirty verticals on that line switch.
   *
   * Vertical file 0 of vertical group 02 is reserved on every level for
   * no-test access to busy lines, which is why a 300-vertical frame serves
   * 290 customers.
   */
  function buildLines(office, cfg, rnd) {
    var lines = [];
    var station = cfg.firstStationNumber;

    for (var f = 0; f < cfg.lineLinkFrames; f++) {
      for (var vg = 0; vg < cfg.verticalGroupsPerLLF; vg++) {
        for (var vf = 0; vf < cfg.verticalFilesPerGroup; vf++) {
          if (vg === cfg.noTestVerticalGroup && vf === cfg.noTestVerticalFile) {
            continue;   // the ten no-test verticals, one on each level
          }
          for (var hg = 0; hg < cfg.lineSwitchesPerLLF; hg++) {
            lines.push({
              id: lines.length,
              llf: f,
              lineSwitch: hg,                       // horizontal group = level
              verticalGroup: vg,
              verticalFile: vf,
              vertical: vg * cfg.verticalFilesPerGroup + vf,
              dn: cfg.officeCode + '-' + station,
              station: station,
              cos: pickClassOfService(cfg, rnd),
              state: 'idle',
              call: null
            });
            station++;
          }
        }
      }
    }
    return lines;
  }

  function len(line) {
    return 'LLF ' + line.llf +
      ' VG' + String(line.verticalGroup).padStart(2, '0') +
      ' VF' + line.verticalFile +
      ' HG' + line.lineSwitch;
  }

  /* ------------------------------------------------------------------ *
   * Junctor grouping
   * ------------------------------------------------------------------ */

  /*
   * "The 100 junctors from each line link frame are divided into approximately
   * equal groups, with one group from each line link frame going to each trunk
   * link frame." (BSP 2.20) With two trunk link frames that is fifty each,
   * which is Fig. 6 exactly.
   *
   * "The ten or more junctors in a group ... are distributed over the ten
   * junctor switches of both frames, THE JUNCTOR SWITCH NUMBER BEING THE SAME
   * ON BOTH ENDS for each junctor." (BSP 2.33) That is what makes the channel
   * number mean anything: it survives the trip across the office.
   *
   * At the trunk link frame end a junctor lands on a horizontal of a junctor
   * switch, in the left or the right half of the split multiple — and that
   * half decides which trunk link it can use, because left only ever connects
   * to left (BSP 2.27).
   */
  function buildJunctors(office, cfg) {
    var d = cfg.derived;
    var junctors = [];
    var tlfHorizontal = [];
    for (var t = 0; t < cfg.trunkLinkFrames; t++) {
      tlfHorizontal.push(new Array(cfg.junctorSwitchesPerTLF).fill(0));
    }

    var perSwitchPerGroup = d.junctorsPerGroupPerSwitch;   // 5

    for (var f = 0; f < cfg.lineLinkFrames; f++) {
      for (var js = 0; js < cfg.junctorSwitchesPerLLF; js++) {
        for (var v = 0; v < cfg.junctorsPerJunctorSwitch; v++) {
          // The ten verticals of this junctor switch are dealt out to the
          // trunk link frames in equal blocks.
          var tlf = Math.floor(v / perSwitchPerGroup);
          if (tlf >= cfg.trunkLinkFrames) tlf = cfg.trunkLinkFrames - 1;

          // Fill the trunk link frame junctor switch's horizontals in order:
          // the first ten are the left half, the next ten the right half.
          var h = tlfHorizontal[tlf][js]++;
          var half = h < cfg.junctorsPerTLFJunctorSwitch / 2 ? 0 : 1;  // 0 left, 1 right

          junctors.push({
            id: junctors.length,
            llf: f,
            llfJunctorSwitch: js,
            llfVertical: v,
            tlf: tlf,
            tlfJunctorSwitch: js,     // same number at both ends (BSP 2.33)
            tlfHorizontal: h,
            half: half,
            channel: js,              // the channel number
            state: IDLE,
            call: null
          });
        }
      }
    }
    return junctors;
  }

  /* ------------------------------------------------------------------ *
   * Trunk link frame outlets
   * ------------------------------------------------------------------ */

  /*
   * "Trunks and originating registers are connected to the trunk switches"
   * (BSP 2.25), sixteen to a switch across eight horizontals, two 3-wire
   * circuits per 6-wire level at appearances A and B (BSP 2.30).
   *
   * Registers sit on trunk block 0 and there are at most ten to a frame
   * (BSP 4.191) — a register is held only while someone dials, so a handful
   * serves a whole frame.
   */
  function buildTerminals(office, cfg) {
    var terminals = [];
    var slots = [];
    var t, sw, lv, ap;

    /*
     * Outlets are handed out striped ACROSS the trunk switches rather than
     * filling one switch at a time, so each trunk group spreads over all ten.
     *
     * This is ordinary trunk frame engineering and it matters here: a trunk
     * switch has 16 trunks but only 20 trunk links, so a switch packed with
     * one busy group runs its own trunk links down and starts blocking paths
     * to its remaining idle trunks. Spreading the group keeps any one switch
     * from carrying the whole of a busy hour.
     */
    for (t = 0; t < cfg.trunkLinkFrames; t++) {
      for (lv = 0; lv < cfg.trunkLevelsPerTrunkSwitch; lv++) {
        for (ap = 0; ap < cfg.appearancesPerTrunkLevel; ap++) {
          for (sw = 0; sw < cfg.trunkSwitchesPerTLF; sw++) {
            slots.push({ tlf: t, trunkSwitch: sw, level: lv, appearance: ap });
          }
        }
      }
    }

    // Registers first, so they land on the low trunk switches of each frame.
    var byFrame = [];
    for (t = 0; t < cfg.trunkLinkFrames; t++) {
      byFrame.push(slots.filter(function (s) { return s.tlf === t; }));
    }
    var cursor = byFrame.map(function () { return 0; });

    function take(frame, kind, group) {
      // Prefer the frame asked for, but fall back to whichever still has
      // outlets: strict alternation can overfill one frame and strand the
      // last few circuits on the other.
      if (cursor[frame] >= byFrame[frame].length) {
        frame = -1;
        for (var f = 0; f < byFrame.length; f++) {
          if (cursor[f] < byFrame[f].length) {
            if (frame < 0 || (byFrame[f].length - cursor[f]) > (byFrame[frame].length - cursor[frame])) {
              frame = f;
            }
          }
        }
        if (frame < 0) return null;
      }
      var s = byFrame[frame][cursor[frame]++];
      var term = {
        id: terminals.length,
        kind: kind,
        group: group || null,
        tlf: s.tlf,
        trunkSwitch: s.trunkSwitch,
        level: s.level,
        appearance: s.appearance === 0 ? 'A' : 'B',
        mate: null,
        state: IDLE,
        call: null
      };
      terminals.push(term);
      return term;
    }

    var i, frame;
    for (frame = 0; frame < cfg.trunkLinkFrames; frame++) {
      for (i = 0; i < cfg.terminals.originatingRegistersPerFrame; i++) {
        take(frame, 'register', 'OR ' + frame + '-' + i);
      }
    }

    // Intraoffice trunks take two outlets apiece, deliberately on DIFFERENT
    // trunk link frames where possible: the call has to cross the fabric
    // twice and splitting the appearances spreads that load.
    for (i = 0; i < cfg.terminals.intraofficeTrunks; i++) {
      var fa = i % cfg.trunkLinkFrames;
      var fb = cfg.trunkLinkFrames > 1 ? (fa + 1) % cfg.trunkLinkFrames : fa;
      var a = take(fa, 'intraoffice', 'IT ' + i);
      var b = take(fb, 'intraoffice', 'IT ' + i);
      if (a && b) { a.mate = b.id; b.mate = a.id; a.side = 'A'; b.side = 'B'; }
    }
    for (i = 0; i < cfg.terminals.outgoingTrunks; i++) {
      take(i % cfg.trunkLinkFrames, 'outgoing', 'OG ' + i);
    }
    for (i = 0; i < cfg.terminals.incomingTrunks; i++) {
      take(i % cfg.trunkLinkFrames, 'incoming', 'IC ' + i);
    }
    for (i = 0; i < cfg.terminals.toneTrunks; i++) {
      take(i % cfg.trunkLinkFrames, 'tone', 'TONE ' + i);
    }
    for (frame = 0; frame < cfg.trunkLinkFrames; frame++) {
      while (cursor[frame] < byFrame[frame].length) take(frame, 'spare', null);
    }

    return terminals;
  }

  /* ------------------------------------------------------------------ *
   * Senders and incoming registers
   * ------------------------------------------------------------------ */

  /*
   * An outgoing sender pulses the called number to the connecting office, in
   * whatever language that office speaks (BSP 3.26). Senders come four to a
   * frame, all of one type, and reach the outgoing trunk over a sender link.
   */
  function buildSenders(cfg) {
    var senders = [];
    cfg.outgoingSenders.forEach(function (group) {
      for (var f = 0; f < group.frames; f++) {
        for (var i = 0; i < cfg.sendersPerFrame; i++) {
          senders.push({
            id: senders.length,
            type: group.type,
            label: group.type + ' SND ' + f + '-' + i,
            state: IDLE,
            call: null
          });
        }
      }
    });
    return senders;
  }

  /*
   * Incoming registers take the digits off an incoming trunk, over an incoming
   * register link. A separate link group serves each pulsing type, and a group
   * reaches at most ten registers (BSP 3.32, 3.35).
   */
  function buildIncomingRegisters(cfg) {
    var regs = [];
    cfg.incomingRegisters.forEach(function (group) {
      for (var i = 0; i < group.count; i++) {
        regs.push({
          id: regs.length,
          type: group.type,
          label: group.type + ' IR ' + i,
          state: IDLE,
          call: null
        });
      }
    });
    return regs;
  }

  function seizeIdle(pool, type) {
    for (var i = 0; i < pool.length; i++) {
      if (!pool[i].state && (!type || pool[i].type === type)) return pool[i];
    }
    return null;
  }

  /* ------------------------------------------------------------------ *
   * Link occupancy
   * ------------------------------------------------------------------ */

  /*
   * Line links. "There are ten line links serving each customer line on the
   * line link frame distributed over the ten junctor switches." (BSP 2.33)
   * One line link joins each (line switch, junctor switch) pair, so the frame
   * has exactly 100 of them, and the line link's number on the line switch IS
   * the channel number (BSP 2.35).
   *
   * The contention this creates is between the twenty-nine lines sharing a
   * line switch: they have ten line links between them.
   */
  function lineLinkIndex(cfg, lineSwitch, channel) {
    return lineSwitch * cfg.junctorSwitchesPerLLF + channel;
  }

  function isLineLinkIdle(office, llf, lineSwitch, channel, exempt) {
    if (exempt && exempt.llf === llf &&
        exempt.lineSwitch === lineSwitch && exempt.channel === channel) {
      return true;
    }
    return !office.lineLinkBusy[llf][lineLinkIndex(office.cfg, lineSwitch, channel)];
  }

  function holdLineLink(office, llf, lineSwitch, channel) {
    office.lineLinkBusy[llf][lineLinkIndex(office.cfg, lineSwitch, channel)] = BUSY;
  }

  function releaseLineLink(office, llf, lineSwitch, channel) {
    office.lineLinkBusy[llf][lineLinkIndex(office.cfg, lineSwitch, channel)] = IDLE;
  }

  /*
   * Trunk links. "There are 20 trunk links serving each trunk on the trunk
   * link frame distributed over the 10 junctor switches." (BSP 2.34) — two per
   * junctor switch, one in the left half and one in the right.
   *
   * A trunk link is therefore named by the trunk switch it serves, the channel
   * number (which is the trunk switch vertical number), and the half. Which
   * half is not a free choice: it is fixed by the half the junctor landed on,
   * because left only ever connects to left (BSP 2.27).
   */
  function trunkLinkIndex(cfg, trunkSwitch, channel, half) {
    return (trunkSwitch * cfg.junctorSwitchesPerTLF + channel) * 2 + half;
  }

  function isTrunkLinkIdle(office, tlf, trunkSwitch, channel, half) {
    return !office.trunkLinkBusy[tlf][trunkLinkIndex(office.cfg, trunkSwitch, channel, half)];
  }

  function holdTrunkLink(office, tlf, trunkSwitch, channel, half) {
    office.trunkLinkBusy[tlf][trunkLinkIndex(office.cfg, trunkSwitch, channel, half)] = BUSY;
  }

  function releaseTrunkLink(office, tlf, trunkSwitch, channel, half) {
    office.trunkLinkBusy[tlf][trunkLinkIndex(office.cfg, trunkSwitch, channel, half)] = IDLE;
  }

  /* ------------------------------------------------------------------ *
   * Build
   * ------------------------------------------------------------------ */

  function build(cfg, rnd) {
    cfg = cfg || XB.config;
    rnd = rnd || Math.random;

    var office = {
      cfg: cfg,
      lineLinkBusy: [],
      trunkLinkBusy: [],
      markers: [],
      calls: [],
      nextCallId: 1,
      clock: 0,
      // "A frame memory circuit records the number of the frame used on the
      // last marker usage. On the next marker use, the marker will select a
      // higher numbered frame." (BSP 4.192)
      frameMemory: 0,
      stats: { attempts: 0, completed: 0, blocked: 0, busy: 0, markerQueued: 0, reasons: {}, byKind: {} }
    };

    var f, t;
    for (f = 0; f < cfg.lineLinkFrames; f++) {
      office.lineLinkBusy.push(new Uint8Array(cfg.derived.lineLinksPerLLF));
    }
    for (t = 0; t < cfg.trunkLinkFrames; t++) {
      office.trunkLinkBusy.push(new Uint8Array(cfg.derived.trunkLinksPerTLF));
    }

    office.lines = buildLines(office, cfg, rnd);
    office.junctors = buildJunctors(office, cfg);
    office.terminals = buildTerminals(office, cfg);
    office.senders = buildSenders(cfg);
    office.incomingRegisters = buildIncomingRegisters(cfg);

    office.markers = cfg.markers.map(function (m, i) {
      return {
        id: m.id, kind: m.kind, index: i,
        state: IDLE, job: null, busyUntil: 0,
        seizures: 0, totalHoldMs: 0
      };
    });

    /*
     * The number group frame: a directory number in, a line equipment
     * location out. In the real office this is a field of cross-connections,
     * one frame per thousand numbers, wired by hand.
     */
    office.numberGroups = {};
    office.lines.forEach(function (line) {
      var group = Math.floor(line.station / cfg.numberGroupSize);
      if (!office.numberGroups[group]) office.numberGroups[group] = {};
      office.numberGroups[group][line.station] = line.id;
    });

    // Junctors indexed by the group they belong to, which is the candidate
    // list for every path hunt between that pair of frames.
    office.junctorGroups = {};
    office.junctors.forEach(function (j) {
      var key = j.llf + ':' + j.tlf;
      (office.junctorGroups[key] || (office.junctorGroups[key] = [])).push(j);
    });

    return office;
  }

  /* ------------------------------------------------------------------ *
   * Counters
   * ------------------------------------------------------------------ */

  function census(office) {
    var out = {
      junctorsBusy: 0, junctorsTotal: office.junctors.length,
      lineLinksBusy: 0, lineLinksTotal: 0,
      trunkLinksBusy: 0, trunkLinksTotal: 0,
      registersBusy: 0, registersTotal: 0,
      intraofficeBusy: 0, intraofficeTotal: 0,
      outgoingBusy: 0, outgoingTotal: 0,
      incomingBusy: 0, incomingTotal: 0,
      toneBusy: 0, toneTotal: 0,
      sendersBusy: 0, sendersTotal: office.senders.length,
      incomingRegistersBusy: 0, incomingRegistersTotal: office.incomingRegisters.length,
      linesBusy: 0, linesTotal: office.lines.length,
      markersBusy: 0, markersTotal: office.markers.length
    };
    var i, j;

    for (i = 0; i < office.junctors.length; i++) {
      if (office.junctors[i].state) out.junctorsBusy++;
    }
    for (i = 0; i < office.lineLinkBusy.length; i++) {
      out.lineLinksTotal += office.lineLinkBusy[i].length;
      for (j = 0; j < office.lineLinkBusy[i].length; j++) {
        if (office.lineLinkBusy[i][j]) out.lineLinksBusy++;
      }
    }
    for (i = 0; i < office.trunkLinkBusy.length; i++) {
      out.trunkLinksTotal += office.trunkLinkBusy[i].length;
      for (j = 0; j < office.trunkLinkBusy[i].length; j++) {
        if (office.trunkLinkBusy[i][j]) out.trunkLinksBusy++;
      }
    }
    for (i = 0; i < office.terminals.length; i++) {
      var term = office.terminals[i];
      if (term.kind === 'register') {
        out.registersTotal++;
        if (term.state) out.registersBusy++;
      } else if (term.kind === 'intraoffice') {
        out.intraofficeTotal++;
        if (term.state) out.intraofficeBusy++;
      } else if (term.kind === 'outgoing') {
        out.outgoingTotal++;
        if (term.state) out.outgoingBusy++;
      } else if (term.kind === 'incoming') {
        out.incomingTotal++;
        if (term.state) out.incomingBusy++;
      } else if (term.kind === 'tone') {
        out.toneTotal++;
        if (term.state) out.toneBusy++;
      }
    }
    for (i = 0; i < office.lines.length; i++) {
      if (office.lines[i].state !== 'idle') out.linesBusy++;
    }
    for (i = 0; i < office.markers.length; i++) {
      if (office.markers[i].state) out.markersBusy++;
    }
    for (i = 0; i < office.senders.length; i++) {
      if (office.senders[i].state) out.sendersBusy++;
    }
    for (i = 0; i < office.incomingRegisters.length; i++) {
      if (office.incomingRegisters[i].state) out.incomingRegistersBusy++;
    }
    return out;
  }

  XB.Fabric = {
    IDLE: IDLE,
    BUSY: BUSY,
    build: build,
    len: len,
    lineLinkIndex: lineLinkIndex,
    trunkLinkIndex: trunkLinkIndex,
    isLineLinkIdle: isLineLinkIdle,
    holdLineLink: holdLineLink,
    releaseLineLink: releaseLineLink,
    isTrunkLinkIdle: isTrunkLinkIdle,
    holdTrunkLink: holdTrunkLink,
    releaseTrunkLink: releaseTrunkLink,
    census: census,
    seizeIdle: seizeIdle
  };
})(window.XB = window.XB || {});
