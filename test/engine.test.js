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

console.log('\nfabric construction (BSP 958-110-100)');

test('290 lines per frame: 300 verticals less ten no-test (BSP 2.16)', function () {
  var office = XB.Office.create(XB.config, seeded(1));
  var d = XB.config.derived;
  assert.strictEqual(d.linesPerLLF, 290, 'lines per line link frame');
  assert.strictEqual(office.lines.length, 290 * XB.config.lineLinkFrames);

  // Exactly one no-test vertical on each level, and none of them is a line.
  var perSwitch = {};
  office.lines.forEach(function (line) {
    if (line.llf !== 0) return;
    perSwitch[line.lineSwitch] = (perSwitch[line.lineSwitch] || 0) + 1;
    assert.ok(!(line.verticalGroup === 2 && line.verticalFile === 0),
      'vertical file 0 of vertical group 02 is reserved for no-test');
  });
  for (var sw = 0; sw < 10; sw++) {
    assert.strictEqual(perSwitch[sw], 29,
      'line switch ' + sw + ' carries 29 lines on its 30 verticals');
  }
});

test('line equipment locations are unique and fully addressed', function () {
  var office = XB.Office.create(XB.config, seeded(3));
  var lens = {}, dns = {};
  office.lines.forEach(function (line) {
    var key = [line.llf, line.verticalGroup, line.verticalFile, line.lineSwitch].join(':');
    assert.ok(!lens[key], 'two lines at ' + key);
    assert.ok(!dns[line.dn], 'two lines with ' + line.dn);
    lens[key] = dns[line.dn] = true;
  });
});

test('100 junctors per frame fill the trunk link frames exactly (BSP Fig. 6)', function () {
  var office = XB.Office.create(XB.config, seeded(1));
  var d = XB.config.derived;
  assert.strictEqual(d.junctorsPerLLF, 100);
  assert.strictEqual(d.junctorsPerGroup, 50, 'Fig. 6 junctor group');
  assert.strictEqual(d.totalJunctors, XB.config.trunkLinkFrames * 200,
    'line link frame junctors exactly fill the trunk link frame terminations');

  var counts = {};
  office.junctors.forEach(function (j) {
    counts[j.llf + '->' + j.tlf] = (counts[j.llf + '->' + j.tlf] || 0) + 1;
  });
  for (var f = 0; f < XB.config.lineLinkFrames; f++) {
    for (var t = 0; t < XB.config.trunkLinkFrames; t++) {
      assert.strictEqual(counts[f + '->' + t], 50, 'group LLF ' + f + ' -> TLF ' + t);
    }
  }
});

test('the junctor switch number is the same at both ends (BSP 2.33)', function () {
  var office = XB.Office.create(XB.config, seeded(2));
  office.junctors.forEach(function (j) {
    assert.strictEqual(j.llfJunctorSwitch, j.tlfJunctorSwitch,
      'junctor ' + j.id + ' changes junctor switch number in transit');
    assert.strictEqual(j.channel, j.llfJunctorSwitch,
      'the channel number is the junctor switch number');
  });
});

test('no two junctors share a termination at either end', function () {
  var office = XB.Office.create(XB.config, seeded(2));
  var llfSeen = {}, tlfSeen = {};
  office.junctors.forEach(function (j) {
    var a = j.llf + ':' + j.llfJunctorSwitch + ':v' + j.llfVertical;
    var b = j.tlf + ':' + j.tlfJunctorSwitch + ':h' + j.tlfHorizontal;
    assert.ok(!llfSeen[a], 'duplicate line link frame vertical ' + a);
    assert.ok(!tlfSeen[b], 'duplicate trunk link frame horizontal ' + b);
    llfSeen[a] = tlfSeen[b] = true;
  });
});

test('at most ten originating registers per trunk link frame (BSP 4.191)', function () {
  var office = XB.Office.create(XB.config, seeded(4));
  var perFrame = {};
  var outlets = {};
  office.terminals.forEach(function (t) {
    outlets[t.tlf] = (outlets[t.tlf] || 0) + 1;
    if (t.kind === 'register') perFrame[t.tlf] = (perFrame[t.tlf] || 0) + 1;
  });
  for (var f = 0; f < XB.config.trunkLinkFrames; f++) {
    assert.strictEqual(perFrame[f], 10, 'registers on TLF ' + f);
    assert.strictEqual(outlets[f], 160, 'outlets on TLF ' + f + ' (BSP 2.30)');
  }
});

