/*
 * Engine tests. Run with: node test/engine.test.js
 *
 * The point of these is the claim the site makes: that the path hunt is real.
 * If the fabric can be exhausted, if held paths genuinely block later calls,
 * and if releasing gives the links back, then the pictures on the page are
 * showing something true.
 */
'use strict';

global.window = {};
require('../src/engine/config.js');
require('../src/engine/fabric.js');
require('../src/engine/marker.js');
require('../src/engine/office.js');

var XB = global.window.XB;
var assert = require('assert');

var passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (err) { failed++; console.log('  FAIL ' + name + '\n       ' + err.message); }
}

// Deterministic PRNG so failures are reproducible.
function seeded(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

console.log('\nfabric construction');

test('office arithmetic closes: junctors have a home on both ends', function () {
  var office = XB.Office.create(XB.config, seeded(1));
  var d = XB.config.derived;
  assert.strictEqual(office.junctors.length, d.totalJunctors, 'junctor count');
  assert.strictEqual(d.totalJunctors,
    XB.config.trunkLinkFrames * 200,
    'LLF junctors must exactly fill the TLF junctor appearances');

  // No two junctors may share a vertical on either end.
  var llfSeen = {}, tlfSeen = {};
  office.junctors.forEach(function (j) {
    var a = j.llf + ':' + j.llfJunctorSwitch + ':' + j.llfVertical;
    var b = j.tlf + ':' + j.tlfJunctorSwitch + ':' + j.tlfVertical;
    assert.ok(!llfSeen[a], 'duplicate LLF vertical ' + a);
    assert.ok(!tlfSeen[b], 'duplicate TLF vertical ' + b);
    llfSeen[a] = tlfSeen[b] = true;
  });
});

test('junctor grouping: every LLF reaches every TLF', function () {
  var office = XB.Office.create(XB.config, seeded(2));
  var counts = {};
  office.junctors.forEach(function (j) {
    var key = j.llf + '->' + j.tlf;
    counts[key] = (counts[key] || 0) + 1;
  });
  for (var f = 0; f < XB.config.lineLinkFrames; f++) {
    for (var t = 0; t < XB.config.trunkLinkFrames; t++) {
      assert.strictEqual(counts[f + '->' + t], XB.config.derived.junctorsPerGroup,
        'group size for LLF ' + f + ' -> TLF ' + t);
    }
  }
});

test('every line has a unique equipment location and directory number', function () {
  var office = XB.Office.create(XB.config, seeded(3));
  var lens = {}, dns = {};
  office.lines.forEach(function (line) {
    var len = line.llf + ':' + line.lineSwitch + ':' + line.vertical;
    assert.ok(!lens[len], 'two lines at ' + len);
    assert.ok(!dns[line.dn], 'two lines with ' + line.dn);
    lens[len] = dns[line.dn] = true;
  });
  assert.strictEqual(office.lines.length, XB.config.derived.totalLines);
});

test('bay 0 line switches reserve their low verticals for the junctor half', function () {
  var office = XB.Office.create(XB.config, seeded(4));
  office.lines.forEach(function (line) {
    if (line.bay === 0) {
      assert.ok(line.vertical >= 10,
        'bay 0 line landed on vertical ' + line.vertical + ', which belongs to the junctor switch');
    }
  });
});

console.log('\npath hunt');

test('an idle office offers 100 candidate paths to any terminal', function () {
  var office = XB.Office.create(XB.config, seeded(5));
  var line = office.lines[0];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];
  var candidates = XB.Marker.enumeratePaths(office, line, register);

  // 10 channels x 5 junctors in the group x 2 trunk link appearances
  assert.strictEqual(candidates.length, 100, 'candidate count');
  assert.ok(candidates.every(function (c) { return c.usable; }),
    'all candidates should be usable in an empty office');
});

test('the three links are tested together, not one after another', function () {
  var office = XB.Office.create(XB.config, seeded(6));
  var line = office.lines[0];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];

  // Busy every junctor on channel 3 that could serve this call.
  office.junctors.forEach(function (j) {
    if (j.llf === line.llf && j.channel === 3 && j.tlf === register.tlf) {
      j.state = XB.Fabric.BUSY;
    }
  });

  var candidates = XB.Marker.enumeratePaths(office, line, register);
  var channel3 = candidates.filter(function (c) { return c.channel === 3; });
  assert.ok(channel3.length > 0, 'channel 3 still enumerated');
  assert.ok(channel3.every(function (c) { return !c.usable; }),
    'channel 3 must be unusable when its junctors are held');
  assert.ok(channel3.every(function (c) { return c.lineLink.idle; }),
    'the line link is still idle -- a step office would have already committed to it');

  var chosen = XB.Marker.selectPath(candidates, 3);
  assert.ok(chosen, 'a path should still be found on another channel');
  assert.notStrictEqual(chosen.channel, 3, 'must not choose the blocked channel');
});

