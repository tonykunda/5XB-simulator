/*
 * No. 5 Crossbar — the switching fabric.
 *
 * Builds the frames, wires the junctor grouping, and tracks what is held.
 *
 * A talking path from a line to a trunk crosses four switches and occupies
 * three links:
 *
 *   line -[line switch]- LINE LINK -[junctor switch]- JUNCTOR
 *        -[junctor switch]- TRUNK LINK -[trunk switch]- trunk
 *        \______ line link frame ______/ \______ trunk link frame ______/
 *
 * The three links are the scarce things. Everything the marker does when it
 * hunts a path is about finding three of them that are idle at the same time.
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
   * Line equipment locations. A line lives on a vertical of a line switch:
   * the frame, the switch, and the vertical are wired facts about that line
   * and never change. What the marker gets to choose is the LEVEL, and the
   * level is the line link -- which junctor switch this call will use.
   */
  function buildLines(office, cfg, rnd) {
    var d = cfg.derived;
    var lines = [];
    var station = cfg.firstStationNumber;

    for (var f = 0; f < cfg.lineLinkFrames; f++) {
      for (var sw = 0; sw < cfg.lineSwitchesPerLLF; sw++) {
        var bay = sw < cfg.lineSwitchesPerLLF / 2 ? 0 : 1;
        // Bay 0 switches give their low ten verticals to the junctor switch
        // half, so lines start at vertical 10 there.
        var firstVertical = bay === 0 ? 10 : 0;
        var count = bay === 0 ? d.linesPerBay0Switch : d.linesPerBay1Switch;

        for (var n = 0; n < count; n++) {
          var vertical = firstVertical + n;
          var line = {
            id: lines.length,
            llf: f,
            lineSwitch: sw,
            bay: bay,
            vertical: vertical,
            dn: cfg.officeCode + '-' + station,
            station: station,
            cos: pickClassOfService(cfg, rnd),
            state: 'idle',       // idle | originating | dialing | ringing | talking
            call: null
          };
          lines.push(line);
          station++;
        }
      }
    }
    return lines;
  }

  /* ------------------------------------------------------------------ *
   * Junctor grouping
   * ------------------------------------------------------------------ */

  /*
   * "The 100 junctors from each line link frame are divided into approximately
   * equal groups, with one group from each line link frame going to each trunk
   * link frame."
   *
   * Nothing chooses a junctor's endpoints at call time. The cable does. A
   * junctor is a fixed wire between one vertical of one LLF junctor switch and
   * one vertical of one TLF junctor switch, and the marker's only freedom is
   * which of the pre-wired junctors it lights up.
   *
   * We keep the junctor switch INDEX the same on both ends: a junctor leaving
   * LLF junctor switch 6 lands on TLF junctor switch 6. That is what makes a
   * channel a channel -- channel 6 is channel 6 the whole way across the
   * office, which is why any line can reach any trunk over ten numbered
   * channels.
   */
  function buildJunctors(office, cfg) {
    var d = cfg.derived;
    var junctors = [];
    var tlfVerticalCursor = [];
    for (var t = 0; t < cfg.trunkLinkFrames; t++) {
      tlfVerticalCursor.push(new Array(cfg.junctorSwitchesPerTLF).fill(0));
    }

    var perFrameGroup = d.junctorsPerGroup;                 // 50
    var perSwitchGroup = perFrameGroup / cfg.junctorSwitchesPerLLF; // 5

    for (var f = 0; f < cfg.lineLinkFrames; f++) {
      for (var js = 0; js < cfg.junctorSwitchesPerLLF; js++) {
        for (var v = 0; v < cfg.junctorsPerJunctorSwitch; v++) {
          // Verticals of this junctor switch are dealt out to trunk link
          // frames in equal blocks: with two TLFs, verticals 0-4 go to TLF 0
          // and verticals 5-9 go to TLF 1.
          var tlf = Math.floor(v / perSwitchGroup);
          if (tlf >= cfg.trunkLinkFrames) tlf = cfg.trunkLinkFrames - 1;

          var tlfVertical = tlfVerticalCursor[tlf][js]++;

          junctors.push({
            id: junctors.length,
            llf: f,
            llfJunctorSwitch: js,
            llfVertical: v,
            tlf: tlf,
            tlfJunctorSwitch: js,      // channel identity preserved end to end
            tlfVertical: tlfVertical,
            channel: js,
            state: IDLE,
            call: null
          });
        }
      }
    }
    return junctors;
  }

  /* ------------------------------------------------------------------ *
   * Trunk link frame terminals
   * ------------------------------------------------------------------ */

  /*
   * Trunks, originating registers, and intraoffice trunks all terminate the
   * same way: on a level of a trunk switch, at appearance A or B. To the
   * fabric they are indistinguishable. Only the marker cares what is on the
   * other end.
   *
   * An intraoffice trunk takes TWO terminals, because an intraoffice call goes
   * out across the fabric to the trunk and then back in across the fabric to
   * the called line. It is the one call type that pays the fabric twice.
   */
  function buildTerminals(office, cfg) {
    var terminals = [];
    var slots = [];
    var t, sw, lv, ap;

    for (t = 0; t < cfg.trunkLinkFrames; t++) {
      for (sw = 0; sw < cfg.trunkSwitchesPerTLF; sw++) {
        for (lv = 0; lv < cfg.trunkLevelsPerTrunkSwitch; lv++) {
          for (ap = 0; ap < cfg.appearancesPerTrunkLevel; ap++) {
            slots.push({ tlf: t, trunkSwitch: sw, level: lv, appearance: ap });
          }
        }
      }
    }

    var cursor = 0;
    function take(kind, group) {
      if (cursor >= slots.length) return null;
      var s = slots[cursor++];
      var term = {
        id: terminals.length,
        kind: kind,               // register | intraoffice | outgoing | incoming | spare
        group: group || null,
        tlf: s.tlf,
        trunkSwitch: s.trunkSwitch,
        level: s.level,
        appearance: s.appearance,
        mate: null,
        state: IDLE,
        call: null
      };
      terminals.push(term);
      return term;
    }

    var i;
    // Originating registers came in groups of ten, one to each level.
    for (i = 0; i < cfg.terminals.originatingRegisters; i++) {
      take('register', 'OR ' + Math.floor(i / 10));
    }
    // Intraoffice trunks: two terminals, cross-linked as mates.
    for (i = 0; i < cfg.terminals.intraofficeTrunks; i++) {
      var a = take('intraoffice', 'IT ' + i);
      var b = take('intraoffice', 'IT ' + i);
      if (a && b) { a.mate = b.id; b.mate = a.id; a.side = 'A'; b.side = 'B'; }
    }
    for (i = 0; i < cfg.terminals.outgoingTrunks; i++) take('outgoing', 'OG');
    for (i = 0; i < cfg.terminals.incomingTrunks; i++) take('incoming', 'IC');
    while (cursor < slots.length) take('spare', null);

    return terminals;
  }

  /* ------------------------------------------------------------------ *
   * Link occupancy
   * ------------------------------------------------------------------ */

  /*
   * Line links: one per (line switch, level). A level is a single conductor
   * running the width of the switch, so all twenty verticals on a line switch
   * contend for the same ten line links.
   *
   * With twenty line switches but only ten junctor switches, two line switches
   * share each junctor switch appearance -- switch N and switch N+10 both
   * reach junctor switch J over the same appearance and cannot both use it.
   * (Sources describe the split but not the exact multipling; this is our
   * reading. See README.)
   */
  function lineLinkIndex(cfg, lineSwitch, level) {
    return lineSwitch * cfg.levelsPerSwitch + level;
  }

  function trunkLinkIndex(cfg, trunkSwitch, vertical) {
    return trunkSwitch * cfg.verticalsPerSwitch + vertical;
  }

  /*
   * A trunk switch vertical is a trunk link, and which junctor switch it
   * reaches is wired: vertical v serves junctor switch (v mod 10). The two
   * verticals v and v+10 are the A and B trunk links for that junctor switch,
   * which is exactly why the marker has two trunk link choices per channel.
   */
  function trunkLinksForChannel(cfg, channel) {
    var out = [];
    for (var half = 0; half < cfg.verticalsPerSwitch / cfg.junctorSwitchesPerTLF; half++) {
      out.push(channel + half * cfg.junctorSwitchesPerTLF);
    }
    return out;
  }

  /* ------------------------------------------------------------------ *
   * Build
   * ------------------------------------------------------------------ */

  function build(cfg, rnd) {
    cfg = cfg || XB.config;
    rnd = rnd || Math.random;

    var office = {
      cfg: cfg,
      lines: null,
      junctors: null,
      terminals: null,
      lineLinkBusy: [],
      trunkLinkBusy: [],
      markers: [],
      calls: [],
      nextCallId: 1,
      clock: 0,
      stats: { attempts: 0, completed: 0, blocked: 0, markerQueued: 0, reasons: {} }
    };

    var f, t;
    for (f = 0; f < cfg.lineLinkFrames; f++) {
      office.lineLinkBusy.push(
        new Uint8Array(cfg.lineSwitchesPerLLF * cfg.levelsPerSwitch)
      );
    }
    for (t = 0; t < cfg.trunkLinkFrames; t++) {
      office.trunkLinkBusy.push(
        new Uint8Array(cfg.trunkSwitchesPerTLF * cfg.verticalsPerSwitch)
      );
    }

    office.lines = buildLines(office, cfg, rnd);
    office.junctors = buildJunctors(office, cfg);
    office.terminals = buildTerminals(office, cfg);

    office.markers = cfg.markers.map(function (m, i) {
      return {
        id: m.id, kind: m.kind, index: i,
        state: IDLE, job: null, busyUntil: 0,
        seizures: 0, totalHoldMs: 0
      };
    });

    // Directory number -> line. This is the number group frame: in the real
    // office it is a field of cross-connections, a translation table you could
    // walk up to and rewire with a soldering iron.
    office.numberGroups = {};
    office.lines.forEach(function (line) {
      var group = Math.floor(line.station / cfg.numberGroupSize);
      if (!office.numberGroups[group]) office.numberGroups[group] = {};
      office.numberGroups[group][line.station] = line.id;
    });

    // Index for fast lookup by physical position.
    office.lineAt = {};
    office.lines.forEach(function (line) {
      office.lineAt[line.llf + ':' + line.lineSwitch + ':' + line.vertical] = line.id;
    });

    return office;
  }

  /* ------------------------------------------------------------------ *
   * Occupancy helpers
   * ------------------------------------------------------------------ */

  /*
   * `exempt` names one held line link that should be treated as idle.
   *
   * This exists for one specific moment in a call, and the Ed Bulletin spells
   * it out: "the line link portion of the dialing channel may be reused as
   * part of the originating channel". When the completing marker selects the
   * originating channel, the dialing channel is still up -- but the marker is
   * about to release it, and it knows that, so its own line link must not be
   * allowed to block it. That is why the originating register stores the line
   * link portion of the dialing channel and hands it back to the marker.
   */
  function isLineLinkIdle(office, llf, lineSwitch, level, exempt) {
    var cfg = office.cfg;
    var half = cfg.lineSwitchesPerLLF / 2;

    function held(sw) {
      if (exempt && exempt.llf === llf && exempt.lineSwitch === sw && exempt.level === level) {
        return false;
      }
      return !!office.lineLinkBusy[llf][lineLinkIndex(cfg, sw, level)];
    }

    if (held(lineSwitch)) return false;
    // The shared junctor switch appearance: switch N and N+10 collide.
    var partner = lineSwitch < half ? lineSwitch + half : lineSwitch - half;
    return !held(partner);
  }

  function holdLineLink(office, llf, lineSwitch, level) {
    office.lineLinkBusy[llf][lineLinkIndex(office.cfg, lineSwitch, level)] = BUSY;
  }

  function releaseLineLink(office, llf, lineSwitch, level) {
    office.lineLinkBusy[llf][lineLinkIndex(office.cfg, lineSwitch, level)] = IDLE;
  }

  function isTrunkLinkIdle(office, tlf, trunkSwitch, vertical) {
    return !office.trunkLinkBusy[tlf][trunkLinkIndex(office.cfg, trunkSwitch, vertical)];
  }

  function holdTrunkLink(office, tlf, trunkSwitch, vertical) {
    office.trunkLinkBusy[tlf][trunkLinkIndex(office.cfg, trunkSwitch, vertical)] = BUSY;
  }

  function releaseTrunkLink(office, tlf, trunkSwitch, vertical) {
    office.trunkLinkBusy[tlf][trunkLinkIndex(office.cfg, trunkSwitch, vertical)] = IDLE;
  }

  /* ------------------------------------------------------------------ *
   * Counters for the status rail
   * ------------------------------------------------------------------ */

  function census(office) {
    var cfg = office.cfg;
    var out = {
      junctorsBusy: 0, junctorsTotal: office.junctors.length,
      lineLinksBusy: 0, lineLinksTotal: 0,
      trunkLinksBusy: 0, trunkLinksTotal: 0,
      registersBusy: 0, registersTotal: 0,
      intraofficeBusy: 0, intraofficeTotal: 0,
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
      }
    }
    for (i = 0; i < office.lines.length; i++) {
      if (office.lines[i].state !== 'idle') out.linesBusy++;
    }
    for (i = 0; i < office.markers.length; i++) {
      if (office.markers[i].state) out.markersBusy++;
    }
    return out;
  }

  XB.Fabric = {
    IDLE: IDLE,
    BUSY: BUSY,
    build: build,
    lineLinkIndex: lineLinkIndex,
    trunkLinkIndex: trunkLinkIndex,
    trunkLinksForChannel: trunkLinksForChannel,
    isLineLinkIdle: isLineLinkIdle,
    holdLineLink: holdLineLink,
    releaseLineLink: releaseLineLink,
    isTrunkLinkIdle: isTrunkLinkIdle,
    holdTrunkLink: holdTrunkLink,
    releaseTrunkLink: releaseTrunkLink,
    census: census
  };
})(window.XB = window.XB || {});