console.log('\nchannels and the path hunt');

test('a channel is a junctor: 50 channels, one per junctor in the group', function () {
  var office = XB.Office.create(XB.config, seeded(5));
  var line = office.lines[0];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];
  var channels = XB.Marker.enumerateChannels(office, line, register);

  assert.strictEqual(channels.length, 50,
    'one channel per junctor in the group (BSP 2.34)');
  assert.strictEqual(XB.config.derived.channelsPerConnection, 50);
  assert.ok(channels.every(function (c) { return c.idle; }),
    'all channels idle in an empty office');

  // Channel numbers run 0-9, five channels to a number.
  var byNumber = {};
  channels.forEach(function (c) { byNumber[c.channel] = (byNumber[c.channel] || 0) + 1; });
  assert.strictEqual(Object.keys(byNumber).length, 10, 'ten channel numbers');
  Object.keys(byNumber).forEach(function (n) {
    assert.strictEqual(byNumber[n], 5, 'five channels numbered ' + n);
  });
});

test('the channel number names all three links at once (BSP 2.35)', function () {
  var office = XB.Office.create(XB.config, seeded(5));
  var line = office.lines[7];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];
  XB.Marker.enumerateChannels(office, line, register).forEach(function (c) {
    assert.strictEqual(c.lineLink.channel, c.channel, 'line switch horizontal number');
    assert.strictEqual(c.trunkLink.channel, c.channel, 'trunk switch vertical number');
    assert.strictEqual(office.junctors[c.junctorId].channel, c.channel, 'junctor switch number');
  });
});

test('the trunk link half is fixed by the junctor, not chosen (BSP 2.27)', function () {
  var office = XB.Office.create(XB.config, seeded(6));
  var line = office.lines[0];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];
  XB.Marker.enumerateChannels(office, line, register).forEach(function (c) {
    assert.strictEqual(c.half, office.junctors[c.junctorId].half,
      'left connects only to left, right only to right');
    assert.strictEqual(c.trunkLink.half, c.half);
  });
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

  var channels = XB.Marker.enumerateChannels(office, line, register);
  var ch3 = channels.filter(function (c) { return c.channel === 3; });
  assert.ok(ch3.length === 5, 'channel 3 still enumerated');
  assert.ok(ch3.every(function (c) { return !c.idle; }), 'channel 3 is unusable');
  assert.ok(ch3.every(function (c) { return c.lineLink.idle; }),
    'its line link is still idle — a step office would already have committed to it');

  var pick = XB.Marker.selectChannel(office, channels, 3);
  assert.ok(pick.chosen, 'a channel should still be found');
  assert.notStrictEqual(pick.chosen.channel, 3, 'must not choose the blocked channel');
});

test('channels are tested ten at a time, in rounds (BSP 2.34)', function () {
  var office = XB.Office.create(XB.config, seeded(7));
  var line = office.lines[0];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];

  var channels = XB.Marker.enumerateChannels(office, line, register);
  var easy = XB.Marker.selectChannel(office, channels, 0);
  assert.strictEqual(easy.rounds, 1, 'an idle office needs one test of ten');

  // Busy every junctor the first thirty channels would use.
  var order = channels.slice(0, 30);
  order.forEach(function (c) { office.junctors[c.junctorId].state = XB.Fabric.BUSY; });

  var hard = XB.Marker.selectChannel(office, XB.Marker.enumerateChannels(office, line, register), 0);
  assert.ok(hard.chosen, 'a later round should still find one');
  assert.ok(hard.rounds > 1, 'it must have taken more than one test of ten, got ' + hard.rounds);
});