test('holding a path removes exactly its three links from the pool', function () {
  var office = XB.Office.create(XB.config, seeded(7));
  var line = office.lines[5];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];

  var before = XB.Fabric.census(office);
  var path = XB.Marker.selectPath(XB.Marker.enumeratePaths(office, line, register), 0);
  var held = XB.Marker.closePath(office, line, path, register);
  var during = XB.Fabric.census(office);

  assert.strictEqual(during.junctorsBusy - before.junctorsBusy, 1, 'one junctor');
  assert.strictEqual(during.lineLinksBusy - before.lineLinksBusy, 1, 'one line link');
  assert.strictEqual(during.trunkLinksBusy - before.trunkLinksBusy, 1, 'one trunk link');
  assert.strictEqual(during.registersBusy - before.registersBusy, 1, 'one register');

  XB.Marker.releasePath(office, held);
  var after = XB.Fabric.census(office);
  assert.deepStrictEqual(
    [after.junctorsBusy, after.lineLinksBusy, after.trunkLinksBusy, after.registersBusy],
    [before.junctorsBusy, before.lineLinksBusy, before.trunkLinksBusy, before.registersBusy],
    'releasing must give every link back'
  );
});

test('a line switch level is shared, so one call blocks its neighbour', function () {
  var office = XB.Office.create(XB.config, seeded(8));
  var half = XB.config.lineSwitchesPerLLF / 2;

  assert.ok(XB.Fabric.isLineLinkIdle(office, 0, 0, 4), 'idle to start');
  XB.Fabric.holdLineLink(office, 0, 0, 4);
  assert.ok(!XB.Fabric.isLineLinkIdle(office, 0, 0, 4), 'held on its own switch');
  assert.ok(!XB.Fabric.isLineLinkIdle(office, 0, half, 4),
    'the multipled switch must see it as busy too');
  assert.ok(XB.Fabric.isLineLinkIdle(office, 0, 1, 4),
    'an unrelated switch is unaffected');
});

test('the fabric really can be exhausted', function () {
  var office = XB.Office.create(XB.config, seeded(9));
  var line = office.lines[0];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];

  // Busy every junctor from this frame to that frame. Nothing else touched.
  office.junctors.forEach(function (j) {
    if (j.llf === line.llf && j.tlf === register.tlf) j.state = XB.Fabric.BUSY;
  });

  var candidates = XB.Marker.enumeratePaths(office, line, register);
  assert.strictEqual(candidates.length, 100, 'candidates still enumerated');
  assert.strictEqual(XB.Marker.selectPath(candidates, 0), null,
    'no path may be found when the whole junctor group is held');
});

test('the marker spreads load instead of hammering channel 0', function () {
  var office = XB.Office.create(XB.config, seeded(10));
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];
  var seen = {};
  for (var r = 0; r < 10; r++) {
    var path = XB.Marker.selectPath(
      XB.Marker.enumeratePaths(office, office.lines[0], register), r
    );
    seen[path.channel] = true;
  }
  assert.ok(Object.keys(seen).length > 1,
    'rotating the preference must use more than one channel');
});

console.log('\nnumber group translation');

test('a directory number translates to a line equipment location', function () {
  var office = XB.Office.create(XB.config, seeded(11));
  var line = office.lines[42];
  var result = XB.Marker.translate(office, line.station);
  assert.ok(result.ok, 'translation succeeded');
  assert.strictEqual(result.lineId, line.id);
  assert.strictEqual(result.len.llf, line.llf);
  assert.strictEqual(result.len.vertical, line.vertical);
});

test('a vacant number is caught by the number group, not the fabric', function () {
  var office = XB.Office.create(XB.config, seeded(12));
  var result = XB.Marker.translate(office, 9999);
  assert.ok(!result.ok);
});

console.log('\ncall processing');

function runCall(office, calling, calledStation, rnd, limitMs) {
  var call = XB.Office.originate(office, calling, calledStation);
  var elapsed = 0;
  while (call.state !== 'done' && elapsed < (limitMs || 400000)) {
    XB.Office.step(office, 50, rnd);
    elapsed += 50;
  }
  return call;
}

