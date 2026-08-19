# No. 5 Crossbar

An interactive model of a Western Electric No. 5 Crossbar central office — the
switching fabric, the junctor grouping, and a marker that really hunts for a
path.

The engine is not decorative. Calls contend for modelled line links, junctors,
trunk links and trunk terminals; the marker performs genuine conditional
selection across all three links at once; and the blocking on the traffic sheet
emerges from that contention rather than from a script.

```
node test/engine.test.js     # 21 tests over the fabric and call processing
node tools/build.js          # bundle to dist/artifact.html
open index.html              # no build step needed for development
```

## Layout

```
src/engine/config.js    office dimensions and the terminal mix
src/engine/fabric.js    frames, junctor grouping, link occupancy
src/engine/marker.js    the path hunt, number group translation
src/engine/office.js    call processing, the call-back, traffic
src/ui/                 diagrams and page wiring
src/ui/bulletin.js      the fifteen-sketch call sequence (Ed. Bulletin 2.5-B-1)
test/engine.test.js     engine tests
tools/build.js          single-file bundler for publishing
```

`index.html` loads the sources directly, so there is no build step while
working on it. `tools/build.js` inlines everything into `dist/artifact.html`
for publishing, taking script load order from `index.html` so the dev page
stays the single source of truth.

## The model

A talking path crosses four crossbar switches and occupies three links:

```
line → [line switch] → LINE LINK → [junctor switch] → JUNCTOR
     → [junctor switch] → TRUNK LINK → [trunk switch] → trunk
     \_______ line link frame _______/ \_______ trunk link frame _______/
```

The default office is 4 line link frames × 2 trunk link frames. That is small,
but the arithmetic closes exactly — 4 × 100 junctors leaving the line link
frames fills 2 × 200 junctor appearances on the trunk link frames with nothing
stranded — which keeps the junctor grouping honest rather than approximate.

**Line link frame.** Two bays of ten 200-point 3-wire switches. Bay 0 switches
have their horizontals cut in half, splitting each into a line switch and a
junctor switch: verticals 0–9 carry ten junctors (100 per frame), verticals
10–18 carry nine lines, vertical 19 is the no-test vertical. Bay 1 switches are
plain line switches, nineteen lines apiece.

**Trunk link frame.** Ten junctor switches with split horizontals give 200
junctors and 200 trunk links. Ten 6-wire trunk switches carry sixteen 3-wire
trunks across eight of their ten levels, at appearances A and B — 160 terminals
per frame.

Note the mirror: on a line switch, lines sit on verticals and the free choice is
the level. On a trunk switch, trunks sit on levels and the verticals are the
trunk links.

**Channels.** The junctor grouping keeps the junctor switch index the same at
both ends, so channel 6 is channel 6 across the whole office. From any line to
any trunk there are ten channels, and on each the marker has five pre-wired
junctors and two trunk link appearances — exactly 100 candidate paths, all
tested together.

**Terminal engineering.** The 320 terminals are spent exactly: 40 originating
registers, 100 intraoffice trunks (200 terminals, since each needs an A and a B
appearance), 50 outgoing and 30 incoming. With a mean holding time near 107
seconds across 1120 lines, 100 intraoffice trunks carry about 86 erlangs at
P.01, which puts the busy hour at roughly 2.5 calls per line per hour. Two tests
pin this down so the sizing cannot drift silently.

## The completing sequence

The order of the completing marker's work follows Educational Bulletin 2.5-B-1
rather than the intuitive order, and the difference is real:

1. Check all trunk link frames for idle intra-office trunks (sketch 8, 9).
2. Number group translation for the called line (sketch 10).
3. Seize the called line link frame and close the **terminating channel**, from
   the intra-office trunk to the called line (sketch 11).
4. Seize the calling line link frame and select the **originating channel**;
   release the dialing channel and the register; then close through (sketch 12).

Building the originating channel first would still produce a working call,
which is exactly why it is worth a test — `terminating channel is closed before
the originating channel` pins it down.

The bulletin also notes that the line link portion of the dialing channel may be
reused as part of the originating channel, which is why the originating register
stores it and hands it back to the marker. That is modelled: the held line link
is exempted from the busy test during the originating hunt, and preferred when
free.

## What is modelled

Fabric and junctor grouping, the path hunt, marker seizure and holding times,
number group translation, the call-back principle, intraoffice call processing,
and traffic with emergent blocking.

The connector frames are named and sequenced as the bulletin gives them, but
their capacity is not modelled — they never cause congestion here, and the
sources consulted do not give their quantities.

**Not modelled:** relay-by-relay marker internals, sender and incoming register
MF signalling, AMA recording, ringing selection and party-line frequency coding,
coin control, PBX line hunting, tone trunks, and the outgoing and incoming call
flows — those trunk groups exist on the frames and occupy terminals, but only
intraoffice calls are processed end to end.

## Where the sources disagree

Four places required a judgement call, all visible in the code:

1. **Line link frame capacity.** Quoted as 290 lines, but the itemised
   breakdown given alongside it — 90 from the mixed bay, 190 from the plain
   bay, ten no-test verticals — sums to 280. The model follows the itemised
   figure.
2. **Line link multipling.** With twenty line switches and ten junctor switches
   per frame, the exact multipling of line link appearances is not spelled out
   in the sources consulted. The model has line switch *N* and switch *N*+10
   share each junctor switch appearance, so they contend for it.
3. **Junctor grouping.** Described as "approximately equal groups"; the
   modelled office divides evenly because its dimensions happen to allow it.
4. **Line link reuse.** The bulletin says the dialing channel's line link *may*
   be reused for the originating channel. This model treats it as a preference;
   left to the rotating preference order alone the reuse would essentially never
   occur, making a documented behaviour unobservable.

## Sources

Built from published Bell System descriptions of the No. 5 Crossbar switching
system:

- [Number Five Crossbar Switching System](https://en.wikipedia.org/wiki/Number_Five_Crossbar_Switching_System)
- [Survey of Telephone Switching, ch. 7 — crossbar systems](https://www.telephonetribute.com/switches_survey_chapter_7.html)
- [Survey of Telephone Switching, ch. 6 — the crossbar switch](https://www.telephonetribute.com/switches_survey_chapter_6.html)
- Western Electric Educational Bulletin 2.5-B-1, *Crossbar No. 5 Dial Telephone
  System — Completion of a Call*, Training Department, Hawthorne Works — the
  fifteen-sketch call sequence and the frame terminology used on Sheet 6.

Engine and diagrams are original work.
