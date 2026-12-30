/*
 * The path hunt, drawn as a channel ladder.
 *
 * Ten rows, one per channel NUMBER. On each row sits the line link that
 * number names on the calling line's line switch, and the five channels that
 * share the number — each one a junctor paired with the trunk link its wiring
 * implies.
 *
 * So a row is not a list of independent choices. The line link is common to
 * all five channels in it; pick any of them and the trunk link comes with it.
 * That is why the whole picture fits on one screen: 50 channels, every one of
 * them a complete path from the line to the outlet.
 *
 * The marker tests ten at a time (BSP 2.34), which the shading shows: the
 * channels in the round that found a path are drawn at full strength, the
 * rounds the marker never needed are dimmed.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var svg = d.svg;

  var ROW_H = 30, HEAD_H = 54;
  var X_CH = 4, X_LL = 54, W_LL = 68;
  var X_GRP = 146, W_CELL = 15, GAP_CELL = 3, GAP_GRP = 10;
  var GRP_W = W_CELL * 2 + GAP_CELL;              // junctor + trunk link
  var PER_ROW = 5;
  var X_CNT = X_GRP + PER_ROW * (GRP_W + GAP_GRP) + 6;
  var WIDTH = X_CNT + 46;

  function channelLadder(mount) {
    var rows = [];
    var root = svg('svg', {
      viewBox: '0 0 ' + WIDTH + ' ' + (HEAD_H + ROW_H * 10 + 18),
      role: 'img',
      'aria-label': 'Path hunt ladder: ten channel numbers, each with its line link and five channels'
    });

    root.appendChild(svg('text', { x: X_CH, y: 16, class: 'lbl', text: 'CH' }));
    root.appendChild(svg('text', { x: X_LL, y: 16, class: 'lbl', text: 'LINE LINK' }));
    root.appendChild(svg('text', { x: X_GRP, y: 16, class: 'lbl', text: 'FIVE CHANNELS ON THIS NUMBER' }));
    root.appendChild(svg('text', { x: X_CNT, y: 16, class: 'lbl', text: 'IDLE' }));

    root.appendChild(svg('text', { x: X_LL, y: 30, text: 'LINE SW HORIZ' }));
    root.appendChild(svg('text', { x: X_GRP, y: 30, text: 'JUNCTOR · TRUNK LINK' }));

    root.appendChild(svg('path', { d: 'M0 ' + (HEAD_H - 12) + ' H' + WIDTH, class: 'svg-rule' }));

    for (var ch = 0; ch < 10; ch++) rows.push(buildRow(root, ch));

    var summary = svg('text', { x: 0, y: HEAD_H + ROW_H * 10 + 12, class: 'lbl-b', text: '' });
    summary.setAttribute('font-size', '10');
    root.appendChild(summary);

    d.mount(mount, root);

    function buildRow(parent, ch) {
      var mid = HEAD_H + ch * ROW_H + ROW_H / 2 - 6;
      var g = svg('g', null);

      g.appendChild(svg('text', { x: X_CH, y: mid + 4, class: 'lbl', text: String(ch) }));
      g.appendChild(svg('path', {
        d: 'M' + X_LL + ' ' + mid + ' H' + (X_CNT - 10), class: 'svg-soft'
      }));

      var lineLink = cell(X_LL, mid - 8, W_LL, 16);
      g.appendChild(lineLink);

      var groups = [];
      for (var i = 0; i < PER_ROW; i++) {
        var gx = X_GRP + i * (GRP_W + GAP_GRP);
        var junctor = cell(gx, mid - 8, W_CELL, 16);
        var trunk = cell(gx + W_CELL + GAP_CELL, mid - 8, W_CELL, 16);
        g.appendChild(junctor);
        g.appendChild(trunk);
        groups.push({ junctor: junctor, trunk: trunk, x: gx });
      }

      var count = svg('text', { x: X_CNT, y: mid + 4, text: '' });
      g.appendChild(count);

      var trace = svg('path', { d: '', class: 'wire--live', opacity: 0 });
      trace.style.transition = 'opacity 260ms ease';
      g.appendChild(trace);

      parent.appendChild(g);
      return { ch: ch, y: mid, group: g, lineLink: lineLink, groups: groups, count: count, trace: trace };
    }

    function cell(x, y, w, h) {
      var r = svg('rect', { x: x, y: y, width: w, height: h, rx: 2, class: 'xpt' });
      r.style.transition = 'fill 220ms ease, stroke 220ms ease, opacity 220ms ease';
      return r;
    }

    /* Inline style, not the fill attribute: the .xpt class rule would win. */
    function paint(node, state) {
      if (state === 'busy') { node.style.fill = 'var(--busy)'; node.style.stroke = 'none'; }
      else if (state === 'chosen') { node.style.fill = 'var(--signal)'; node.style.stroke = 'none'; }
      else { node.style.fill = 'var(--cell-idle)'; node.style.stroke = 'var(--rule-soft)'; }
    }

    function show(hunt) {
      var channels = hunt.channels || [];
      var chosen = hunt.found ? hunt.found.path : null;

      var byNumber = {};
      channels.forEach(function (c) {
        (byNumber[c.channel] || (byNumber[c.channel] = [])).push(c);
      });

      var idleTotal = 0;

      rows.forEach(function (row) {
        var list = (byNumber[row.ch] || []).slice()
          .sort(function (a, b) { return a.junctorId - b.junctorId; });
        row.trace.setAttribute('opacity', 0);

        if (!list.length) {
          paint(row.lineLink, 'idle');
          row.groups.forEach(function (gp) {
            paint(gp.junctor, 'idle'); paint(gp.trunk, 'idle');
            gp.junctor.style.opacity = 0.25; gp.trunk.style.opacity = 0.25;
          });
          row.count.textContent = '';
          row.group.setAttribute('opacity', 0.35);
          return;
        }

        var isChosenRow = chosen && chosen.channel === row.ch;
        var lineLinkIdle = list[0].lineLink.idle;
        paint(row.lineLink, !lineLinkIdle ? 'busy' : (isChosenRow ? 'chosen' : 'idle'));

        var rowIdle = 0;
        row.groups.forEach(function (gp, i) {
          var c = list[i];
          if (!c) {
            paint(gp.junctor, 'idle'); paint(gp.trunk, 'idle');
            gp.junctor.style.opacity = 0.25; gp.trunk.style.opacity = 0.25;
            return;
          }
          gp.junctor.style.opacity = 1; gp.trunk.style.opacity = 1;
          var isThe = chosen && chosen.junctorId === c.junctorId;
          if (c.idle) rowIdle++;
          paint(gp.junctor, isThe ? 'chosen' : (c.junctor.idle ? 'idle' : 'busy'));
          paint(gp.trunk, isThe ? 'chosen' : (c.trunkLink.idle ? 'idle' : 'busy'));
          if (isThe) {
            row.trace.setAttribute('d',
              'M' + X_LL + ' ' + row.y + ' H' + (gp.x + GRP_W));
            row.trace.setAttribute('opacity', 1);
          }
        });

        idleTotal += rowIdle;
        row.count.textContent = String(rowIdle);
        row.count.style.fill = rowIdle ? '' : 'var(--busy)';
        row.count.setAttribute('class', rowIdle ? 'lbl' : '');
        row.group.setAttribute('opacity', rowIdle ? 1 : 0.78);
      });

      var total = channels.length;
      if (chosen) {
        summary.textContent = total + ' channels · ' + idleTotal + ' idle · ch ' +
          chosen.channel + ' on junctor ' + chosen.junctorId + ' · ' +
          hunt.rounds + (hunt.rounds === 1 ? ' test of ten' : ' tests of ten');
        summary.setAttribute('class', 'hot');
      } else if (total) {
        summary.textContent = total + ' channels · none idle after ' + hunt.rounds +
          ' tests · blocked';
        summary.setAttribute('class', 'hot');
      } else {
        summary.textContent = '';
      }

      return { total: total, idle: idleTotal, chosen: chosen, rounds: hunt.rounds };
    }

    function reset() {
      rows.forEach(function (row) {
        paint(row.lineLink, 'idle');
        row.groups.forEach(function (gp) {
          paint(gp.junctor, 'idle'); paint(gp.trunk, 'idle');
          gp.junctor.style.opacity = 1; gp.trunk.style.opacity = 1;
        });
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