test('an intraoffice call runs end to end and returns every link', function () {
  var rnd = seeded(13);
  var office = XB.Office.create(XB.config, rnd);
  var before = XB.Fabric.census(office);

  var calling = office.lines[0];
  var called = office.lines[600];
  var call = runCall(office, calling, called.station, rnd);

  assert.strictEqual(call.outcome, 'completed', 'call completed: ' + call.failureReason);
  assert.strictEqual(calling.state, 'idle', 'calling line restored');
  assert.strictEqual(called.state, 'idle', 'called line restored');

  var after = XB.Fabric.census(office);
  assert.strictEqual(after.junctorsBusy, before.junctorsBusy, 'junctors returned');
  assert.strictEqual(after.lineLinksBusy, before.lineLinksBusy, 'line links returned');
  assert.strictEqual(after.trunkLinksBusy, before.trunkLinksBusy, 'trunk links returned');
  assert.strictEqual(after.registersBusy, before.registersBusy, 'register returned');
  assert.strictEqual(after.intraofficeBusy, before.intraofficeBusy, 'intraoffice trunk returned');
  assert.ok(after.markersBusy === 0, 'no marker left seized');
});

test('the call-back really drops the dial tone path before ringing', function () {
  var rnd = seeded(14);
  var office = XB.Office.create(XB.config, rnd);
  var call = XB.Office.originate(office, office.lines[0], office.lines[700].station);

  var sawOriginating = false, sawCallback = false, registerFreedBeforeRinging = false;
  var elapsed = 0;
  while (call.state !== 'done' && elapsed < 400000) {
    XB.Office.step(office, 25, rnd);
    elapsed += 25;
    if (call.dialingChannel) sawOriginating = true;
    if (call.state === 'ringing') {
      sawCallback = sawCallback || call.dialingChannel === null;
      registerFreedBeforeRinging = call.dialingChannel === null &&
        call.originatingChannel !== null && call.terminatingChannel !== null;
      break;
    }
  }

  assert.ok(sawOriginating, 'the call must first hold a path to a register');
  assert.ok(sawCallback, 'the originating path must be gone by the time it rings');
  assert.ok(registerFreedBeforeRinging,
    'the talking path must exist while the dial tone path does not');
  assert.ok(call.log.some(function (e) { return e.tag === 'callback'; }),
    'the call-back should be narrated');
});

/*
 * The Ed Bulletin's order, sketches 11 and 12. The marker closes the
 * TERMINATING channel first, and only then goes back for the originating
 * channel -- releasing the dialing channel in between selecting it and
 * closing it. Getting this backwards would still produce a working call,
 * which is exactly why it needs a test.
 */
test('terminating channel is closed before the originating channel', function () {
  var rnd = seeded(31);
  var office = XB.Office.create(XB.config, rnd);
  var call = runCall(office, office.lines[10], office.lines[900].station, rnd);
  assert.strictEqual(call.outcome, 'completed', call.failureReason);

  var text = call.log.map(function (e) { return e.text; });
  function indexOf(pattern) {
    for (var i = 0; i < text.length; i++) if (pattern.test(text[i])) return i;
    return -1;
  }

  var terminating = indexOf(/Sketch 11 — terminating channel closed/);
  var released = indexOf(/Sketch 12 — dialing channel and originating register released/);
  var originating = indexOf(/Sketch 12 — originating channel closed/);

  assert.ok(terminating >= 0, 'terminating channel is logged');
  assert.ok(released >= 0, 'dialing channel release is logged');
  assert.ok(originating >= 0, 'originating channel is logged');
  assert.ok(terminating < released,
    'the terminating channel must be up before the dialing channel is released');
  assert.ok(released < originating,
    'the dialing channel must be released before the originating channel closes');
});

test('the dialing channel line link can be reused for the originating channel', function () {
  var rnd = seeded(32);
  var office = XB.Office.create(XB.config, rnd);
  var reused = 0, completed = 0;

  for (var i = 0; i < 40; i++) {
    var call = runCall(office, office.lines[i * 7], office.lines[600 + i].station, rnd);
    if (call.outcome !== 'completed') continue;
    completed++;
    if (call.log.some(function (e) { return /line link reused/.test(e.text); })) reused++;
  }

  assert.ok(completed > 20, 'enough calls completed: ' + completed);
  assert.ok(reused > 0,
    'the line link should sometimes be reused, as the bulletin describes');
});

