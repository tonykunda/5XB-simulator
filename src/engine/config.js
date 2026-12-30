/*
 * No. 5 Crossbar — office configuration.
 *
 * Dimensions and terminology follow Bell System Practices Section
 * 958-110-100, Issue 3 (March 1968), "No. 5 Crossbar System — General
 * Description". Paragraph numbers in the comments below are that document's.
 *
 * The default office is 4 line link frames x 2 trunk link frames, which is
 * the exact configuration the BSP draws in Fig. 6, "Junctor Distribution —
 * Four Line Link and Two Trunk Link Frames".
 */
(function (XB) {
  'use strict';

  var config = {
    officeName: 'MEDIA',
    officeCode: '634',

    // --- Frame counts -----------------------------------------------------
    // "the ratio of line link frames to trunk link frames in an office is
    // generally 2:1. There are no half frames." (BSP 2.19)
    lineLinkFrames: 4,
    trunkLinkFrames: 2,

    // --- Crossbar switch geometry ----------------------------------------
    // The 200-point switch: 10 horizontals x 20 verticals, five select bars
    // each rotating up or down to reach the ten horizontals, one hold magnet
    // per vertical.
    horizontalsPerSwitch: 10,
    verticalsPerSwitch: 20,
    selectBarsPerSwitch: 5,

    // --- Line Link Frame --------------------------------------------------
    // "The 290-line frame most commonly used is a 2-bay frame with each bay
    // mounting ten 200-point crossbar switches. One and one-half switches on
    // each level are used as line switches... The half switches not used as
    // line switches are used as junctor switches, thus providing ten verticals
    // for terminating the junctors on each level." (BSP 2.13)
    //
    // So the frame is ten LEVELS, each carrying two physical switches' worth
    // of apparatus: 30 line-switch verticals and 10 junctor-switch verticals.
    // Line switch i and junctor switch i are the two halves of level i.
    lineSwitchesPerLLF: 10,
    verticalsPerLineSwitch: 30,      // "300 line switch verticals (30 on each level)" (2.16)
    junctorSwitchesPerLLF: 10,
    junctorsPerJunctorSwitch: 10,    // ten verticals terminating junctors per level
    // -> 100 junctors and 100 line links per line link frame

    // Line equipment location. A line is addressed by vertical group,
    // vertical file and horizontal group; 6 vertical groups of 5 vertical
    // files gives the 30 verticals on each level.
    verticalGroupsPerLLF: 6,         // vertical groups 00-05
    verticalFilesPerGroup: 5,        // files 0-4
    // "Vertical file 0 in vertical group 02 of each line link frame contains
    // ten no-test verticals." (BSP glossary) — one on each level, which is the
    // ten verticals paragraph 2.16 deducts to get 290 lines from 300.
    noTestVerticalGroup: 2,
    noTestVerticalFile: 0,
    // "vertical group 02... is always served first. Coin, police, fire, and
    // emergency lines appear on this vertical group." (BSP 4.188)
    priorityVerticalGroup: 2,

    // --- Trunk Link Frame -------------------------------------------------
    // "The junctors are connected to the horizontals of the junctor switches
    // and the trunks to the horizontals of the trunk switches. In order to
    // terminate 20 junctors on the horizontals of one 200-point switch, it is
    // necessary to split the horizontal multiple into left and right half
    // switches." (BSP 2.26)
    junctorSwitchesPerTLF: 10,
    junctorsPerTLFJunctorSwitch: 20, // ten left, ten right
    trunkSwitchesPerTLF: 10,
    // "The ten trunk switches on the trunk link frame are 6-wire switches.
    // They furnish locations for 160 trunks. Each switch has appearances for
    // 16 trunks on 8 levels on horizontals." (BSP 2.30)
    trunkLevelsPerTrunkSwitch: 8,
    appearancesPerTrunkLevel: 2,     // A and B
    // -> 200 junctors, 200 trunk links and 160 outlets per trunk link frame

    // --- Common control ---------------------------------------------------
    markers: [
      { id: 'DTM 0', kind: 'dialTone' },
      { id: 'DTM 1', kind: 'dialTone' },
      { id: 'CM 0', kind: 'completing' },
      { id: 'CM 1', kind: 'completing' }
    ],

    timing: {
      markerDialToneJob: 400,
      markerCompletingJob: 700,
      numberGroupLookup: 120,
      // An outgoing sender outpulses the called number to the connecting
      // office, then drops itself and the sender link (BSP 4.40).
      senderOutpulsing: 3500,
      // An incoming register takes the numericals off the incoming trunk.
      incomingPulsing: 2000,
      // Dialling seven digits on a rotary dial really does take this long,
      // and the dialing channel is held for every bit of it. This number is
      // the entire reason the call-back principle exists.
      dialingPeriod: 10000,
      ringingCycle: 6000,
      answerDelayMin: 2000,
      answerDelayMax: 12000,
      conversationMin: 20000,
      conversationMax: 180000
    },

    // --- Outlets on the trunk link frames ---------------------------------
    // Trunks and originating registers share the 160 trunk switch locations
    // on each frame. "The maximum number of originating registers per trunk
    // link frame is ten" (BSP 4.191), so a two-frame office has twenty — far
    // fewer than the trunk groups, because a register is held only while the
    // customer dials.
    //
    // 2 frames x 160 outlets = 320, spent exactly:
    //     20 registers + 110 intraoffice (220) + 50 outgoing + 30 incoming
    // 2 frames x 160 outlets = 320, spent exactly:
    //   20 registers + 90 intraoffice (180) + 55 outgoing + 50 incoming + 15 tone
    terminals: {
      originatingRegistersPerFrame: 10,
      intraofficeTrunks: 90,         // consumes 180 outlets (A and B appearances)
      outgoingTrunks: 55,
      incomingTrunks: 50,
      // "Tone trunks are used to give line-busy on intraoffice calls, overflow
      // (paths-busy), partial dial, and vacant code tones." (BSP trunks list g)
      toneTrunks: 15
    },

    // --- Senders and incoming registers -----------------------------------
    // "five different types of outgoing senders are provided... (a) Dial pulse
    // (b) Multifrequency (c) Revertive pulse (d) Panel call indicator
    // (e) Frequency shift pulsing" (BSP 3.26), and "The outgoing sender frame
    // mounts four senders of one type" (BSP 3.27).
    //
    // An outgoing sender is needed on every call that must pulse to a
    // connecting office; the marker picks the type the distant office wants.
    outgoingSenders: [
      { type: 'MF', frames: 2 },     // four to a frame
      { type: 'DP', frames: 1 }
    ],
    // "The eight crossbar switches on this frame provide 160 nonbylink trunks
    // with access to a maximum of ten incoming registers. ... A separate
    // incoming register link group is required for each incoming register with
    // the same type of pulsing." (BSP 3.35)
    incomingRegisters: [
      { type: 'MF', count: 10 },
      { type: 'DP', count: 10 }
    ],
    sendersPerFrame: 4,

    // --- Routing ----------------------------------------------------------
    // The marker reads the office code and decides from it whether the call
    // stays in the building or needs an outgoing trunk and a sender (BSP 4.37).
    connectingOffices: [
      { code: '635', name: 'SWARTHMORE', pulsing: 'MF' },
      { code: '544', name: 'WALLINGFORD', pulsing: 'MF' },
      { code: '874', name: 'CHESTER', pulsing: 'DP' }
    ],
    // Share of calls customers originate that leave the office.
    outgoingShare: 0.4,
    // Calls arriving from connecting offices, as a share of originated traffic.
    incomingShare: 0.35,

    // --- Numbering --------------------------------------------------------
    firstStationNumber: 1000,
    numberGroupSize: 1000,

    // "One hundred classes of service are provided; these include coin and
    // noncoin, flat rate and message rate, and individual and party lines."
    // (BSP 1.xx(d)) A representative handful:
    classesOfService: [
      { code: 'FR', name: 'Flat rate individual', weight: 60 },
      { code: 'MR', name: 'Message rate individual', weight: 18 },
      { code: '2P', name: 'Two-party', weight: 10 },
      { code: 'PBX', name: 'PBX trunk, hunting', weight: 6 },
      { code: 'COIN', name: 'Coin, dial tone first', weight: 6 }
    ]
  };

  config.derived = (function (c) {
    // 30 verticals per level, less the one no-test vertical per level.
    var linesPerLineSwitch = c.verticalsPerLineSwitch - 1;      // 29
    var linesPerLLF = linesPerLineSwitch * c.lineSwitchesPerLLF; // 290

    var junctorsPerLLF = c.junctorSwitchesPerLLF * c.junctorsPerJunctorSwitch; // 100
    var totalJunctors = junctorsPerLLF * c.lineLinkFrames;
    var junctorsPerGroup = junctorsPerLLF / c.trunkLinkFrames;   // 50

    var outletsPerTLF =
      c.trunkSwitchesPerTLF * c.trunkLevelsPerTrunkSwitch * c.appearancesPerTrunkLevel; // 160

    return {
      linesPerLineSwitch: linesPerLineSwitch,
      linesPerLLF: linesPerLLF,
      totalLines: linesPerLLF * c.lineLinkFrames,                // 1160
      lineLinksPerLLF: c.lineSwitchesPerLLF * c.junctorSwitchesPerLLF, // 100
      junctorsPerLLF: junctorsPerLLF,
      totalJunctors: totalJunctors,
      junctorsPerGroup: junctorsPerGroup,                        // 50
      // Junctors from one line link frame to one trunk link frame, spread over
      // the ten junctor switches.
      junctorsPerGroupPerSwitch: junctorsPerGroup / c.junctorSwitchesPerLLF, // 5
      outletsPerTLF: outletsPerTLF,
      totalOutlets: outletsPerTLF * c.trunkLinkFrames,           // 320
      trunkLinksPerTLF: c.junctorSwitchesPerTLF * c.junctorsPerTLFJunctorSwitch, // 200
      junctorsPerTLF: c.junctorSwitchesPerTLF * c.junctorsPerTLFJunctorSwitch,   // 200
      registersTotal: c.terminals.originatingRegistersPerFrame * c.trunkLinkFrames,
      sendersTotal: c.outgoingSenders.reduce(function (n, g) {
        return n + g.frames * c.sendersPerFrame;
      }, 0),
      incomingRegistersTotal: c.incomingRegisters.reduce(function (n, g) {
        return n + g.count;
      }, 0),

      // A channel is one complete path: one junctor, with the line link and
      // trunk link its wiring implies. The number of channels available
      // between a line and a trunk is therefore the size of the junctor group.
      // "in a 10-line link and 5-trunk frame office, 20 channels are
      // provided" (BSP 2.34) — 100/5 = 20, which is the group size.
      channelsPerConnection: junctorsPerGroup,                   // 50
      // "An idle channel is selected by testing the 10 channels at the same
      // time... Additional tests are required if an idle channel is not found
      // when the first 10 channels are tested." (BSP 2.34)
      channelsPerTest: 10,
      channelNumbers: c.junctorSwitchesPerLLF                    // numbered 0-9
    };
  })(config);

  XB.config = config;
})(window.XB = window.XB || {});
