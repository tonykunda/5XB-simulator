/*
 * Sheet 5 — the path hunt, drawn as a channel ladder.
 *
 * Ten channels, one per row, each showing its three links laid out in the
 * order the call crosses them. Every candidate path in the office is on this
 * one picture at the same time, which is the point: the marker is not walking
 * this list. It is looking at all of it at once and then closing one path.
 *
 * 10 channels x 5 junctors in the group x 2 trunk link appearances = 100.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  var ROW_H = 30, HEAD_H = 52;
  var X_CH = 4, X_LL = 62, W_LL = 74;
  var X_JCT = 168, W_JCT = 26, GAP_JCT = 6;
  var X_TL = 352, W_TL = 34, GAP_TL = 10;
  var X_CNT = 458;   // clear of the traced path, which ends at 442
  var WIDTH = 500;

  function channelLadder(mount) {
    var rows = [];
    var root = svg('svg', {
      viewBox: '0 0 ' + WIDTH + ' ' + (HEAD_H + ROW_H * 10 + 16),
      role: 'img',
      'aria-label': 'Path hunt ladder: ten channels, each showing its line link, junctors and trunk links'
    });

    // --- column headings --------------------------------------------------
    root.appendChild(svg('text', { x: X_CH, y: 16, class: 'lbl', text: 'CH' }));
    root.appendChild(svg('text', { x: X_LL, y: 16, class: 'lbl', text: 'LINE LINK' }));
    root.appendChild(svg('text', { x: X_JCT, y: 16, class: 'lbl', text: 'JUNCTORS TO FRAME' }));
    root.appendChild(svg('text', { x: X_TL, y: 16, class: 'lbl', text: 'TRUNK LINK' }));
    root.appendChild(svg('text', { x: X_CNT, y: 16, class: 'lbl', text: 'PATHS' }));

    root.appendChild(svg('text', { x: X_LL, y: 30, text: 'LINE SW LEVEL' }));
    root.appendChild(svg('text', { x: X_JCT, y: 30, text: 'PRE-WIRED, 5 PER CHANNEL' }));
    root.appendChild(svg('text', { x: X_TL, y: 30, text: 'A / B' }));

    root.appendChild(svg('path', {
      d: 'M0 ' + (HEAD_H - 12) + ' H' + WIDTH, class: 'svg-rule'
    }));

    // --- rows -------------------------------------------------------------
    for (var ch = 0; ch < 10; ch++) {
      rows.push(buildRow(root, ch));
    }

    var summary = svg('text', { x: 0, y: HEAD_H + ROW_H * 10 + 10, class: 'lbl-b', text: '' });
    summary.setAttribute('font-size', '11');
    root.appendChild(summary);

    d.mount(mount, root);

    function buildRow(parent, ch) {
      var y = HEAD_H + ch * ROW_H;
      var mid = y + ROW_H / 2 - 6;
      var g = svg('g', null);

      var label = svg('text', { x: X_CH, y: mid + 4, class: 'lbl', text: String(ch) });
      g.appendChild(label);

      // hairline showing the run of the path across the row
      var spine = svg('path', {
        d: 'M' + X_LL + ' ' + mid + ' H' + (X_TL + W_TL * 2 + GAP_TL),
        class: 'svg-soft'
      });
      g.appendChild(spine);

      var lineLink = cell(X_LL, mid - 8, W_LL, 16);
      g.appendChild(lineLink);

      var junctors = [];
      for (var j = 0; j < 5; j++) {
        var c = cell(X_JCT + j * (W_JCT + GAP_JCT), mid - 8, W_JCT, 16);
        junctors.push(c);
        g.appendChild(c);
      }

      var trunkLinks = [];
      for (var t = 0; t < 2; t++) {
        var c2 = cell(X_TL + t * (W_TL + GAP_TL), mid - 8, W_TL, 16);
        trunkLinks.push(c2);
        g.appendChild(c2);
      }

      var count = svg('text', { x: X_CNT, y: mid + 4, text: '' });
      g.appendChild(count);

      // the chosen path, traced over the top
      var trace = svg('path', { d: '', class: 'wire--live', opacity: 0 });
      trace.style.transition = 'opacity 260ms ease';
      g.appendChild(trace);

      parent.appendChild(g);
      return {
        ch: ch, y: mid, group: g, label: label, spine: spine,
        lineLink: lineLink, junctors: junctors, trunkLinks: trunkLinks,
        count: count, trace: trace
      };
    }

    function cell(x, y, w, h) {
      var r = svg('rect', { x: x, y: y, width: w, height: h, rx: 2, class: 'xpt' });
      r.style.transition = 'fill 220ms ease, stroke 220ms ease';
      return r;
    }

    /*
     * Set fill via inline style, not the fill attribute: the .xpt class rule
     * would win over a presentation attribute and the cell would never change
     * colour at all.
     */
    function paint(node, state) {
      if (state === 'busy') {
        node.style.fill = 'var(--busy)';
        node.style.stroke = 'none';
      } else if (state === 'chosen') {
        node.style.fill = 'var(--signal)';
        node.style.stroke = 'none';
      } else {
        node.style.fill = 'var(--cell-idle)';
        node.style.stroke = 'var(--rule-soft)';
      }
    }

    /*
     * Group the flat candidate list back into the ten channels, so each row
     * can show the state of the actual links rather than of combinations.
     */
    function digest(candidates) {
      var byChannel = {};
      candidates.forEach(function (c) {
        var row = byChannel[c.channel] || (byChannel[c.channel] = {
          lineLink: c.lineLink, junctors: {}, trunkLinks: {}, usable: 0
        });
        row.junctors[c.junctor.id] = c.junctor.idle;
        row.trunkLinks[c.trunkLink.vertical] = {
          idle: c.trunkLink.idle, appearance: c.trunkLink.appearance
        };
        if (c.usable) row.usable++;
      });
      return byChannel;
    }

    function show(hunt, opts) {
      opts = opts || {};
      var byChannel = digest(hunt.candidates || []);
      var chosen = hunt.found ? hunt.found.path : null;
      var usableTotal = 0, total = 0;

      rows.forEach(function (row) {
        var data = byChannel[row.ch];
        row.trace.setAttribute('opacity', 0);

        if (!data) {
          paint(row.lineLink, 'idle');
          row.junctors.forEach(function (c) { paint(c, 'idle'); });
          row.trunkLinks.forEach(function (c) { paint(c, 'idle'); });
          row.count.textContent = '';
          row.group.setAttribute('opacity', 0.35);
          return;
        }

        var isChosen = chosen && chosen.channel === row.ch;
        var junctorIds = Object.keys(data.junctors).map(Number).sort(function (a, b) { return a - b; });
        var trunkVerts = Object.keys(data.trunkLinks).map(Number).sort(function (a, b) { return a - b; });

        paint(row.lineLink,
          !data.lineLink.idle ? 'busy'
            : (isChosen ? 'chosen' : 'idle'));

        row.junctors.forEach(function (cellNode, i) {
          var id = junctorIds[i];
          if (id === undefined) { paint(cellNode, 'idle'); cellNode.setAttribute('opacity', 0.25); return; }
          cellNode.setAttribute('opacity', 1);
          var isThe = isChosen && chosen.junctor.id === id;
          paint(cellNode, isThe ? 'chosen' : (data.junctors[id] ? 'idle' : 'busy'));
        });

        row.trunkLinks.forEach(function (cellNode, i) {
          var v = trunkVerts[i];
          if (v === undefined) { paint(cellNode, 'idle'); return; }
          var isThe = isChosen && chosen.trunkLink.vertical === v;
          paint(cellNode, isThe ? 'chosen' : (data.trunkLinks[v].idle ? 'idle' : 'busy'));
        });

        total += 10;
        usableTotal += data.usable;
        row.count.textContent = data.usable ? String(data.usable) : '0';
        row.count.setAttribute('class', data.usable ? 'lbl' : '');
        row.count.style.fill = data.usable ? '' : 'var(--busy)';
        // Dim a dead channel, but not so far that its held links stop reading
        // as the same red used everywhere else.
        row.group.setAttribute('opacity', data.usable ? 1 : 0.78);

        if (isChosen) {
          var jIndex = junctorIds.indexOf(chosen.junctor.id);
          var tIndex = trunkVerts.indexOf(chosen.trunkLink.vertical);
          var jx = X_JCT + Math.max(jIndex, 0) * (W_JCT + GAP_JCT) + W_JCT / 2;
          var tx = X_TL + Math.max(tIndex, 0) * (W_TL + GAP_TL) + W_TL / 2;
          row.trace.setAttribute('d',
            'M' + X_LL + ' ' + row.y + ' H' + (X_LL + W_LL) +
            ' M' + (X_LL + W_LL) + ' ' + row.y + ' H' + jx +
            ' M' + jx + ' ' + row.y + ' H' + tx +
            ' M' + tx + ' ' + row.y + ' H' + (X_TL + W_TL * 2 + GAP_TL + 12));
          row.trace.setAttribute('opacity', 1);
          row.group.setAttribute('opacity', 1);
        }
      });

      if (opts.summary === false) {
        summary.textContent = '';
      } else if (chosen) {
        summary.textContent = total + ' candidate paths tested together · ' +
          usableTotal + ' idle · channel ' + chosen.channel + ' taken';
        summary.setAttribute('class', 'hot');
      } else {
        summary.textContent = total + ' candidate paths tested together · ' +
          usableTotal + ' idle · ' + (hunt.failure === 'no-idle-terminal'
            ? 'all trunks busy' : 'no path — call blocked');
        summary.setAttribute('class', usableTotal ? 'lbl-b' : 'hot');
      }

      return { total: total, usable: usableTotal, chosen: chosen };
    }

    function reset() {
      rows.forEach(function (row) {
        paint(row.lineLink, 'idle');
        row.junctors.forEach(function (c) { paint(c, 'idle'); c.setAttribute('opacity', 1); });
        row.trunkLinks.forEach(function (c) { paint(c, 'idle'); });
        row.count.textContent = '';
        row.trace.setAttribute('opacity', 0);
        row.group.setAttribute('opacity', 1);
      });
      summary.textContent = '';
    }

    return { show: show, reset: reset };
  }

  XB.ui = XB.ui || {};
  XB.ui.channelLadder = channelLadder;
})(window.XB = window.XB || {});