test('calling a busy line gets busy tone, not a wedged path', function () {
  var rnd = seeded(15);
  var office = XB.Office.create(XB.config, rnd);
  var before = XB.Fabric.census(office);

  var victim = office.lines[300];
  victim.state = 'talking';                        // busy by other means

  var call = runCall(office, office.lines[0], victim.station, rnd);
  assert.strictEqual(call.outcome, 'blocked');
  assert.ok(/busy/i.test(call.failureReason), 'reason mentions busy: ' + call.failureReason);

  victim.state = 'idle';
  var after = XB.Fabric.census(office);
  assert.strictEqual(after.junctorsBusy, before.junctorsBusy, 'no junctor left held');
  assert.strictEqual(after.registersBusy, before.registersBusy, 'register handed back');
});

test('blocking emerges from load rather than being scripted', function () {
  var rnd = seeded(16);
  var office = XB.Office.create(XB.config, rnd);

  // Twenty minutes of an implausibly bad afternoon.
  for (var i = 0; i < 24000; i++) {
    XB.Office.generateTraffic(office, 50, 240, rnd);
    XB.Office.step(office, 50, rnd);
  }

  assert.ok(office.stats.attempts > 100, 'traffic was offered: ' + office.stats.attempts);
  assert.ok(office.stats.blocked > 0,
    'a heavily overloaded office should block some calls');
  assert.ok(office.stats.completed > 0,
    'but it should still be completing calls: ' + office.stats.completed);

  var census = XB.Fabric.census(office);
  assert.ok(census.junctorsBusy <= census.junctorsTotal, 'junctor count sane');
  assert.ok(census.lineLinksBusy <= census.lineLinksTotal, 'line link count sane');
});

/*
 * Grade of service. The office is engineered, not arbitrary: 100 intraoffice
 * trunks carry about 86 erlangs at P.01, and with a mean holding time near
 * 107 seconds across 1120 lines that lands the busy hour at roughly 2.5 calls
 * per line per hour. These two tests pin that engineering down, so if anyone
 * later changes the trunk mix or the holding times the sums have to be redone
 * rather than silently drifting.
 */
test('a quiet evening blocks nothing at all', function () {
  var rnd = seeded(17);
  var office = XB.Office.create(XB.config, rnd);
  for (var i = 0; i < 18000; i++) {
    XB.Office.generateTraffic(office, 50, 1, rnd);
    XB.Office.step(office, 50, rnd);
  }
  assert.ok(office.stats.completed > 100, 'calls completed: ' + office.stats.completed);
  assert.strictEqual(office.stats.blocked, 0,
    'a quiet office should not block: ' + office.stats.blocked);
});

test('the busy hour holds a reasonable grade of service', function () {
  var rnd = seeded(23);
  var office = XB.Office.create(XB.config, rnd);
  for (var i = 0; i < 24000; i++) {
    XB.Office.generateTraffic(office, 50, 2.5, rnd);
    XB.Office.step(office, 50, rnd);
  }
  var blocking = office.stats.blocked / office.stats.attempts;
  assert.ok(office.stats.attempts > 400, 'enough traffic offered');
  assert.ok(blocking < 0.05,
    'busy hour blocking should stay low, got ' + (blocking * 100).toFixed(1) + '%');
});

test('links never leak over a long run', function () {
  var rnd = seeded(18);
  var office = XB.Office.create(XB.config, rnd);
  for (var i = 0; i < 40000; i++) {
    XB.Office.generateTraffic(office, 50, 10, rnd);
    XB.Office.step(office, 50, rnd);
  }
  // Let everything in flight finish, with no new traffic offered.
  for (var j = 0; j < 20000; j++) XB.Office.step(office, 50, rnd);

  var census = XB.Fabric.census(office);
  assert.strictEqual(census.junctorsBusy, 0, 'junctors all returned');
  assert.strictEqual(census.lineLinksBusy, 0, 'line links all returned');
  assert.strictEqual(census.trunkLinksBusy, 0, 'trunk links all returned');
  assert.strictEqual(census.registersBusy, 0, 'registers all returned');
  assert.strictEqual(census.intraofficeBusy, 0, 'intraoffice trunks all returned');
  assert.strictEqual(census.linesBusy, 0, 'every line back on hook');
  assert.strictEqual(census.markersBusy, 0, 'every marker released');
});

console.log('\n' + passed + ' passed, ' + failed + ' failed\n');
process.exit(failed ? 1 : 0);