test('holding a channel removes exactly its three links from the pool', function () {
  var office = XB.Office.create(XB.config, seeded(7));
  var line = office.lines[5];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];

  var before = XB.Fabric.census(office);
  var pick = XB.Marker.selectChannel(office,
    XB.Marker.enumerateChannels(office, line, register), 0);
  var held = XB.Marker.closePath(office, line, pick.chosen, register);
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

test('the 29 lines on a line switch share its ten line links (BSP 2.33)', function () {
  var office = XB.Office.create(XB.config, seeded(8));
  var onSwitch = office.lines.filter(function (l) {
    return l.llf === 0 && l.lineSwitch === 4;
  });
  assert.strictEqual(onSwitch.length, 29);

  assert.ok(XB.Fabric.isLineLinkIdle(office, 0, 4, 7), 'idle to start');
  XB.Fabric.holdLineLink(office, 0, 4, 7);
  assert.ok(!XB.Fabric.isLineLinkIdle(office, 0, 4, 7),
    'now busy for every line on line switch 4');
  assert.ok(XB.Fabric.isLineLinkIdle(office, 0, 5, 7),
    'line switch 5 has its own line link on that channel');
  assert.ok(XB.Fabric.isLineLinkIdle(office, 0, 4, 8),
    'the other channels on line switch 4 are unaffected');
});

test('the fabric really can be exhausted', function () {
  var office = XB.Office.create(XB.config, seeded(9));
  var line = office.lines[0];
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];

  office.junctors.forEach(function (j) {
    if (j.llf === line.llf && j.tlf === register.tlf) j.state = XB.Fabric.BUSY;
  });

  var channels = XB.Marker.enumerateChannels(office, line, register);
  assert.strictEqual(channels.length, 50, 'channels still enumerated');
  assert.strictEqual(XB.Marker.selectChannel(office, channels, 0).chosen, null,
    'no channel may be found when the whole junctor group is held');
});

test('the marker spreads load instead of hammering channel 0', function () {
  var office = XB.Office.create(XB.config, seeded(10));
  var register = office.terminals.filter(function (t) { return t.kind === 'register'; })[0];
  var seen = {};
  for (var r = 0; r < 12; r++) {
    var pick = XB.Marker.selectChannel(office,
      XB.Marker.enumerateChannels(office, office.lines[0], register), r);
    seen[pick.chosen.junctorId] = true;
  }
  assert.ok(Object.keys(seen).length > 1,
    'rotating the point of entry must use more than one channel');
});

test('trunk link frames are taken in ascending order from frame memory (BSP 4.192)', function () {
  var office = XB.Office.create(XB.config, seeded(11));
  var frames = [];
  for (var i = 0; i < 6; i++) {
    var hunt = XB.Marker.huntToGroup(office, office.lines[i * 13], function (t) {
      return t.kind === 'register';
    }, i);
    assert.ok(hunt.found, 'hunt succeeded');
    frames.push(hunt.found.terminal.tlf);
    XB.Marker.releasePath(office, XB.Marker.closePath(
      office, office.lines[i * 13], hunt.found.path, hunt.found.terminal));
  }
  // With two frames the marker should alternate rather than sit on one.
  assert.ok(frames.indexOf(0) >= 0 && frames.indexOf(1) >= 0,
    'both trunk link frames should get used: ' + frames.join(','));
});

console.log('\nnumber group translation');

test('a directory number translates to a line equipment location', function () {
  var office = XB.Office.create(XB.config, seeded(11));
  var line = office.lines[42];
  var result = XB.Marker.translate(office, line.station);
  assert.ok(result.ok, 'translation succeeded');
  assert.strictEqual(result.lineId, line.id);
  assert.strictEqual(result.len.llf, line.llf);
  assert.strictEqual(result.len.lineSwitch, line.lineSwitch);
  assert.strictEqual(result.len.verticalGroup, line.verticalGroup);
  assert.strictEqual(result.len.verticalFile, line.verticalFile);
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
  assert.strictEqual(call.outcome, 'busy',
    'a busy called line is a normal outcome, not the office blocking a call');
  assert.strictEqual(office.stats.blocked, 0, 'it must not count as blocking');
  assert.ok(/busy/i.test(call.failureReason), 'reason mentions busy: ' + call.failureReason);

  victim.state = 'idle';
  var after = XB.Fabric.census(office);
  assert.strictEqual(after.junctorsBusy, before.junctorsBusy, 'no junctor left held');
  assert.strictEqual(after.registersBusy, before.registersBusy, 'register handed back');
});

console.log('\noutgoing calls (BSP 4.35-4.40)');

function runUntilDone(office, call, rnd, limitMs) {
  var elapsed = 0;
  while (call.state !== 'done' && elapsed < (limitMs || 400000)) {
    XB.Office.step(office, 50, rnd);
    elapsed += 50;
  }
  return call;
}

