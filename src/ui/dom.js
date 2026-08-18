/* Small DOM and SVG helpers. No framework — the diagrams are the app. */
(function (XB) {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    apply(node, attrs);
    append(node, children);
    return node;
  }

  function svg(tag, attrs, children) {
    var node = document.createElementNS(SVGNS, tag);
    apply(node, attrs, true);
    append(node, children);
    return node;
  }

  function apply(node, attrs, isSvg) {
    if (!attrs) return;
    Object.keys(attrs).forEach(function (key) {
      var value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key === 'text') { node.textContent = value; return; }
      if (key === 'html') { node.innerHTML = value; return; }
      if (key === 'class') { node.setAttribute('class', value); return; }
      if (key.slice(0, 2) === 'on' && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
        return;
      }
      if (!isSvg && key in node && key !== 'list' && typeof value !== 'object') {
        try { node[key] = value; return; } catch (e) { /* fall through */ }
      }
      node.setAttribute(key, value);
    });
  }

  function append(node, children) {
    if (children === null || children === undefined) return;
    (Array.isArray(children) ? children : [children]).forEach(function (child) {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === 'object' ? child : document.createTextNode(child));
    });
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function mount(node, children) { clear(node); append(node, children); return node; }

  function $(selector, scope) { return (scope || document).querySelector(selector); }

  /* A labelled tick along an axis of a drawing. */
  function tick(x, y, label, anchor) {
    return svg('text', {
      x: x, y: y, 'text-anchor': anchor || 'middle', text: label
    });
  }

  /* Format engine milliseconds as the office clock: seconds to one decimal. */
  function clock(ms) { return (ms / 1000).toFixed(1).padStart(5, ' ') + 's'; }

  /*
   * Run a callback on each animation frame while the page is visible, and
   * only while the element is on screen. Keeps five simulations from fighting
   * over the main thread when only one of them is being looked at.
   */
  function ticker(element, onFrame) {
    var running = false, raf = 0, last = 0, visible = false;

    var observer = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.01 });
    observer.observe(element);

    document.addEventListener('visibilitychange', sync);

    var wanted = false;
    function sync() {
      var should = wanted && visible && !document.hidden;
      if (should === running) return;
      running = should;
      if (running) { last = performance.now(); raf = requestAnimationFrame(frame); }
      else { cancelAnimationFrame(raf); }
    }

    function frame(now) {
      if (!running) return;
      var dt = Math.min(now - last, 250);
      last = now;
      onFrame(dt);
      raf = requestAnimationFrame(frame);
    }

    return {
      start: function () { wanted = true; sync(); },
      stop: function () { wanted = false; sync(); },
      get running() { return wanted; }
    };
  }

  XB.dom = {
    el: el, svg: svg, clear: clear, mount: mount, $: $,
    tick: tick, clock: clock, ticker: ticker
  };
})(window.XB = window.XB || {});
