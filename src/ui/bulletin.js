/*
 * Completion of a call — three of them.
 *
 * The intraoffice board follows Western Electric Educational Bulletin 2.5-B-1
 * and its fifteen sketches. The outgoing and incoming boards follow BSP
 * 958-110-100 Fig. 22 and Fig. 23, and their numbered connections.
 *
 * Conventions, carried over from both documents: a solid amber line is the
 * talking path, a dashed teal line is a control lead, and frames not yet
 * involved are drawn as empty outlines.
 *
 * Reading the three together is the point. An intraoffice call crosses the
 * fabric twice and burns two channels and two trunk outlets. An outgoing call
 * crosses it once. An incoming call crosses it once and needs no originating
 * register and no dialing connection at all, because the digits arrive already
 * dialled. The cheapest call this office carries is the one it did not start.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;
  var BOX_W = 96, BOX_H = 48;

  function n(x, y, label, extra) {
    return Object.assign({ x: x, y: y, label: label }, extra || {});
  }

  /* ------------------------------------------------------------------ *
   * Board 1 — intraoffice (Ed. Bulletin 2.5-B-1)
   * ------------------------------------------------------------------ */

  var INTRA_NODES = {
    phoneA: n(12, 64, 'CALLING\nTELEPHONE', { w: 88, plain: true }),
    llfA:   n(120, 64, 'LINE LINK\nFRAME'),
    tlf:    n(285, 64, 'TRUNK LINK\nFRAME'),
    iot:    n(450, 58, 'INTRA-OFFICE\nTRUNK', { h: 60, strip: 'RNG SEL SW' }),
    llfB:   n(640, 64, 'LINE LINK\nFRAME'),
    phoneB: n(790, 64, 'CALLED\nTELEPHONE', { w: 88, plain: true }),

    llcA:   n(120, 170, 'LINE LINK\nCONNECTOR\nFRAME'),
    tlc:    n(285, 170, 'TRUNK LINK\nCONNECTOR\nFRAME'),
    orf:    n(450, 170, 'ORIGINATING\nREGISTER\nFRAME'),
    llcB:   n(640, 170, 'LINE LINK\nCONNECTOR\nFRAME'),

    llmc:   n(200, 268, 'LINE LINK\nMARKER\nCONN. FRAME'),
    ormc:   n(450, 268, 'ORIGINATING\nREGISTER MARKER\nCONN. FRAME'),

    marker: n(285, 366, 'MARKER\nFRAME'),
    ngc:    n(450, 366, 'NUMBER GROUP\nCONNECTOR\nFRAME'),
    ng:     n(640, 366, 'NUMBER GROUP\nFRAME')
  };

  var INTRA_LINKS = {
    'phoneA-llfA': { kind: 'talk', d: 'M100 88 H120' },
    'llfA-tlf':    { kind: 'talk', d: 'M216 88 H285' },
    'tlf-iot':     { kind: 'talk', d: 'M381 88 H450' },
    'tlf-llfB':    { kind: 'talk', d: 'M333 64 V28 H688 V64' },
    'llfB-phoneB': { kind: 'talk', d: 'M736 88 H790' },
    'tlf-orf':     { kind: 'talk', d: 'M381 100 H415 V186 H450' },

    'llfA-llcA':   { kind: 'ctrl', d: 'M168 112 V170' },
    'llcA-marker': { kind: 'ctrl', d: 'M168 218 V390 H285' },
    'llfA-llmc':   { kind: 'ctrl', d: 'M200 112 V250 H248 V268' },
    'llmc-marker': { kind: 'ctrl', d: 'M296 292 H333 V366' },
    'tlf-tlc':     { kind: 'ctrl', d: 'M333 112 V170' },
    'tlc-marker':  { kind: 'ctrl', d: 'M333 218 V366' },
    'tlc-orf':     { kind: 'ctrl', d: 'M381 202 H450' },
    'orf-ormc':    { kind: 'ctrl', d: 'M498 218 V268' },
    'ormc-marker': { kind: 'ctrl', d: 'M450 292 H420 V390 H381' },
    'marker-ngc':  { kind: 'ctrl', d: 'M381 390 H450' },
    'ngc-ng':      { kind: 'ctrl', d: 'M546 390 H640' },
    'llfB-llcB':   { kind: 'ctrl', d: 'M688 112 V170' },
    'llcB-marker': { kind: 'ctrl', d: 'M688 218 V340 H333 V366' }
  };

  var INTRA_SKETCHES = [
    { n: 1, title: 'Calling subscriber removes handset',
      text: 'Lifting the handset completes a path from the subset to the line link ' +
            'frame the calling line is located on, and operates its line relay.',
      frames: ['phoneA', 'llfA'], links: ['phoneA-llfA'],
      detail: function (t) { return t.callingDn + ' — ' + t.callingLen + ', class ' + t.callingCos; } },
    { n: 2, title: 'Line link frame selects an idle marker',
      text: 'The line link frame seizes an idle marker through the line link marker ' +
            'connector frame, and hands over what the marker will need later to find ' +
            'this line again.',
      frames: ['llfA', 'llmc', 'marker'], links: ['llfA-llmc', 'llmc-marker'],
      detail: function (t) { return t.dialToneMarker + ' seized'; } },
    { n: 3, title: 'Marker checks all trunk link frames for idle originating registers',
      text: 'The marker recognises the call as coming from a line link frame, so it ' +
            'checks every trunk link frame at once and picks one that has idle ' +
            'originating registers on it.',
      frames: ['marker', 'tlc', 'tlf', 'orf'], links: ['tlc-marker', 'tlf-tlc', 'tlc-orf'],
      detail: function (t) { return t.registersIdle + ' of ' + t.registersTotal + ' originating registers idle'; } },
    { n: 4, title: 'Marker seizes trunk link and calling line link frames',
      text: 'The marker seizes the chosen trunk link frame through the trunk link ' +
            'connector frame and, while selecting an idle register, also seizes the ' +
            'calling line link frame. The calling line’s location and class of service ' +
            'pass to the marker, and on to the register.',
      frames: ['marker', 'tlc', 'tlf', 'llcA', 'llfA', 'orf'],
      links: ['tlc-marker', 'tlf-tlc', 'llcA-marker', 'llfA-llcA', 'tlc-orf'],
      detail: function (t) { return 'Register ' + t.registerGroup + ' on TLF ' + t.registerTlf; } },
    { n: 5, title: 'Marker selects a dialing channel to the originating register',
      text: 'The marker picks the channel to be used and closes it. The register returns ' +
            'dial tone. The marker then releases, as do all three connector frames, ' +
            'having stored the line link portion of the dialing channel in the register.',
      frames: ['phoneA', 'llfA', 'tlf', 'orf'], links: ['phoneA-llfA', 'llfA-tlf', 'tlf-orf'],
      detail: function (t) { return 'Dialing channel ' + t.dialing.channel + ' — junctor ' +
        t.dialing.junctorId + ', ' + (t.dialing.half ? 'right' : 'left') + ' half'; } },
    { n: 6, title: 'Subscriber dials',
      text: 'The register stores the digits in the order they are dialled. Ten seconds of ' +
            'it, and the dialing channel is held for every one of them.',
      frames: ['phoneA', 'llfA', 'tlf', 'orf'], links: ['phoneA-llfA', 'llfA-tlf', 'tlf-orf'],
      detail: function (t) { return 'Dialled ' + t.calledDn; } },
    { n: 7, title: 'Originating register seizes an idle marker',
      text: 'The register connects to an idle marker through the originating register ' +
            'marker connector frame and passes over the calling line location and class ' +
            'of service, the line link portion of the dialing channel, and the called ' +
            'number. This need not be the same marker as before.',
      frames: ['orf', 'ormc', 'marker'], links: ['orf-ormc', 'ormc-marker'],
      detail: function (t) { return t.completingMarker + ' seized' +
        (t.sameMarker ? ' — the same marker as before, as it happens'
                      : ' — a different marker from the one that gave dial tone'); } },
    { n: 8, title: 'Marker checks all trunk link frames for idle intra-office trunks',
      text: 'The marker recognises the dialled office code as belonging to this office, ' +
            'so it checks every trunk link frame for idle intra-office trunks.',
      frames: ['marker', 'tlc', 'tlf', 'iot'], links: ['tlc-marker', 'tlf-tlc'],
      detail: function (t) { return t.trunksIdle + ' of ' + t.trunksTotal + ' intra-office trunks idle'; } },
    { n: 9, title: 'Marker seizes the trunk link frame and an idle intra-office trunk',
      text: 'The marker seizes the selected trunk link frame through the trunk link ' +
            'connector frame, then selects an idle intra-office trunk.',
      frames: ['marker', 'tlc', 'tlf', 'iot'], links: ['tlc-marker', 'tlf-tlc', 'tlf-iot'],
      detail: function (t) { return t.trunkGroup + ' selected, appearances A and B'; } },
    { n: 10, title: 'Marker seizes the called line number group frame',
      text: 'While the trunk selection is still proceeding, the marker seizes the number ' +
            'group frame carrying the called line. It returns the line link frame, the ' +
            'vertical group, horizontal group and vertical file, and the ringing code. ' +
            'Both frames then release.',
      frames: ['marker', 'ngc', 'ng'], links: ['marker-ngc', 'ngc-ng'],
      detail: function (t) { return 'Number group frame ' + t.numberGroup + ' translates ' +
        t.calledDn + ' to ' + t.calledLen; } },
    { n: 11, title: 'Marker seizes the called line link frame',
      text: 'The terminating connection is established first, so that if the called line ' +
            'is busy the marker can go straight to a tone trunk and save holding time on ' +
            'everything else. Finding it idle, the marker closes the terminating channel ' +
            'and connects the trunk to the ringing selection switch.',
      frames: ['marker', 'llcB', 'llfB', 'iot', 'tlf', 'phoneB'],
      links: ['llcB-marker', 'llfB-llcB', 'tlf-llfB', 'tlf-iot', 'llfB-phoneB'],
      detail: function (t) { return 'Terminating channel ' + t.terminating.channel +
        ' — junctor ' + t.terminating.junctorId + ' to ' + t.trunkGroup; } },
    { n: 12, title: 'Marker seizes the calling line link frame',
      text: 'With the terminating channel up, the marker selects the originating channel ' +
            'from the calling line to the trunk. Only then are the dialing channel and the ' +
            'register released — and its line link may be reused as part of the new channel.',
      frames: ['marker', 'llcA', 'llfA', 'tlf', 'iot', 'phoneA'],
      links: ['llcA-marker', 'llfA-llcA', 'phoneA-llfA', 'llfA-tlf', 'tlf-iot'],
      detail: function (t) { return 'Originating channel ' + t.originating.channel + ' — junctor ' +
        t.originating.junctorId + (t.lineLinkReused ? ', reusing the dialing channel\u2019s line link'
          : ', on a different line link from the dialing channel'); } },
    { n: 13, title: 'Ringing is applied to the called line',
      text: 'Ringing goes to the called line through the intra-office trunk, over the ' +
            'terminating channel, from the ringing selection switch. The marker has already ' +
            'released — nothing common-control is left on this call.',
      frames: ['iot', 'tlf', 'llfB', 'phoneB'], links: ['tlf-iot', 'tlf-llfB', 'llfB-phoneB'],
      detail: function (t) { return 'Ringing ' + t.calledDn; } },
    { n: 14, title: 'Called party answers',
      text: 'Removing the called handset stops the ringing and breaks the connection to the ' +
            'ringing selection switch. The intra-office trunk furnishes talking battery and ' +
            'ground to both parties.',
      frames: ['phoneA', 'llfA', 'tlf', 'iot', 'llfB', 'phoneB'],
      links: ['phoneA-llfA', 'llfA-tlf', 'tlf-iot', 'tlf-llfB', 'llfB-phoneB'],
      detail: function (t) { return 'Connected — ' + t.callingDn + ' to ' + t.calledDn +
        ', held by hold magnets alone'; } },
    { n: 15, title: 'Frames involved in completing a call',
      text: 'Every frame the call touched. Note how little is still standing by the time ' +
            'anyone speaks: both markers, the register and all four connector frames were ' +
            'handed back during setup. Two channels and one trunk remain.',
      frames: null, links: null,
      detail: function (t) { return 'Two channels and two trunk outlets held for the conversation'; } }
  ];

  /* ------------------------------------------------------------------ *
   * Board 2 — outgoing (BSP Fig. 22)
   * ------------------------------------------------------------------ */

  var OUT_NODES = {
    phoneA: n(12, 64, 'CALLING\nTELEPHONE', { w: 88, plain: true }),
    llfA:   n(120, 64, 'LINE LINK\nFRAME'),
    tlf:    n(285, 64, 'TRUNK LINK\nFRAME'),
    ogt:    n(450, 64, 'OUTGOING\nTRUNK'),
    co:     n(620, 64, 'CONNECTING\nOFFICE', { w: 110 }),

    llcA:   n(120, 170, 'LINE LINK\nCONNECTOR\nFRAME'),
    tlc:    n(285, 170, 'TRUNK LINK\nCONNECTOR\nFRAME'),
    orf:    n(450, 170, 'ORIGINATING\nREGISTER\nFRAME'),
    osl:    n(620, 170, 'OUTGOING\nSENDER LINK', { w: 110 }),

    ormc:   n(450, 268, 'ORIGINATING\nREGISTER MARKER\nCONN. FRAME'),
    snd:    n(620, 268, 'OUTGOING\nSENDER FRAME', { w: 110 }),

    marker: n(285, 366, 'MARKER\nFRAME'),
    osc:    n(450, 366, 'OUTGOING\nSENDER\nCONNECTOR')
  };

  var OUT_LINKS = {
    'phoneA-llfA': { kind: 'talk', d: 'M100 88 H120' },
    'llfA-tlf':    { kind: 'talk', d: 'M216 88 H285' },
    'tlf-ogt':     { kind: 'talk', d: 'M381 88 H450' },
    'ogt-co':      { kind: 'talk', d: 'M546 88 H620' },
    'tlf-orf':     { kind: 'talk', d: 'M381 100 H415 V186 H450' },

    'llfA-llcA':   { kind: 'ctrl', d: 'M168 112 V170' },
    'llcA-marker': { kind: 'ctrl', d: 'M168 218 V390 H285' },
    'tlf-tlc':     { kind: 'ctrl', d: 'M333 112 V170' },
    'tlc-marker':  { kind: 'ctrl', d: 'M333 218 V366' },
    'tlc-orf':     { kind: 'ctrl', d: 'M381 202 H450' },
    'orf-ormc':    { kind: 'ctrl', d: 'M498 218 V268' },
    'ormc-marker': { kind: 'ctrl', d: 'M450 292 H420 V390 H381' },
    'marker-osc':  { kind: 'ctrl', d: 'M381 390 H450' },
    'osc-snd':     { kind: 'ctrl', d: 'M546 382 H590 V316' },
    'snd-osl':     { kind: 'talk', d: 'M675 268 V218' },
    'osl-ogt':     { kind: 'talk', d: 'M620 194 H510 V112' }
  };

  var OUT_SKETCHES = [
    { n: 1, title: 'Originating register engages a marker',
      text: 'The customer has dialled. The register passes over the calling line’s ' +
            'equipment location and class of service, the line link used in the dialing ' +
            'connection, and the called number.',
      frames: ['phoneA', 'llfA', 'tlf', 'orf', 'ormc', 'marker'],
      links: ['phoneA-llfA', 'llfA-tlf', 'tlf-orf', 'orf-ormc', 'ormc-marker'],
      detail: function (t) { return t.callingDn + ' dialled ' + t.calledDn; } },
    { n: 2, title: 'The marker reads the office code',
      text: 'From the office code the marker determines two things: that the call must be ' +
            'completed to a connecting office and needs an outgoing trunk job, and what ' +
            'kind of pulsing that office speaks.',
      frames: ['marker'], links: [],
      detail: function (t) { return 'Office code ' + t.officeCode + ' is ' + t.officeName +
        ' — ' + t.pulsing + ' pulsing'; } },
    { n: 3, title: 'Marker seizes an outgoing sender',
      text: 'Through the outgoing sender connector the marker reaches an idle sender of ' +
            'the right type, and gives it the called number. Senders come four to a frame, ' +
            'all of one type — an office that speaks dial pulse is no use to a call that ' +
            'needs multifrequency.',
      frames: ['marker', 'osc', 'snd'], links: ['marker-osc', 'osc-snd'],
      detail: function (t) { return t.senderLabel + ' seized'; } },
    { n: 4, title: 'Marker seizes an idle outgoing trunk',
      text: 'On an idle trunk link frame, reached through the trunk link connector. The ' +
            'marker also joins the sender to that trunk over the outgoing sender link, so ' +
            'the sender can pulse down it.',
      frames: ['marker', 'tlc', 'tlf', 'ogt', 'snd', 'osl'],
      links: ['tlc-marker', 'tlf-tlc', 'tlf-ogt', 'snd-osl', 'osl-ogt'],
      detail: function (t) { return t.trunkGroup + ' on TLF ' + t.trunkTlf; } },
    { n: 5, title: 'Marker seizes the calling line link frame',
      text: 'And establishes a channel from the customer to the outgoing trunk. If no idle ' +
            'channel can be found the marker recycles — releases that trunk and takes ' +
            'another — and failing twice, reroutes the call to a tone trunk.',
      frames: ['marker', 'llcA', 'llfA', 'tlf', 'ogt'],
      links: ['llcA-marker', 'llfA-llcA', 'llfA-tlf', 'tlf-ogt'],
      detail: function (t) { return 'Outgoing channel ' + t.originating.channel +
        ' — junctor ' + t.originating.junctorId; } },
    { n: 6, title: 'The dialing connection is released',
      text: 'Only once the channel is in hand. As on an intraoffice call, the line link it ' +
            'was using may be reused as part of the outgoing connection — which is why the ' +
            'register was told to remember it.',
      frames: ['phoneA', 'llfA', 'tlf', 'ogt'],
      links: ['phoneA-llfA', 'llfA-tlf', 'tlf-ogt'],
      detail: function (t) { return t.lineLinkReused
        ? 'Line link reused from the dialing connection'
        : 'A different line link from the dialing connection'; } },
    { n: 7, title: 'The sender outpulses',
      text: 'The sender transmits the called number to the connecting office in that ' +
            'office’s own language, and makes a trunk test. A failed trunk test returns ' +
            'overflow tone to the customer.',
      frames: ['phoneA', 'llfA', 'tlf', 'ogt', 'co', 'snd', 'osl'],
      links: ['phoneA-llfA', 'llfA-tlf', 'tlf-ogt', 'ogt-co', 'snd-osl', 'osl-ogt'],
      detail: function (t) { return t.senderLabel + ' pulsing ' + t.calledDn + ' to ' + t.officeName; } },
    { n: 8, title: 'Sender and sender link release',
      text: 'The sender disconnects itself and the sender link, and the outgoing trunk is ' +
            'left holding supervision of the call. One channel, one trunk outlet, and ' +
            'nothing else — an outgoing call is half the cost of an intraoffice one.',
      frames: ['phoneA', 'llfA', 'tlf', 'ogt', 'co'],
      links: ['phoneA-llfA', 'llfA-tlf', 'tlf-ogt', 'ogt-co'],
      detail: function (t) { return 'One channel and one trunk outlet held for the conversation'; } }
  ];

  /* ------------------------------------------------------------------ *
   * Board 3 — incoming (BSP Fig. 23)
   * ------------------------------------------------------------------ */

  var IN_NODES = {
    co:     n(12, 64, 'CONNECTING\nOFFICE', { w: 110 }),
    ict:    n(170, 64, 'INCOMING\nTRUNK', { h: 60, strip: 'RNG SEL SW' }),
    tlf:    n(330, 64, 'TRUNK LINK\nFRAME'),
    llfB:   n(520, 64, 'LINE LINK\nFRAME'),
    phoneB: n(680, 64, 'CALLED\nTELEPHONE', { w: 88, plain: true }),

    irl:    n(170, 170, 'INCOMING\nREGISTER LINK'),
    tlc:    n(330, 170, 'TRUNK LINK\nCONNECTOR\nFRAME'),
    llcB:   n(520, 170, 'LINE LINK\nCONNECTOR\nFRAME'),

    irf:    n(170, 268, 'INCOMING\nREGISTER\nFRAME'),
    irmc:   n(330, 268, 'INC. REGISTER\nMARKER\nCONN. FRAME'),

    marker: n(330, 366, 'MARKER\nFRAME'),
    ngc:    n(490, 366, 'NUMBER GROUP\nCONNECTOR\nFRAME'),
    ng:     n(650, 366, 'NUMBER GROUP\nFRAME')
  };

  var IN_LINKS = {
    'co-ict':      { kind: 'talk', d: 'M122 88 H170' },
    'ict-tlf':     { kind: 'talk', d: 'M266 88 H330' },
    'tlf-llfB':    { kind: 'talk', d: 'M426 88 H520' },
    'llfB-phoneB': { kind: 'talk', d: 'M616 88 H680' },

    'ict-irl':     { kind: 'ctrl', d: 'M218 118 V170' },
    'irl-irf':     { kind: 'ctrl', d: 'M218 218 V268' },
    'irf-irmc':    { kind: 'ctrl', d: 'M266 292 H330' },
    'irmc-marker': { kind: 'ctrl', d: 'M378 316 V366' },
    'tlf-tlc':     { kind: 'ctrl', d: 'M378 112 V170' },
    'tlc-marker':  { kind: 'ctrl', d: 'M378 218 V268' },
    'llfB-llcB':   { kind: 'ctrl', d: 'M568 112 V170' },
    'llcB-marker': { kind: 'ctrl', d: 'M568 218 V340 H378 V366' },
    'marker-ngc':  { kind: 'ctrl', d: 'M426 390 H490' },
    'ngc-ng':      { kind: 'ctrl', d: 'M586 390 H650' }
  };

  var IN_SKETCHES = [
    { n: 1, title: 'Seizure from a connecting office',
      text: 'An incoming call is the continuation, in this office, of an outgoing call from ' +
            'another one. The trunk from the originating office is an incoming trunk here.',
      frames: ['co', 'ict'], links: ['co-ict'],
      detail: function (t) { return 'Seizure on ' + t.trunkGroup + ' calling ' + t.calledDn; } },
    { n: 2, title: 'The trunk seizes an incoming register',
      text: 'Through an incoming register link. Separate groups of registers are provided ' +
            'for each kind of pulsing the office can receive, and a link group reaches at ' +
            'most ten registers.',
      frames: ['ict', 'irl', 'irf'], links: ['ict-irl', 'irl-irf'],
      detail: function (t) { return t.incomingRegisterLabel + ' seized over an incoming register link'; } },
    { n: 3, title: 'The register receives the numericals',
      text: 'And records the number of the trunk link frame the incoming trunk appears on, ' +
            'so the marker can find that trunk again later.',
      frames: ['ict', 'irl', 'irf'], links: ['ict-irl', 'irl-irf'],
      detail: function (t) { return 'Digits ' + t.calledDn + ' received; trunk is on TLF ' + t.trunkTlf; } },
    { n: 4, title: 'The register seizes a marker',
      text: 'Through the incoming register marker connector frame, passing over the called ' +
            'digits and the trunk link frame number. No originating register was ever ' +
            'involved: nobody dialled in this building.',
      frames: ['irf', 'irmc', 'marker'], links: ['irf-irmc', 'irmc-marker'],
      detail: function (t) { return t.completingMarker + ' seized'; } },
    { n: 5, title: 'Marker seizes the trunk link frame',
      text: 'The one the register named, reached through the trunk link connector frame.',
      frames: ['marker', 'tlc', 'tlf', 'ict'], links: ['tlc-marker', 'tlf-tlc'],
      detail: function (t) { return 'TLF ' + t.trunkTlf + ' seized'; } },
    { n: 6, title: 'Number group translation',
      text: 'The thousands digit picks the number group frame; it translates the hundreds, ' +
            'tens and units into an equipment location, and supplies the ringing code.',
      frames: ['marker', 'ngc', 'ng'], links: ['marker-ngc', 'ngc-ng'],
      detail: function (t) { return 'Number group frame ' + t.numberGroup + ' translates ' +
        t.calledDn + ' to ' + t.calledLen; } },
    { n: 7, title: 'Marker seizes the line link frame and tests the called line',
      text: 'If the line is busy the marker sets a busy signal on the ringing selection ' +
            'switch and lets go. If it is idle, the marker goes looking for a channel.',
      frames: ['marker', 'llcB', 'llfB'], links: ['llcB-marker', 'llfB-llcB'],
      detail: function (t) { return t.calledDn + ' tested idle'; } },
    { n: 8, title: 'The incoming connection is closed',
      text: 'One channel, from the trunk to the called line, and the ringing selection ' +
            'switch set from the ringing code. There is no recycle here: the marker cannot ' +
            'choose a different trunk, because the distant office already chose it. Failing, ' +
            'it sets reorder and releases.',
      frames: ['ict', 'tlf', 'llfB', 'phoneB', 'marker', 'llcB'],
      links: ['ict-tlf', 'tlf-llfB', 'llfB-phoneB', 'llcB-marker', 'llfB-llcB'],
      detail: function (t) { return 'Incoming channel ' + t.terminating.channel +
        ' — junctor ' + t.terminating.junctorId; } },
    { n: 9, title: 'Marker and register release; the trunk takes over',
      text: 'The marker disconnects the incoming register, the register link and itself. ' +
            'The trunk controls ringing and supervision from here. One channel, one trunk ' +
            'outlet — the cheapest call this office carries.',
      frames: ['co', 'ict', 'tlf', 'llfB', 'phoneB'],
      links: ['co-ict', 'ict-tlf', 'tlf-llfB', 'llfB-phoneB'],
      detail: function (t) { return 'One channel and one trunk outlet held for the conversation'; } }
  ];

  var BOARDS = {
    intraoffice: { label: 'Intraoffice', nodes: INTRA_NODES, links: INTRA_LINKS,
                   sketches: INTRA_SKETCHES, source: 'Ed. Bulletin 2.5-B-1',
                   width: 900, height: 440 },
    outgoing:    { label: 'Outgoing', nodes: OUT_NODES, links: OUT_LINKS,
                   sketches: OUT_SKETCHES, source: 'BSP 958-110-100 Fig. 22',
                   width: 780, height: 440 },
    incoming:    { label: 'Incoming', nodes: IN_NODES, links: IN_LINKS,
                   sketches: IN_SKETCHES, source: 'BSP 958-110-100 Fig. 23',
                   width: 790, height: 440 }
  };

  /* ------------------------------------------------------------------ *
   * Renderer
   * ------------------------------------------------------------------ */

  function frameDiagram(mount, boardName) {
    var board = BOARDS[boardName];
    var NODES = board.nodes, LINKS = board.links;

    var root = svg('svg', {
      viewBox: '0 0 ' + board.width + ' ' + board.height,
      role: 'img',
      'aria-label': 'Frame diagram of a No. 5 Crossbar ' + board.label.toLowerCase() + ' call'
    });

    var linkNodes = {}, frameNodes = {};

    Object.keys(LINKS).forEach(function (id) {
      var link = LINKS[id];
      var path = svg('path', {
        d: link.d, fill: 'none', stroke: 'var(--rule-soft)', 'stroke-width': 1.2,
        'stroke-dasharray': link.kind === 'ctrl' ? '4 4' : null
      });
      path.style.transition = 'stroke 260ms ease, stroke-width 260ms ease, opacity 260ms ease';
      root.appendChild(path);
      linkNodes[id] = path;
    });

    Object.keys(NODES).forEach(function (id) {
      var node = NODES[id];
      var w = node.w || BOX_W, h = node.h || BOX_H;
      var group = svg('g', null);
      var box;

      if (node.plain) {
        var cx = node.x + w / 2;
        box = svg('g', null, [
          svg('path', {
            d: 'M' + (cx - 13) + ' ' + (node.y + 20) + ' a 13 13 0 0 1 26 0',
            fill: 'none', stroke: 'currentColor', 'stroke-width': 3.4, 'stroke-linecap': 'round'
          }),
          svg('rect', { x: cx - 18, y: node.y + 16, width: 8, height: 9, rx: 2, fill: 'currentColor' }),
          svg('rect', { x: cx + 10, y: node.y + 16, width: 8, height: 9, rx: 2, fill: 'currentColor' })
        ]);
        box.style.color = 'var(--rule)';
        box.style.transition = 'color 260ms ease';
      } else {
        box = svg('rect', {
          x: node.x, y: node.y, width: w, height: h,
          fill: 'var(--paper-2)', stroke: 'var(--rule)', 'stroke-width': 1.2
        });
        box.style.transition = 'stroke 260ms ease, stroke-width 260ms ease, fill 260ms ease';
      }
      group.appendChild(box);

      var lines = node.label.split('\n');
      var stripH = node.strip ? 16 : 0;
      var textTop = node.plain
        ? node.y + h - 10
        : node.y + (h - stripH) / 2 - ((lines.length - 1) * 4.6) + 3;
      var texts = lines.map(function (line, i) {
        return svg('text', {
          x: node.x + w / 2, y: textTop + i * 9.2,
          'text-anchor': 'middle', 'font-size': 7.4, text: line
        });
      });
      texts.forEach(function (t) { group.appendChild(t); });

      if (node.strip) {
        group.appendChild(svg('path', {
          d: 'M' + node.x + ' ' + (node.y + h - stripH) + ' H' + (node.x + w),
          stroke: 'var(--rule)', 'stroke-width': 1, fill: 'none'
        }));
        group.appendChild(svg('text', {
          x: node.x + w / 2, y: node.y + h - 5,
          'text-anchor': 'middle', 'font-size': 6.6, text: node.strip
        }));
      }

      root.appendChild(group);
      frameNodes[id] = { group: group, box: box, texts: texts, plain: !!node.plain };
    });

    d.mount(mount, root);

    function setStep(sketch) {
      // A null list means "everything", for the summary sketch.
      var active = {}, activeLinks = {};
      (sketch.frames || Object.keys(NODES)).forEach(function (id) { active[id] = true; });
      (sketch.links || Object.keys(LINKS)).forEach(function (id) { activeLinks[id] = true; });

      Object.keys(frameNodes).forEach(function (id) {
        var node = frameNodes[id];
        var on = !!active[id];
        if (node.plain) {
          node.box.style.color = on ? 'var(--signal)' : 'var(--rule-soft)';
        } else {
          node.box.style.stroke = on ? 'var(--signal)' : 'var(--rule-soft)';
          node.box.style.strokeWidth = on ? 2 : 1;
          node.box.style.fill = on ? 'var(--signal-wash)' : 'var(--paper-2)';
        }
        node.texts.forEach(function (t) {
          t.style.opacity = on ? 1 : 0.18;
          t.style.fill = on ? 'var(--ink)' : 'var(--ink-3)';
        });
      });

      Object.keys(linkNodes).forEach(function (id) {
        var path = linkNodes[id];
        var on = !!activeLinks[id];
        var kind = LINKS[id].kind;
        path.style.stroke = on
          ? (kind === 'talk' ? 'var(--signal)' : 'var(--control)')
          : 'var(--rule-soft)';
        path.style.strokeWidth = on ? (kind === 'talk' ? 2.6 : 1.6) : 1;
        path.style.opacity = on ? 1 : 0.4;
      });
    }

    return { setStep: setStep, sketches: board.sketches, board: board };
  }

  XB.ui = XB.ui || {};
  XB.ui.frameDiagram = frameDiagram;
  XB.ui.BOARDS = BOARDS;
})(window.XB = window.XB || {});