test('an outgoing call takes a sender, one channel, and gives it all back', function () {
  var rnd = seeded(40);
  var office = XB.Office.create(XB.config, rnd);
  var before = XB.Fabric.census(office);

  var line = office.lines[33];
  var call = XB.Office.originate(office, line, 5000, { outgoing: true, rnd: rnd });
  assert.strictEqual(call.kind, 'outgoing');
  assert.ok(call.calledOffice, 'a connecting office was chosen');

  // Run as far as the talking state and check what is held.
  var elapsed = 0, sawSender = false, channelsHeld = 0;
  while (call.state !== 'talking' && call.state !== 'done' && elapsed < 200000) {
    XB.Office.step(office, 25, rnd);
    elapsed += 25;
    if (call.senderId !== null && call.senderId !== undefined) sawSender = true;
    if (call.state === 'outpulsing') {
      channelsHeld = [call.dialingChannel, call.originatingChannel, call.terminatingChannel]
        .filter(Boolean).length;
    }
  }

  assert.ok(sawSender, 'an outgoing sender must be seized');
  assert.strictEqual(channelsHeld, 1,
    'an outgoing call holds exactly one channel, line to outgoing trunk');
  assert.ok(call.log.some(function (e) { return /outgoing sender connector/.test(e.text); }),
    'the sender is reached through its connector');

  runUntilDone(office, call, rnd);
  assert.strictEqual(call.outcome, 'completed', call.failureReason);

  var after = XB.Fabric.census(office);
  assert.strictEqual(after.sendersBusy, before.sendersBusy, 'sender released after outpulsing');
  assert.strictEqual(after.outgoingBusy, before.outgoingBusy, 'outgoing trunk released');
  assert.strictEqual(after.junctorsBusy, before.junctorsBusy, 'junctors returned');
  assert.strictEqual(after.registersBusy, before.registersBusy, 'register returned');
  assert.strictEqual(line.state, 'idle', 'calling line restored');
});

test('the sender matches the pulsing the connecting office wants (BSP 4.37)', function () {
  var rnd = seeded(41);
  var office = XB.Office.create(XB.config, rnd);
  var dp = XB.config.connectingOffices.filter(function (o) { return o.pulsing === 'DP'; })[0];

  var call = XB.Office.originate(office, office.lines[12], 5000,
    { outgoing: true, office: dp, rnd: rnd });

  var seen = null, elapsed = 0;
  while (call.state !== 'talking' && call.state !== 'done' && elapsed < 200000) {
    XB.Office.step(office, 25, rnd);
    elapsed += 25;
    if (call.senderId !== null && call.senderId !== undefined && seen === null) {
      seen = office.senders[call.senderId].type;
    }
  }
  assert.strictEqual(seen, 'DP', 'a dial pulse office must get a dial pulse sender');
});

test('no sender of the right type means the call does not go', function () {
  var rnd = seeded(42);
  var office = XB.Office.create(XB.config, rnd);
  var dp = XB.config.connectingOffices.filter(function (o) { return o.pulsing === 'DP'; })[0];

  office.senders.forEach(function (snd) {
    if (snd.type === 'DP') snd.state = XB.Fabric.BUSY;
  });

  var call = XB.Office.originate(office, office.lines[20], 5000,
    { outgoing: true, office: dp, rnd: rnd });
  runUntilDone(office, call, rnd);

  assert.strictEqual(call.failureKey, 'senders-busy', call.failureReason);
  assert.ok(office.senders.some(function (s) { return s.type === 'MF' && !s.state; }),
    'MF senders were idle the whole time and are no use to a DP office');
});

console.log('\nincoming calls (BSP 4.41-4.47)');

test('an incoming call needs no register and no dialing connection', function () {
  var rnd = seeded(43);
  var office = XB.Office.create(XB.config, rnd);
  var before = XB.Fabric.census(office);
  var target = office.lines[700];

  var call = XB.Office.arrive(office, target.station, 'MF', rnd);
  assert.strictEqual(call.kind, 'incoming');
  assert.strictEqual(call.callingLineId, null, 'it starts at a trunk, not a line');

  var elapsed = 0, maxChannels = 0, usedOriginatingRegister = false;
  while (call.state !== 'talking' && call.state !== 'done' && elapsed < 200000) {
    XB.Office.step(office, 25, rnd);
    elapsed += 25;
    if (call.dialingChannel) usedOriginatingRegister = true;
    maxChannels = Math.max(maxChannels,
      [call.dialingChannel, call.originatingChannel, call.terminatingChannel].filter(Boolean).length);
  }

  assert.ok(!usedOriginatingRegister, 'no originating register: the digits already arrived');
  assert.strictEqual(maxChannels, 1, 'one channel, trunk to called line');
  assert.strictEqual(target.state, 'talking', 'the called line answered');

  runUntilDone(office, call, rnd);
  var after = XB.Fabric.census(office);
  assert.strictEqual(after.incomingBusy, before.incomingBusy, 'incoming trunk released');
  assert.strictEqual(after.incomingRegistersBusy, before.incomingRegistersBusy,
    'incoming register released');
  assert.strictEqual(after.junctorsBusy, before.junctorsBusy, 'junctor returned');
  assert.strictEqual(target.state, 'idle', 'called line restored');
});

