/*
 * The sheet index.
 *
 * Eighteen sheets is a drawing set, and a drawing set has two things this page
 * was missing: a title block telling you which sheet you are on, and an index
 * listing all of them. This builds both out of the titleblocks already in the
 * markup, so adding a sheet needs no change here.
 */
(function (XB) {
  'use strict';

  var d = XB.dom;
  var el = d.el;

  function readSheets() {
    var out = [];
    var nodes = document.querySelectorAll('.sheet');
    Array.prototype.forEach.call(nodes, function (node) {
      var tb = node.querySelector('.titleblock');
      var no = tb && tb.querySelector('.sheetno');
      var spans = tb ? tb.querySelectorAll('span') : [];
      out.push({
        node: node,
        id: node.id,
        no: no ? no.textContent.replace(/sheet\s*/i, '') : '00',
        title: spans.length > 1 ? spans[1].textContent : 'Cover',
        ref: spans.length > 2 ? spans[2].textContent : '',
        isHero: node.classList.contains('hero')
      });
    });
    return out;
  }

  function initNav() {
    var sheets = readSheets();
    if (sheets.length < 2) return;

    var open = false;
    var current = 0;
    var lastFocus = null;

    /* ---- the floating title block ---- */

    var tabNo = el('span', { class: 'deck__no', text: sheets[0].no });
    var tabTitle = el('span', { class: 'deck__title', text: sheets[0].title });

    var tab = el('button', {
      type: 'button', class: 'deck__tab',
      'aria-expanded': 'false', 'aria-controls': 'deck-index',
      onclick: function () { toggle(!open); }
    }, [tabNo, tabTitle, el('span', { class: 'deck__hint', text: 'INDEX' })]);

    /* ---- the index itself ---- */

    var links = [];
    var list = el('ol', { class: 'deck__list' }, sheets.map(function (s, i) {
      var a = el('a', {
        class: 'deck__item', href: '#' + s.id,
        onclick: function () { toggle(false); }
      }, [
        el('span', { class: 'deck__itemno', text: s.no }),
        el('span', { class: 'deck__itemtitle', text: s.title }),
        el('span', { class: 'deck__itemref', text: s.ref })
      ]);
      links.push(a);
      return el('li', null, [a]);
    }));

    var panel = el('div', {
      class: 'deck__index', id: 'deck-index', role: 'dialog',
      'aria-label': 'Sheet index', 'aria-modal': 'false', hidden: 'hidden'
    }, [
      el('div', { class: 'deck__indexhead' }, [
        el('span', { text: 'No. 5 Crossbar \u00B7 sheet index' }),
        el('span', { class: 'deck__keys', text: '[ and ] step through' }),
        el('button', {
          type: 'button', class: 'deck__close', 'aria-label': 'Close the index',
          text: '\u2715', onclick: function () { toggle(false); }
        })
      ]),
      list
    ]);

    var bar = el('i', { class: 'deck__bar' });
    var progress = el('div', {
      class: 'deck__progress', role: 'presentation'
    }, [bar]);

    var nav = el('nav', { class: 'deck', 'aria-label': 'Sheets' },
      [progress, panel, tab]);
    document.body.appendChild(nav);

    function toggle(next) {
      open = next;
      tab.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        lastFocus = document.activeElement;
        panel.removeAttribute('hidden');
        nav.classList.add('is-open');
        // let the panel paint before moving focus, so the scroll lands right
        requestAnimationFrame(function () {
          (links[current] || links[0]).focus();
        });
      } else {
        nav.classList.remove('is-open');
        panel.setAttribute('hidden', 'hidden');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      }
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) { toggle(false); return; }
      // bracket keys step through the set, the way a drawing set flips
      if (open || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target.tagName;
      if (t === 'INPUT' || t === 'TEXTAREA' || e.target.isContentEditable) return;
      if (e.key === '[' || e.key === ']') {
        var to = current + (e.key === ']' ? 1 : -1);
        if (to >= 0 && to < sheets.length) {
          e.preventDefault();
          sheets[to].node.scrollIntoView({ block: 'start' });
        }
      }
    });

    /* ---- which sheet are we on ---- */

    var queued = false;
    function measure() {
      queued = false;
      var mark = window.innerHeight * 0.3;
      var found = 0;
      for (var i = 0; i < sheets.length; i++) {
        if (sheets[i].node.getBoundingClientRect().top <= mark) found = i;
      }
      if (found !== current) {
        current = found;
        var s = sheets[current];
        tabNo.textContent = s.no;
        tabTitle.textContent = s.title;
        links.forEach(function (a, i) {
          a.setAttribute('aria-current', i === current ? 'true' : 'false');
        });
      }
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.width = (pct * 100).toFixed(2) + '%';
    }
    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(measure);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    measure();
  }

  XB.ui = XB.ui || {};
  XB.ui.initNav = initNav;
})(window.XB = window.XB || {});
