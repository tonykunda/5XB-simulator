/*
 * No. 5 Crossbar — office configuration.
 *
 * Dimensions here follow the published Bell System descriptions of the 5XB
 * line link and trunk link frames. See README.md for sourcing and for the two
 * places where sources disagree and we had to pick.
 *
 * The default office is 4 line link frames x 2 trunk link frames. That is a
 * small office, but the arithmetic closes exactly:
 *
 *     4 LLF x 100 junctors each  = 400 junctors
 *     2 TLF x 200 junctors each  = 400 junctor appearances
 *
 * so every junctor has a home on both ends with nothing stranded, which keeps
 * the junctor grouping honest instead of hand-waved.
 */
(function (XB) {
  'use strict';

  var config = {
    officeName: 'MEDIA',
    officeCode: '634',

    // --- Frame counts -----------------------------------------------------
    // Real offices ran 10x20, then 20x40, then 30x60 (TLF x LLF).
    lineLinkFrames: 4,
    trunkLinkFrames: 2,

    // --- Crossbar switch geometry ----------------------------------------
    // The 200-point switch: 10 horizontal levels x 20 verticals.
    // Five select bars, each rotating up or down, reach the 10 levels.
    // One hold magnet per vertical.
    levelsPerSwitch: 10,
    verticalsPerSwitch: 20,
    selectBarsPerSwitch: 5,

    // --- Line Link Frame --------------------------------------------------
    // Two bays of ten 200-point 3-wire switches.
    //
    // Bay 0 switches have their horizontals cut in half, which splits each
    // switch into a line switch and a junctor switch:
    //   verticals  0-9   junctor switch half -> 10 junctors  (100 per frame)
    //   verticals 10-18  line switch half    ->  9 lines     ( 90 per frame)
    //   vertical  19     "no test" vertical
    //
    // Bay 1 switches are plain line switches:
    //   verticals  0-18  lines                                (190 per frame)
    //   vertical  19     "no test" vertical
    lineSwitchesPerLLF: 20,          // ten per bay, two bays
    junctorSwitchesPerLLF: 10,       // the split halves of the bay 0 switches
    junctorsPerJunctorSwitch: 10,    // ten junctors on ten verticals
    // -> 100 junctors per line link frame

    // --- Trunk Link Frame -------------------------------------------------
    // Ten junctor switches with horizontals split in half: 200 junctors and
    // 200 trunk links. Ten 6-wire trunk switches: sixteen trunks on eight of
    // the ten levels, two 3-wire trunks per level at appearances A and B.
    //
    // Note the mirror: on a line switch, lines sit on verticals and the free
    // choice is the level. On a trunk switch it is the other way round --
    // trunks sit on levels, and the verticals are the trunk links.
    trunkSwitchesPerTLF: 10,
    junctorSwitchesPerTLF: 10,
    trunkLevelsPerTrunkSwitch: 8,    // levels 8 and 9 reserved
    appearancesPerTrunkLevel: 2,     // A and B
    // -> 160 trunk terminals per trunk link frame

    // --- Common control ---------------------------------------------------
    // A marker group served up to 20,000 numbers. Markers came as combined,
    // dial tone, or completing; larger 1960s offices split them so a cheap
    // dial tone marker handled the (very common) job of getting a line to a
    // register, leaving the expensive completing markers free.
    markers: [
      { id: 'DTM 0', kind: 'dialTone' },
      { id: 'DTM 1', kind: 'dialTone' },
      { id: 'CM 0', kind: 'completing' },
      { id: 'CM 1', kind: 'completing' }
    ],

    // "The marker normally completes each of its various functions in less
    // than one second." These are the modelled holding times, in ms.
    timing: {
      markerDialToneJob: 400,
      markerCompletingJob: 700,
      numberGroupLookup: 120,
      interdigit: 700,
      ringingCycle: 6000,
      answerDelayMin: 2000,
      answerDelayMax: 12000,
      conversationMin: 20000,
      conversationMax: 180000
    },

    // --- Terminal mix on the trunk link frames ----------------------------
    // Originating registers came in groups of ten, one assigned to each level.
    // Intraoffice trunks need two trunk terminals apiece -- the call crosses
    // the fabric twice, out to the trunk and back in to the called line.
    // These are engineered against the office's traffic, the way a real trunk
    // group was. The two trunk link frames offer 320 terminals and this mix
    // spends all 320 exactly:
    //     40 registers + 100 intraoffice (200 terminals) + 50 out + 30 in
    //
    // The intraoffice group is the big one on purpose. An intraoffice call is
    // the most expensive kind of call this office can carry -- two terminals,
    // two junctors, two trunk links, two line links -- and a residential
    // office is mostly intraoffice calls.
    terminals: {
      originatingRegisters: 40,
      intraofficeTrunks: 100,       // consumes 200 terminals (two appearances)
      outgoingTrunks: 50,
      incomingTrunks: 30
    },

    // --- Numbering --------------------------------------------------------
    // A number group frame serves 1000 consecutive directory numbers.
    firstStationNumber: 1000,
    numberGroupSize: 1000,

    // Class of service. A frame could serve at most thirty classes.
    classesOfService: [
      { code: 'FR', name: 'Flat rate individual', weight: 62 },
      { code: 'MR', name: 'Message rate individual', weight: 18 },
      { code: '2P', name: 'Two-party', weight: 10 },
      { code: 'PBX', name: 'PBX trunk, hunting', weight: 6 },
      { code: 'COIN', name: 'Coin, dial tone first', weight: 4 }
    ]
  };

  // Derived counts, computed once so the UI and the engine never disagree.
  config.derived = (function (c) {
    var linesPerBay0Switch = 9;
    var linesPerBay1Switch = 19;
    var linesPerLLF =
      linesPerBay0Switch * (c.lineSwitchesPerLLF / 2) +
      linesPerBay1Switch * (c.lineSwitchesPerLLF / 2);

    var junctorsPerLLF = c.junctorSwitchesPerLLF * c.junctorsPerJunctorSwitch;
    var trunksPerTLF =
      c.trunkSwitchesPerTLF * c.trunkLevelsPerTrunkSwitch * c.appearancesPerTrunkLevel;

    return {
      linesPerBay0Switch: linesPerBay0Switch,
      linesPerBay1Switch: linesPerBay1Switch,
      linesPerLLF: linesPerLLF,                                  // 280
      totalLines: linesPerLLF * c.lineLinkFrames,                // 1120
      junctorsPerLLF: junctorsPerLLF,                            // 100
      totalJunctors: junctorsPerLLF * c.lineLinkFrames,          // 400
      junctorsPerGroup: junctorsPerLLF / c.trunkLinkFrames,      // 50
      trunksPerTLF: trunksPerTLF,                                // 160
      totalTrunkTerminals: trunksPerTLF * c.trunkLinkFrames,     // 320
      trunkLinksPerTLF: c.trunkSwitchesPerTLF * c.verticalsPerSwitch, // 200
      // Ten channels, numbered 0-9, from any line to any trunk.
      channels: c.junctorSwitchesPerLLF
    };
  })(config);

  XB.config = config;
})(window.XB = window.XB || {});