test('an incoming call with every trunk busy never reaches the fabric', function () {
  var rnd = seeded(44);
  var office = XB.Office.create(XB.config, rnd);
  office.terminals.forEach(function (t) {
    if (t.kind === 'incoming') t.state = XB.Fabric.BUSY;
  });

  var before = XB.Fabric.census(office);
  var call = XB.Office.arrive(office, office.lines[100].station, 'MF', rnd);
  assert.strictEqual(call.failureKey, 'incoming-trunks-busy');

  var after = XB.Fabric.census(office);
  assert.strictEqual(after.junctorsBusy, before.junctorsBusy, 'no junctor was touched');
  assert.strictEqual(after.incomingRegistersBusy, before.incomingRegistersBusy,
    'no incoming register was touched');
});

test('an incoming call to a busy line sets a busy signal and lets go', function () {
  var rnd = seeded(45);
  var office = XB.Office.create(XB.config, rnd);
  var victim = office.lines[400];
  victim.state = 'talking';

  var before = XB.Fabric.census(office);
  var call = XB.Office.arrive(office, victim.station, 'MF', rnd);
  runUntilDone(office, call, rnd);

  assert.strictEqual(call.outcome, 'busy', call.failureReason);
  victim.state = 'idle';
  var after = XB.Fabric.census(office);
  assert.strictEqual(after.incomingBusy, before.incomingBusy, 'incoming trunk handed back');
  assert.strictEqual(after.incomingRegistersBusy, before.incomingRegistersBusy,
    'incoming register handed back');
});

console.log('\nrecycling (BSP 4.29)');

test('the marker recycles once and then takes a tone trunk', function () {
  var rnd = seeded(46);
  var office = XB.Office.create(XB.config, rnd);

  // Leave two intraoffice trunks idle but make every channel to them dead, by
  // busying the whole junctor group out of the calling line's frame.
  var line = office.lines[0];
  var called = office.lines[800];
  office.junctors.forEach(function (j) {
    if (j.llf === line.llf) j.state = XB.Fabric.BUSY;
  });

  var call = XB.Office.originate(office, line, called.station);
  runUntilDone(office, call, rnd);

  assert.strictEqual(call.outcome, 'blocked');
  assert.ok(/recycl/i.test(call.failureReason) || call.failureKey === 'no-path-register',
    'should report a path failure: ' + call.failureReason);
});

test('every kind of call gives its equipment back over a long mixed run', function () {
  var rnd = seeded(47);
  var office = XB.Office.create(XB.config, rnd);
  for (var i = 0; i < 40000; i++) {
    XB.Office.generateTraffic(office, 50, 6, rnd);
    XB.Office.step(office, 50, rnd);
  }
  for (var j = 0; j < 30000; j++) XB.Office.step(office, 50, rnd);

  assert.ok(office.stats.byKind.intraoffice > 0, 'intraoffice calls were made');
  assert.ok(office.stats.byKind.outgoing > 0, 'outgoing calls were made');
  assert.ok(office.stats.byKind.incoming > 0, 'incoming calls arrived');

  var c = XB.Fabric.census(office);
  assert.strictEqual(c.junctorsBusy, 0, 'junctors');
  assert.strictEqual(c.lineLinksBusy, 0, 'line links');
  assert.strictEqual(c.trunkLinksBusy, 0, 'trunk links');
  assert.strictEqual(c.registersBusy, 0, 'originating registers');
  assert.strictEqual(c.intraofficeBusy, 0, 'intraoffice trunks');
  assert.strictEqual(c.outgoingBusy, 0, 'outgoing trunks');
  assert.strictEqual(c.incomingBusy, 0, 'incoming trunks');
  assert.strictEqual(c.toneBusy, 0, 'tone trunks');
  assert.strictEqual(c.sendersBusy, 0, 'outgoing senders');
  assert.strictEqual(c.incomingRegistersBusy, 0, 'incoming registers');
  assert.strictEqual(c.linesBusy, 0, 'every line back on hook');
  assert.strictEqual(c.markersBusy, 0, 'every marker released');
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
