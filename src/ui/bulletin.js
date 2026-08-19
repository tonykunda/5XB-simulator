/*
 * Sheet 7 — Completion of a call.
 *
 * A working version of the frame diagram from Western Electric Educational
 * Bulletin 2.5-B-1, "Crossbar No. 5 Dial Telephone System — Completion of a
 * Call". The bulletin walks one intraoffice call across fifteen sketches,
 * lighting up the frames involved at each stage; this does the same thing with
 * a real call from the engine underneath it, so the equipment designations in
 * the captions are the ones the marker actually chose.
 *
 * Two conventions, carried over from the bulletin and from the rest of this
 * page: a solid amber line is the talking path, a dashed teal line is a
 * control lead. Frames not yet involved are drawn as empty outlines, exactly
 * as the bulletin draws them.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  var BOX_W = 96, BOX_H = 48;

  // Frame positions, laid out as the bulletin lays them out: the talking path
  // straight across the top, the control apparatus stacked underneath it.
  var NODES = {
    phoneA: { x: 12,  y: 64,  w: 88, h: 48, label: 'CALLING\nTELEPHONE', plain: true },
    llfA:   { x: 120, y: 64,  label: 'LINE LINK\nFRAME' },
    tlf:    { x: 285, y: 64,  label: 'TRUNK LINK\nFRAME' },
    iot:    { x: 450, y: 58,  h: 60, label: 'INTRA-OFFICE\nTRUNK', strip: 'RNG SEL SW' },
    llfB:   { x: 640, y: 64,  label: 'LINE LINK\nFRAME' },
    phoneB: { x: 790, y: 64,  w: 88, h: 48, label: 'CALLED\nTELEPHONE', plain: true },

    llcA:   { x: 120, y: 170, label: 'LINE LINK\nCONNECTOR\nFRAME' },
    tlc:    { x: 285, y: 170, label: 'TRUNK LINK\nCONNECTOR\nFRAME' },
    orf:    { x: 450, y: 170, label: 'ORIGINATING\nREGISTER\nFRAME' },
    llcB:   { x: 640, y: 170, label: 'LINE LINK\nCONNECTOR\nFRAME' },

    llmc:   { x: 200, y: 268, label: 'LINE LINK\nMARKER\nCONN. FRAME' },
    ormc:   { x: 450, y: 268, label: 'ORIGINATING\nREGISTER MARKER\nCONN. FRAME' },

    marker: { x: 285, y: 366, label: 'MARKER\nFRAME' },
    ngc:    { x: 450, y: 366, label: 'NUMBER GROUP\nCONNECTOR\nFRAME' },
    ng:     { x: 640, y: 366, label: 'NUMBER GROUP\nFRAME' }
  };

  var LINKS = {
    // Talking path
    'phoneA-llfA': { kind: 'talk', d: 'M100 88 H120' },
    'llfA-tlf':    { kind: 'talk', d: 'M216 88 H285' },
    'tlf-iot':     { kind: 'talk', d: 'M381 88 H450' },
    // The terminating channel goes back out through the trunk link frame — the
    // fabric cannot fold back on itself, so the call crosses it twice.
    'tlf-llfB':    { kind: 'talk', d: 'M333 64 V28 H688 V64' },
    'llfB-phoneB': { kind: 'talk', d: 'M736 88 H790' },

    // Control leads
    'llfA-llcA':   { kind: 'ctrl', d: 'M168 112 V170' },
    'llcA-marker': { kind: 'ctrl', d: 'M168 218 V390 H285' },
    'llfA-llmc':   { kind: 'ctrl', d: 'M200 112 V250 H248 V268' },
    'llmc-marker': { kind: 'ctrl', d: 'M296 292 H333 V366' },
    'tlf-tlc':     { kind: 'ctrl', d: 'M333 112 V170' },
    'tlc-marker':  { kind: 'ctrl', d: 'M333 218 V366' },
    'tlc-orf':     { kind: 'ctrl', d: 'M381 202 H450' },
    'tlf-orf':     { kind: 'talk', d: 'M381 100 H415 V186 H450' },
    'orf-ormc':    { kind: 'ctrl', d: 'M498 218 V268' },
    'ormc-marker': { kind: 'ctrl', d: 'M450 292 H420 V390 H381' },
    'marker-ngc':  { kind: 'ctrl', d: 'M381 390 H450' },
    'ngc-ng':      { kind: 'ctrl', d: 'M546 390 H640' },
    'llfB-llcB':   { kind: 'ctrl', d: 'M688 112 V170' },
    'llcB-marker': { kind: 'ctrl', d: 'M688 218 V340 H333 V366' }
  };

  /*
   * The fifteen sketches. Titles are the bulletin's own; the descriptions are
   * ours, and `detail` pulls the real equipment out of the traced call.
   */
  var SKETCHES = [
    {
      n: 1,
      title: 'Calling subscriber removes handset',
      text: 'Lifting the handset completes a path from the subset to the line ' +
            'link frame the calling line is located on, and operates its line relay.',
      frames: ['phoneA', 'llfA'],
      links: ['phoneA-llfA'],
      detail: function (t) {
        return t.callingDn + ' — LLF ' + t.callingLen.llf + ', line switch ' +
          t.callingLen.lineSwitch + ', vertical ' + t.callingLen.vertical +
          ', class ' + t.callingCos;
      }
    },
    {
      n: 2,
      title: 'Line link frame selects an idle marker',
      text: 'The line link frame seizes an idle marker through the line link ' +
            'marker connector frame, and hands over what the marker will need ' +
            'later to find this line again.',
      frames: ['llfA', 'llmc', 'marker'],
      links: ['llfA-llmc', 'llmc-marker'],
      detail: function (t) { return t.dialToneMarker + ' seized'; }
    },
    {
      n: 3,
      title: 'Marker checks all trunk link frames for idle originating registers',
      text: 'The marker recognises the call as coming from a line link frame, so ' +
            'it checks every trunk link frame at once and picks one that has idle ' +
            'originating registers on it.',
      frames: ['marker', 'tlc', 'tlf', 'orf'],
      links: ['tlc-marker', 'tlf-tlc', 'tlc-orf'],
      detail: function (t) {
        return t.registersIdle + ' of ' + t.registersTotal +
          ' originating registers idle across both trunk link frames';
      }
    },
    {
      n: 4,
      title: 'Marker seizes trunk link and calling line link frames',
      text: 'The marker seizes the chosen trunk link frame through the trunk link ' +
            'connector frame and, while selecting an idle register, also seizes the ' +
            'calling line link frame through the line link connector frame. The ' +
            'calling line’s location and class of service pass to the marker, ' +
            'and on to the register.',
      frames: ['marker', 'tlc', 'tlf', 'llcA', 'llfA', 'orf'],
      links: ['tlc-marker', 'tlf-tlc', 'llcA-marker', 'llfA-llcA', 'tlc-orf'],
      detail: function (t) { return 'Register ' + t.registerGroup + ' on TLF ' + t.registerTlf; }
    },
    {
      n: 5,
      title: 'Marker selects a dialing channel to the originating register',
      text: 'The marker picks the combination of circuits through the line link and ' +
            'trunk link frames — the dialing channel — and closes it. The register ' +
            'returns dial tone. The marker then releases, as do all three connector ' +
            'frames, having stored the line link portion of the dialing channel in ' +
            'the register.',
      frames: ['phoneA', 'llfA', 'tlf', 'orf'],
      links: ['phoneA-llfA', 'llfA-tlf', 'tlf-orf'],
      detail: function (t) {
        return 'Dialing channel: channel ' + t.dialing.channel + ', line link L' +
          t.dialing.lineLink.level + ', junctor ' + t.dialing.junctorId +
          ', trunk link ' + t.dialing.trunkLink.appearance;
      }
    },
    {
      n: 6,
      title: 'Subscriber dials',
      text: 'The register stores the digits in the order they are dialled. This is ' +
            'the slow part of the call by a wide margin — and the dialing channel ' +
            'is held for all of it.',
      frames: ['phoneA', 'llfA', 'tlf', 'orf'],
      links: ['phoneA-llfA', 'llfA-tlf', 'tlf-orf'],
      detail: function (t) { return 'Dialled ' + t.calledDn; }
    },
    {
      n: 7,
      title: 'Originating register seizes an idle marker',
      text: 'The register connects to an idle marker through the originating ' +
            'register marker connector frame and passes over the calling line ' +
            'location and class of service, the line link portion of the dialing ' +
            'channel, and the called number. This need not be the same marker as before.',
      frames: ['orf', 'ormc', 'marker'],
      links: ['orf-ormc', 'ormc-marker'],
      detail: function (t) {
        return t.completingMarker + ' seized' +
          (t.sameMarker ? ' — the same marker as before, as it happens'
                        : ' — a different marker from the one that gave dial tone');
      }
    },
    {
      n: 8,
      title: 'Marker checks all trunk link frames for idle intra-office trunks',
      text: 'The marker recognises the dialled office code as belonging to this ' +
            'office, so it checks every trunk link frame for idle intra-office trunks.',
      frames: ['marker', 'tlc', 'tlf', 'iot'],
      links: ['tlc-marker', 'tlf-tlc'],
      detail: function (t) {
        return t.trunksIdle + ' of ' + t.trunksTotal + ' intra-office trunks idle';
      }
    },
    {
      n: 9,
      title: 'Marker seizes the trunk link frame and an idle intra-office trunk',
      text: 'The marker seizes the selected trunk link frame through the trunk link ' +
            'connector frame, then selects an idle intra-office trunk.',
      frames: ['marker', 'tlc', 'tlf', 'iot'],
      links: ['tlc-marker', 'tlf-tlc', 'tlf-iot'],
      detail: function (t) { return t.trunkGroup + ' selected, appearances A and B'; }
    },
    {
      n: 10,
      title: 'Marker seizes the called line number group frame',
      text: 'While the trunk selection is still proceeding, the marker seizes the ' +
            'number group frame carrying the called line, through the number group ' +
            'connector frame. It returns the line link frame number, the location on ' +
            'that frame, and the ringing current to apply. Both frames then release.',
      frames: ['marker', 'ngc', 'ng'],
      links: ['marker-ngc', 'ngc-ng'],
      detail: function (t) {
        return 'Number group frame ' + t.numberGroup + ' translates ' + t.calledDn +
          ' to LLF ' + t.calledLen.llf + ', line switch ' + t.calledLen.lineSwitch +
          ', vertical ' + t.calledLen.vertical;
      }
    },
    {
      n: 11,
      title: 'Marker seizes the called line link frame',
      text: 'The marker seizes the called line link frame, tests the called line for ' +
            'busy, and — finding it idle — selects and closes the terminating channel ' +
            'from the intra-office trunk to the called line, connecting the trunk to ' +
            'the ringing selection switch at the same time. Had the line been busy, ' +
            'the marker would have released the trunk and taken a tone trunk instead.',
      frames: ['marker', 'llcB', 'llfB', 'iot', 'tlf', 'phoneB'],
      links: ['llcB-marker', 'llfB-llcB', 'tlf-llfB', 'tlf-iot', 'llfB-phoneB'],
      detail: function (t) {
        return 'Terminating channel: channel ' + t.terminating.channel + ', junctor ' +
          t.terminating.junctorId + ', trunk link ' + t.terminating.trunkLink.appearance;
      }
    },
    {
      n: 12,
      title: 'Marker seizes the calling line link frame',
      text: 'With the terminating channel up, the marker seizes the calling line link ' +
            'frame and selects the originating channel from the calling line to the ' +
            'intra-office trunk. Only then are the dialing channel and the register ' +
            'released — freeing the marker to close through the originating channel. ' +
            'The line link portion of the dialing channel may be reused as part of it.',
      frames: ['marker', 'llcA', 'llfA', 'tlf', 'iot', 'phoneA'],
      links: ['llcA-marker', 'llfA-llcA', 'phoneA-llfA', 'llfA-tlf', 'tlf-iot'],
      detail: function (t) {
        return 'Originating channel: channel ' + t.originating.channel + ', junctor ' +
          t.originating.junctorId +
          (t.lineLinkReused ? ' — line link L' + t.originating.lineLink.level +
                              ' reused from the dialing channel'
                            : ' — a different line link from the dialing channel');
      }
    },
    {
      n: 13,
      title: 'Ringing is applied to the called line',
      text: 'Ringing goes to the called line through the intra-office trunk, over the ' +
            'terminating channel, from the ringing selection switch. The marker has ' +
            'already released — nothing common-control is left on this call.',
      frames: ['iot', 'tlf', 'llfB', 'phoneB'],
      links: ['tlf-iot', 'tlf-llfB', 'llfB-phoneB'],
      detail: function (t) { return 'Ringing ' + t.calledDn; }
    },
    {
      n: 14,
      title: 'Called party answers',
      text: 'Removing the called handset stops the ringing and breaks the connection ' +
            'to the ringing selection switch. The intra-office trunk furnishes talking ' +
            'battery and ground to both parties.',
      frames: ['phoneA', 'llfA', 'tlf', 'iot', 'llfB', 'phoneB'],
      links: ['phoneA-llfA', 'llfA-tlf', 'tlf-iot', 'tlf-llfB', 'llfB-phoneB'],
      detail: function (t) {
        return 'Connected — ' + t.callingDn + ' to ' + t.calledDn +
          ', held by hold magnets alone';
      }
    },
    {
      n: 15,
      title: 'Frames involved in completing a call',
      text: 'Every frame the call touched, and every connection it used. Note how ' +
            'little of this is still standing by the time anyone speaks: the markers, ' +
            'the register and all four connector frames were handed back during setup. ' +
            'What remains is the talking path and the intra-office trunk.',
      frames: Object.keys(NODES),
      links: Object.keys(LINKS),
      detail: function (t) {
        return 'Marker holding time totalled ' + t.markerMs + ' ms across two seizures';
      }
    }
  ];

  function frameDiagram(mount) {
    var root = svg('svg', {
      viewBox: '0 0 900 440',
      role: 'img',
      'aria-label': 'Frame diagram of a No. 5 Crossbar intraoffice call'
    });

    var linkNodes = {}, frameNodes = {};

    // Links first, so boxes sit on top of them.
    Object.keys(LINKS).forEach(function (id) {
      var link = LINKS[id];
      var path = svg('path', {
        d: link.d, fill: 'none',
        stroke: 'var(--rule-soft)', 'stroke-width': 1.2,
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
        /*
         * Subscriber sets are not frames, and the bulletin does not draw them
         * as frames -- it draws telephones. Keeping them visually distinct
         * matters on a diagram whose whole subject is which FRAMES a call
         * touches.
         */
        var cx = node.x + w / 2;
        box = svg('g', null, [
          svg('path', {
            d: 'M' + (cx - 13) + ' ' + (node.y + 20) +
               ' a 13 13 0 0 1 26 0',
            fill: 'none', stroke: 'currentColor', 'stroke-width': 3.4,
            'stroke-linecap': 'round'
          }),
          svg('rect', {
            x: cx - 18, y: node.y + 16, width: 8, height: 9, rx: 2, fill: 'currentColor'
          }),
          svg('rect', {
            x: cx + 10, y: node.y + 16, width: 8, height: 9, rx: 2, fill: 'currentColor'
          })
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

      var strip = null;
      if (node.strip) {
        strip = svg('g', null, [
          svg('path', {
            d: 'M' + node.x + ' ' + (node.y + h - stripH) + ' H' + (node.x + w),
            stroke: 'var(--rule)', 'stroke-width': 1, fill: 'none'
          }),
          svg('text', {
            x: node.x + w / 2, y: node.y + h - 5,
            'text-anchor': 'middle', 'font-size': 6.6, text: node.strip
          })
        ]);
        group.appendChild(strip);
      }

      root.appendChild(group);
      frameNodes[id] = { group: group, box: box, texts: texts, plain: !!node.plain };
    });

    d.mount(mount, root);

    function setStep(sketch) {
      var active = {};
      sketch.frames.forEach(function (id) { active[id] = true; });
      var activeLinks = {};
      sketch.links.forEach(function (id) { activeLinks[id] = true; });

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
        // The bulletin leaves uninvolved frames as blank outlines.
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

    return { setStep: setStep, sketches: SKETCHES };
  }

  XB.ui = XB.ui || {};
  XB.ui.frameDiagram = frameDiagram;
  XB.ui.SKETCHES = SKETCHES;
})(window.XB = window.XB || {});
