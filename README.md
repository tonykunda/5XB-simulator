# No. 5 Crossbar

An interactive model of a Western Electric No. 5 Crossbar central office — the
switching fabric, the junctor grouping, and a marker that really hunts for a
path.

The engine is not decorative. Calls contend for modelled line links, junctors,
trunk links and trunk terminals; the marker performs genuine conditional
selection across all three links at once; and the blocking on the traffic sheet
emerges from that contention rather than from a script.

```
node test/engine.test.js     # 35 tests, checked against BSP 958-110-100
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
src/ui/switchview.js    the whole switch, axonometric (BSP Fig. 1)
src/ui/mechanism.js     the selection elements, animated (BSP Fig. 2)
src/ui/linkview.js      link distribution, interactive (BSP Figs. 5 and 10)
src/ui/markerview.js    the marker, its connectors and its recycle (BSP Fig. 3)
src/ui/signalview.js    the five pulsing types and the link frames (BSP 3.19-3.33)
src/ui/numbergroup.js   number translation and terminal hunting (BSP 3.24, 4.27)
src/ui/trunkview.js     trunk appearances and the reverting call (BSP 3.46, 4.54)
src/ui/billing.js       the AMA tape and the two translators (BSP 3.51-3.57, 4.97)
src/ui/coinview.js      the coin's journey and the coin junctor (BSP 3.47-3.50, 4.85)
src/ui/troubleview.js   the marker retry chain and the alarm plan (BSP 4.205, 6.26)
src/ui/testframe.js     the pulse generator and the round-trip check (BSP 6.22, 6.32)
src/ui/llframe.js       frame arithmetic and the no-test vertical (BSP 2.13, 2.16)
src/ui/tlframe.js       the axis mirror and the directing levels (BSP 2.25, 2.31)
src/ui/tollview.js      the switchboard lamp field and pulse conversion (BSP 4.112, 4.124)
src/ui/featureview.js   where each special feature attaches (BSP 4.207-4.226)
src/ui/tandemview.js    the two tandem flows and the number group's two questions
src/ui/multiview.js     the hundreds-block number plan and the dual-role sender
src/ui/routeview.js     route width in trunk link frames, and the alternate-route ladder
src/ui/xlateview.js     the three translation stages, and the translator's short life
src/ui/prefview.js      the rotating preference chain, and what an equipment location means
src/ui/nav.js           the floating title block and the sheet index
src/ui/bulletin.js      the fifteen-sketch call sequence (Ed. Bulletin 2.5-B-1)
test/engine.test.js     engine tests
tools/build.js          single-file bundler for publishing
```

`index.html` loads the sources directly, so there is no build step while
working on it. `tools/build.js` inlines everything into `dist/artifact.html`
for publishing, taking script load order from `index.html` so the dev page
stays the single source of truth.

## The switch itself

Sheets 1 and 2 are the mechanism, drawn from BSP Figs. 1 and 2 and the
description in paragraphs 2.03 to 2.08.

A crossbar switch reaches ten horizontals with five selecting magnets, because
each selecting bar can rotate two ways. At rest a selecting finger lies
horizontally **in the gap between two groups of contacts**, touching neither;
rotating the bar lifts it in front of one group or the other. Then the holding
magnet drives the holding bar forward and, "using the selecting finger as a
wedge", closes the group the finger is lying in front of (BSP 2.07, 2.08).

The finger is the only part that chooses, and the holding bar is the only part
that closes. With the contacts made, the finger is pinched between the two and
cannot return, so the selecting magnet can release: the bar goes home, every
other finger on it goes back to its gap, and this one bows and stays. That bow
is the whole reason one set of five bars can set up call after call while
dozens of held paths sit underneath it.

The animation interpolates frame by frame rather than cutting between states,
because the bow is the thing a still drawing cannot show.

## The marker

Sheet 5 is the marker, drawn from BSP Fig. 3 and section 3.13.

Fig. 3 draws the marker as a single bar running the width of the office with a
row of *connectors* between it and everything it touches, and that shape is the
whole idea. A marker is not part of any frame and is not permanently wired to
one: it reaches a frame through a connector, decides something, and lets go.
The practice ends a call in five words that explain the architecture -- "the
marker then releases the associated connectors and itself" -- which is why a
handful of markers can run an office of thousands of lines.

¶3.13 lists seven jobs for a completing marker: route, connect, pick a sender,
handle billing, translate through the number group, recognise busy and vacant
and trouble conditions, and start the trouble recorder. Together they are the
entire intelligence of the exchange.

**Recycle** (BSP 4.29, 4.39). A trunk being idle is not the same as being
reachable, so when the marker finds no idle channel to its chosen outlet it gets
exactly one second chance: it releases that trunk, takes another (preferring a
different frame) and tests again. "If there is no idle channel on this recycle,
the marker reroutes the call to a tone trunk." Overflow tone is the sound of a
marker having looked twice.

Note that the practice gives no marker holding time in this section, so the site
states none. The engine's own step timings are model parameters, not history.

## Registers and senders

Sheet 7, from BSP 3.19 to 3.33.

A No. 5 crossbar office did not pick its neighbours. The trunk leaving the
building might land in a panel office, a step-by-step office, an older crossbar
or another No. 5, so the office keeps **five types of outgoing sender** -- dial
pulse, multifrequency, revertive pulse, panel call indicator and frequency shift
pulsing -- and the marker chooses the one the distant office understands.
Incoming registers have the same problem in reverse and come in four types, with
revertive splitting into a local and a tandem variety.

Revertive pulsing is the one worth reading twice, and the practice's glossary
spells it out: the near end presets itself with the count it needs and counts
pulses sent *from the far end*, then breaks the dc path to say it has had enough.
The pulses travel backwards and the far end never learns the digit.

**Sender link frames** (BSP 3.31). "One sender link frame, designated OSL, mounts
ten 200-point crossbar switches." The office reaches its own senders through the
same article it uses to connect customers to trunks -- once you have a good
switch you use it for everything.

The site draws only what the practice describes. MF is shown as two of six
frequencies sent together because that is what the glossary says; which two
encode which digit is not given here, so the drawing does not claim it. PCI is
listed as one of the five types with its signalling left undrawn for the same
reason.

## The number group

Sheet 8, from BSP 3.24-3.25 and 4.26-4.31.

A dialled number is not an address, and the number group is what turns one into
the other. The translation is not a table: it is wire. Each directory number has
terminals on the frame cross-connected by hand to the terminals standing for
that line's equipment location, which is why a number change is a job with hand
tools and why a disconnected number reads as the *absence* of a
cross-connection -- the frame reports it blank or unassigned.

The lookup is decimal and the shape is real (4.27, 4.31). The thousands digit
never reaches the frame; it selects which frame, one per thousand consecutive
numbers, up to forty to a marker group -- which is where the 40,000-number
ceiling on Sheet 5 comes from. The hundreds, tens and units digits go to the
chosen frame, "divided into ten hundreds blocks, each containing ten blocks of
ten numbers". What comes back is the equipment location in line link frame,
vertical group, vertical file and horizontal group; the ringing selection switch
setting; and whether the number is in a terminal hunting group.

The figure runs on the simulated office, so a dialled number returns where that
line actually sits in the modelled fabric, vacant numbers included.

**Terminal hunting** (4.30). A customer with several lines gets consecutive
numbers and publishes the lowest. If it is busy the marker tests the next higher
and completes to the lowest idle one.

**Intercept** (4.77-4.78). Eight conditions get a call intercepted. The handling
is the elegant part: an intercept trunk has a line link appearance and a number
in a terminal hunting group, like any customer, so the marker looks up its line
location and builds an ordinary connection. There is no special path.

## Trunks

Sheet 9, from BSP 3.44-3.46 and 4.04, 4.53-4.56.

The organising idea is one the practice implies without ever stating: **a trunk
is defined by where it appears**. Count its frame appearances and you know what
it can do.

- An outgoing or plain incoming trunk has one trunk link frame appearance. A
  nontandem incoming trunk therefore carries "only the calls completing to
  customers in the office" -- with nothing on the line side, it cannot originate.
- An intraoffice trunk has two, "an A appearance for the calling customer and a
  B appearance for the called customer" (3.46a). That is why an intraoffice call
  costs two channels and why no line is ever switched straight to another line.
- A *tandem* incoming trunk adds an appearance on the LINE link frame "for
  switching calls through", so it can originate a call exactly as a customer
  does. Tandem switching costs one extra appearance.
- A one-way incoming intertoll trunk has three: two line-side for calls passing
  through, one trunk-side for calls that stop here.

**The reverting call** (4.04, 4.54) is the second figure, and it is the oddest
thing in the practice. Two people on one party line cannot be joined by a trunk
with two appearances, because there is only one line; the talking connection is
"the customer line and a reverting trunk". So the trunk sends the caller a busy
signal -- an instruction, not a condition -- the caller hangs up, and the trunk
then rings the called party normally and the calling party at half a second on,
two and a half off. When the called party answers, the ringing trips, "which
notifies the calling party to lift the receiver". The last step of the protocol
is performed by a human who knows what the silence means.

## Billing

Sheet 10, from BSP 3.51-3.57 and 4.97-4.102.

**The AMA tape is an event log.** It does not write a record per call; it writes
an entry per event -- initial, answer, disconnect -- while the call is still in
progress, onto a tape every other call is also writing to. 4.99 states the
consequence and the solution in one breath: every entry carries "the identity of
the transmission circuit engaged on the call", so "the entries on a given call
(initial, answer, and disconnect) can be made as the call progresses with
entries from other calls interspersed". The accounting centre reassembles them
afterwards (4.100). An append-only log, correlation key per entry, many
concurrent producers, downstream reassembly -- on punched paper tape.

**The cheaper option** is the message register: one mechanical counter per
customer, five hundred to a frame along with five hundred cold cathode vacuum
tubes to drive them, registering over a single sleeve lead. A message register
knows how many. AMA knows how many, to where, when and for how long.

**The office does not know your number.** Lifting the receiver tells the office
an equipment location, not a directory number, and the number group's
cross-connections only run the other way -- a wired field cannot be read
backwards. So ANI is a *second* field wired in the opposite direction, one frame
per 2000 line equipment numbers, plus a transverter to work it (3.55-3.57). A
two-party line needs appearances in two translator frames, tip and ring, because
both customers share one piece of equipment.

ANI covered PBX, individual and two-party customers only. On four-party and
rural lines the CAMA operator asks the caller what number they are calling from.

## Coin

Sheet 11, from BSP 3.47-3.50 and 4.85-4.96.

**Whether you get charged is one bit, debounced.** When the called customer
answers, "the battery and ground on the trunk pair is reversed", and the trunk
does not act on it at once: it waits "the charge delay interval of 2 to 5
seconds" before setting the charge condition, and 4.85 says exactly why --
"to prevent an intermittent short creating a false charge condition". A
debounce, built from a timer, so a bad splice cannot bill a customer for a call
that never happened.

**The money does not move until you hang up.** The coin sits in the hopper for
the whole call. At disconnect the trunk "associates itself with a coin
supervisory circuit through a coin supervisory link", which reads the charge
condition and either collects or returns (4.87). Then it checks its own work:
it tests for coin ground again, and if the coin is still there it signals a
stuck-coin condition to an operator, who tries to shift it and otherwise refers
the line to maintenance as out of order (4.88).

Those circuits are only engaged for the instant the collect takes, so "a group
of 10 coin supervisory circuits can serve as many as 480 trunks" (3.49).

**The coin junctor is the office calling itself** (4.92-4.94). It is two trunk
circuits back to back -- an outgoing trunk with coin features and an incoming
trunk with tandem features -- so it has "two frame appearances: one on a trunk
link frame and the second on a line link frame". The coin call goes out through
the coin half and arrives back in through the tandem half, after which it is
handled exactly as an incoming tandem call: incoming register, marker, number
group lookup on the *trunk* number, then an ordinary outgoing trunk that needs
no coin features at all. Sheet 9's rule about line link appearances, used as an
internal trick.

With coin overtime (4.89) the trunk collects half a minute *before* the end of
the period, puts a half-second tone on the line to ask for the next coin, and
refunds that coin if the call ends before the interval it paid for elapses.

## Trouble

Sheet 12, from BSP 3.13(g), 4.205-4.206 and 6.03-6.31.

**Retry with failover, fully audited.** A dial tone marker that hits trouble
"signals its associated marker connector to select another marker. If the second
marker encounters trouble, the process is repeated. In this way, as long as
there is an off-hook condition on the line, markers continue to be selected
until the call is completed" (4.205). The retry loop is bounded by the
customer's patience, not a counter. And 4.206: "Before it releases, each marker
which encounters trouble causes the trouble recorder to make a trouble record."

One card per failed attempt, not one per incident, and each card carries the
conditions found and the circuit units that were on the call (6.09). So the
stack describes the *shape* of the failure: three cards naming three markers all
reaching for one frame is a different fault from three cards naming one marker.

Marker function (g) adds that the recorder is started on "abnormally delayed
operation" as well as on trouble conditions. A marker that merely takes too long
has failed, and gets written up -- which means the office logs calls that
completed, because they completed late.

Smaller offices had an office test frame instead, with no trouble recorder at
all, indicating trouble on lamps (6.03).

**The building is the stack trace.** The alarm system locates a fault by
lighting pilot lamps coarse to fine: floor, main aisle, cross aisle, aisle, then
"an individual lamp indicating the equipment causing the alarm" (6.26-6.28).
Each aisle carries a red pilot for major alarms and a green one for minor, so
the colour reaches you before the location does. The audible signals are graded
the same way (6.29): a tone bar for major alarms, a loud ringing bell for power
failures, and for minor alarms an ordinary customer telephone set -- they used
telephones as the alarm bells.

The same recorder does routine work: the automatic line insulation test scans
about 12,000 lines an hour and punches the line link equipment number of every
line that fails (6.31).

## The master test frame

Sheet 13, from BSP 6.01-6.11, 6.22-6.25 and 6.32-6.33.

6.01 states the maintenance philosophy in three clauses: testing equipment;
"arrangements for providing notice of, and information about, failures occurring
on service and test calls"; and "means for removing equipment from service".
Test it, hear about it, take it out.

**Marginal testing.** The permanently installed test equipment produces digits
"using pulses which are precise in speed (ratio of open to closed intervals)"
(6.07a), and the portable electronic pulse generator will pulse "at any desired
speed and ratio of closed to open periods over a reasonably large range" (6.22).
The question is not whether a register reads the digit but how far the signal
can drift before it stops, because the gap between nominal and failure is what
says how much life is left. The practice does not publish where those limits
are, so the figure does not either: it shows what can be varied, and says so.

**The test frame uses the office rather than simulating it.** Connector bays
reach up to eight completing markers with a separate bay for dial tone markers
(6.05), so a test call seizes a marker through a connector exactly as a customer
does. The ringer test (6.23-6.25) is the nicest case: dial a special code and
the station's number, hang up, and the phone rings with *that station's* ringing
combination, because the marker sets the ringing selection switch as it would
for a real call. And the recorder punches cards for "both failures on service
calls and the results of certain test calls" (6.04) -- real and synthetic, same
card.

**The round trip.** Sheet 8 goes number to location, Sheet 10 goes location to
number, both are hand-placed cross-connections, and nothing in normal operation
makes them meet. The line verification frame introduces them: it checks the
number group cross-connections, the class-of-service cross-connections on the
line link frame, and the LAMA/ANI translator cross-connections, combined into
one test, and "lamps light to indicate verification or mismatches" (6.32). The
figure lets you mis-strap either field. The translator case is the interesting
one -- the call completes perfectly and the bill carries the wrong number, which
is a fault invisible from the customer's side.

It is a single bay shared by two marker groups, and 6.33 gives the reason it
exists at all: it frees the master test frame for clearing actual troubles.

## The line link frame

Sheet 14, from BSP 2.12-2.22 (Figs 4, 19, 20).

**290 is a subtraction, and the practice shows its working.** 2.13: "One and
one-half switches on each level are used as line switches. Each vertical on a
line switch is used for a customer line ... except one which is used for no-test
access to the remaining 29." 2.16: the frame "has a capacity of 300 line switch
verticals (30 on each level) and 100 line links. However, the actual number ...
is 290 because ten line switch verticals (one on each level) are required for
no-test operation, such as obtaining access to busy lines from the local test
desk or verification of busy lines by DSA operators."

A 200-point switch is twenty verticals, so one and a half is thirty; thirty a
level over ten levels is three hundred. The leftover half switch gives ten
junctor verticals a level, hence the hundred junctors. The first figure lays the
frame out as ten levels of forty cells so that arithmetic is visible rather than
asserted.

**The no-test vertical** is the second figure and the reason the sheet exists.
An ordinary vertical tests the line and gives up if it is busy. The no-test
vertical does not test, which is how the local test desk gets onto a busy line
and how a DSA operator verifies one. Ten verticals per frame -- ten customers'
worth of capacity -- spent in advance on a human being able to reach a line the
fabric would otherwise refuse them.

Other things from these paragraphs: putting a line on a *vertical* means "the
off-normal springs of the holding magnet can be used as a cutoff relay" (2.13),
so the relay is free. Line relays sit at the top of the frame. How many lines a
frame carries is a traffic question, decided by "calling rate times holding
time" (2.17), and supplementary bays take it from 290 to between 340 and 590 in
steps of 50, 100 or 200. One frame mixes classes of service -- coin, flat rate
and message rate together -- up to 30, 60 or 100 classes depending on relay type
(2.18). Each line link frame has 100 junctor terminations and each trunk link
frame 200, so the ratio runs about 2:1 and "there are no half frames": 13 line
link frames usually means 7 trunk link frames (2.19).

## The trunk link frame

Sheet 15, from BSP 2.25-2.31 (Figs 9, 10, 11). The pair to Sheet 14.

**It is the line link frame inside out,** and 2.25 says so almost in passing:
"The trunk links connect the junctor switch verticals to the trunk switch
verticals; line links connect line switch horizontal to junctor switch
horizontal." Lines and junctors sit on verticals over there; trunks and junctors
sit on horizontals here, and the links swap axes to match.

The arithmetic mirrors too. The line link frame reaches 100 junctors by giving
half a switch per level to junctor verticals. The trunk link frame reaches 200
by splitting the horizontal multiple of each switch into left and right halves
(2.26) -- twenty junctors to a switch, ten switches. Hence the roughly 2:1 ratio
of line link to trunk link frames. The split is also why the Sheet 4 trace rule
gains a clause: left-half verticals connect only to left-half verticals (2.27).

**Two of the ten levels are address, not path.** The trunk switches are 6-wire
and hold 160 trunks: "Each switch has appearances for 16 trunks on 8 levels on
horizontals. On levels 2 through 9, the 6-wire switches of each level terminate
on two 3-wire trunks" (2.30). Levels 0 and 1 carry no trunks at all -- they are
directing levels, and "each operation of the trunk switch requires two selecting
magnet operations": one to point the trunk link at one or other 3-wire
connection inside the six-wire vertical, one for the level where the trunk
appears (2.31).

So the switch buys sixteen paths out of ten levels by spending two of them on
addressing. And this is where Sheet 9's A and B appearances come from: "The
eight appearances on each switch that are selected by horizontal 0 are called A
appearances and those selected by horizontal 1 are called B appearances." Not a
naming convention -- which directing level reaches that half of the vertical.

Growth is expensive. Past ten trunk link frames each junctor must be multipled
to two frames to keep groups at ten or more, which "reduces the junctor capacity
of the basic trunk link frames by 50 percent"; an extension frame of ten more
junctor switches restores it to 400, and two extensions give 600 (2.28-2.29).

## Toll and DSA

Sheet 16, from BSP 4.65-4.76 and 4.110-4.125 (Figs 28-31). Two directions
across the same boundary.

**Inward, the machine's last resort is a person.** Beside the ordinary operator
work -- assistance, long distance, coin and person-to-person calls, calls
requiring a ticket, and complaints about numbers "continuously busy or
unanswered" (4.116) -- the switchboard also catches the switch's own failures.
4.112: "Permanent signal, partial dial, and vacant code calls may appear at the
switchboard according to the practice in individual offices." A permanent
signal "may result from faulty handling of the station equipment or from trouble
conditions in the telephone plant" (4.65) and the office cannot tell those
apart. A partial dial is referred to a marker when no digit arrives in time, and
the marker may send it to a tone trunk or "to an outgoing trunk which terminates
before an announcement or an operator" (4.69-ish). A vacant code is a code not
in current use (4.75).

The complaint duty is the one no part of the machine can do: somebody has been
ringing a number for days and wants to know whether the phone is broken or the
person is avoiding them. There is no signal for that.

**Outward, the office is used as a protocol converter.** 4.124: "Pulse
conversion is the action of converting MF pulsing, received from a switchboard
position, to the type of pulsing required by the office to which the call is
completed ... either dial or revertive pulses, whichever are required by the
connecting office." The trunk "first operates as an incoming trunk by seizing an
MF incoming register" (4.125) -- a call originating in the building is handled
as one arriving from outside it -- and the marker reads the trunk class mark,
sees a pulse conversion job, and passes the digits to a sender of the right
type.

The operator keys MF and only MF, whatever the far office speaks. 4.124 gives
three reasons this is economical, and the third is the real one: "The
switchboard sender for converting pulses to the proper type is eliminated."
Senders are expensive and the crossbar office is already full of them, so point
the switchboard at the machine next door and let it convert.

## Selection preference

Sheet 22, from BSP 4.10-4.11 and 4.187-4.192. Fairness, built out of relays.

**The rotating entry point** (4.187): "a circuit arrangement is provided which
rotates the order of the marker preference for serving calling lines, one step
for each call or connection. The preference chain is fixed, but the point of
entry is different each time." Round robin, in iron, advanced after every
marker use (4.190). 4.188 states the problem it solves: "giving an equal grade
of service to all lines when simultaneous demands for dial tone occur."

**The one exception** (4.188): "The only exception to this chain of preference
is vertical group 02, which is always served first. Coin, police, fire, and
emergency lines appear on this vertical group." 4.189: the marker "immediately
looks at vertical group 02" before considering anything else. The single place
in the machine where fairness is deliberately switched off, and it is switched
off for the fire brigade.

The glossary adds that the same group holds the maintenance back door:
"Vertical file 0 in vertical group 02 of each line link frame contains ten
no-test verticals" -- Sheet 14's no-test verticals. One group on every frame
carries both the emergency calls and the keys to the building.

**The same circuit, three times** (4.189-4.191). The marker narrows by vertical
group, then horizontal group, then vertical file, and the same preference
circuit decides at each level; it is used again to pick an originating register
or trunk on a trunk link frame. The second figure draws the geometry from 4.11:
a vertical group is 5 verticals wide and 10 switches high (50 lines), a
horizontal group is one switch high across the whole frame (always 10 of them),
a vertical file is one vertical wide and 10 high (10 lines). Those three plus
the frame number are what every equipment-location readout on this site means.

**And where they ran out of budget** (4.192): "the marker does not have a means
of rotating the selection of frames. A frame memory circuit records the number
of the frame used on the last marker usage. On the next marker use, the marker
will select a higher numbered frame." One register standing in for the whole
preference mechanism, for most of the benefit at almost none of the cost.

Also from 4.191: originating registers on a trunk link frame are grouped on one
trunk block relay, trunk block 0; at most 10 originating registers and 160
trunks per trunk link frame (the 160 matching Sheet 15's trunk switch count).

## Foreign area translation

Sheet 21, from BSP 4.20-4.23, 4.64, 4.184-4.186 and 4.193-4.194. The office
asks three different questions about one dialled number, at three different
moments, with three different pieces of equipment.

1. **Pretranslation** (4.20-4.23), before the marker exists on the call: "the
   process of determining from the first, second, or third digit how many
   digits the register expects to receive." A register cannot call a marker
   until dialling is finished and cannot know that without knowing the length.
   Simple plans do it in the register; complex ones call in a pretranslator
   once the second or third digit is set. It also spots **stations delay** -- a
   code that may carry a party letter, so wait for one more digit.
2. **Foreign area translation** (4.184-4.186): the marker wants a direction,
   not a place. The answer is an *area-route indication*, and there are at most
   **200** of them -- "100 for each pair of translators." Every destination in
   the United States and Canada sorted into two hundred answers, because from
   one building there are only so many ways to leave. 4.64: the marker either
   connects "to a trunk directly to the switching center in the area dialed or
   to an intermediate toll switching point which will select a route."
3. **Code conversion** (4.193-4.194): what to actually send. Routing through an
   intermediate step-by-step office may require outpulsing "digits which do not
   correspond to those dialed by a customer or operator", because step-by-step
   trunking is "on an arbitrary code basis". Senders carry up to three arbitrary
   digits, substituted for the directory code or prefixed ahead of it.

The second figure is the translator's life, and the detail worth the sheet is
that it is **released the instant its answer passes through the connector** --
before the marker has used it for anything. Two to six translators serve a whole
marker group, so scarce things are borrowed and never kept. The marker also
starts a timing circuit on seizure, so a failed translator or connector does not
leave it hanging.

From 4.64, the leading digits: the **1** is a toll access digit "to prevent
incorrectly dialed calls from completing to toll points" -- a guard rail against
an expensive slip -- and the **0** asks for an operator.

The example number in the first figure is illustrative and the figure says so.

## Direct and alternate routes

Sheet 20, from BSP 4.176-4.183. Two facts.

**How wide a route can be** (4.177-4.179). The marker checks whether a trunk
link frame holds idle trunks before seizing it, and once it has one it "can
test a maximum of 20 trunks at a time on the frame." So a frame carries at most
20 trunks of any one route, and

    trunks per route  =  20  x  number of trunk link frames

The practice's own example: five frames, and "the marker can determine if any
of 100 trunks to office Y are idle by the single trunk link frame test." One
test, a hundred answers -- the conditional-selection trick of Sheet 6 applied to
the world outside the building.

Past 100 you may go to 200, but only as two subgroups of at most 100 each,
spread over the same frames with "a maximum of 20 trunks of each subgroup on a
frame" (4.178). A subgroup cannot exceed 100 "because the marker is limited to
testing 20 trunks after the frame has been seized" (4.179). So **200 is a hard
ceiling and more frames do not lift it** -- the limit is in what the marker can
hold at once, not in the iron. The marker alternates subgroups call by call, and
if the one it picked has nothing it tries the other "in an effort to complete
the call successfully before routing it to overflow."

**What happens when it is full** (4.180-4.183). Office X always tries the direct
group first, and 4.180 names the reason without embarrassment: "therefore, the
high load on that group keeps it working efficiently." Running the expensive
direct trunks near saturation is the design, not a symptom, and what makes it
affordable is having somewhere for the spill to go. Direct, then first alternate
through tandem office 1, then second, then third -- "three alternate routes in
addition to the direct route" -- and if none has an idle trunk, overflow tone
goes back to the calling customer.

Worth noticing: testing a frame for idle trunks on a route is the same operation
whether those trunks run to office Y or to a tandem office that will carry them
on. The ladder is four repeats of one test.

## Multioffice operation

Sheet 19, from BSP 4.152-4.175 (Figs 34-36). Two halves.

**One machine pretending to be several offices** (4.152-4.160). A marker group
handles at most 40,000 numbers, directory and trunk. Past 10,000 it needs at
least one office code per number series of 0000-9999, and can carry six series.
The early 20,000-number groups took three office codes per series, and the
practice's names for them are the find of the section:

    Physical office A            Physical office B
    Theoretical office A         Theoretical office B
    Extra-theoretical office A   Extra-theoretical office B

A theoretical office is an office that does not exist; extra-theoretical is a
third fiction on top of the second. Later 40,000-number groups dropped the
vocabulary for six plain number series, group A = 0, 2, 4 and group B = 1, 3, 5.

Two reasons for any of it. 4.154: where one marker group replaced several
central offices, the old names and numbers were kept "to eliminate wholesale
number changes" -- the basement was gutted and nobody had to learn a new
telephone number. And 4.153: where customers of one group fall in subdivisions
with different tariffs, a distinct code per subdivision "enables the equipment
to provide distinctive charging and routing treatments." The fiction is
load-bearing; it is what makes the bill right.

The first figure draws 4.158-4.159: numbers assigned in increments of 100, any
ratio, not necessarily consecutive, with the one rule that a block of 100 may
never hold two subdivisions -- plus the blocks deliberately left
nondiscriminating, the "common numbers" carrying "official lines, business
office lines, test lines." The map shown is illustrative; the practice fixes
only the rules.

**Two real marker groups in one building** (4.161-4.175). Intermarker group
trunks carry traffic between them directly, which "avoids using the conventional
outgoing senders, incoming registers, and interoffice trunks." Three kinds, and
their appearances follow Sheet 18's rule exactly (4.162): customer-to-customer
and trunk-to-customer take a trunk link appearance in each group, while
customer-to-trunk takes a trunk link appearance in the nontandem group and both
a line link and a trunk link appearance in the tandem one.

The second figure is 4.163:

> "The intermarker group sender serves both as an incoming register and as an
> outgoing sender. It acts as an outgoing sender when connected to a calling
> marker and as an incoming register when connected to a called marker."

Sheet 7 drew registers and senders as opposites. Here is one device that is
named by whichever end it is facing, and it is both on the same call.

Fig. 33 also confirms two things claimed on earlier sheets: the number group
circuit "translates directory number into called customer line location for
local completing and also trunk number into line location for calls through
marker group" (Sheet 18's two questions), and "the second line link appearance
intertoll trunk is used if a channel cannot be established with the first line
link appearance" -- so that second appearance is a retry, not load sharing.

## Tandem and toll

Sheet 18, from BSP 4.128-4.147 (Figs 32, 33). 4.128: it is not economical to
have direct trunks between all central offices, so some offices become
intermediate switching points, and a No. 5 crossbar does it "in addition to its
regular functions". 4.129 says what that costs in wiring:

> "To permit this dual use, it is necessary to provide such trunks with both
> trunk link and line link frame appearances ... The trunk link frame
> appearance is used when a call coming in on a tandem trunk terminates in the
> No. 5 crossbar office. When the incoming call is to be switched to a
> connecting office through the No. 5 crossbar office, the line link frame
> appearance is used."

One trunk, two front doors. A trunk link appearance is how you reach a trunk; a
line link appearance is how you reach a subscriber. To pass a call onward the
office has to treat the incoming trunk as if it were a line, so it gives it a
line link appearance and, with it, a number.

The practice draws both flows on one figure sharing one set of connection
numbers, so the through path runs 1-7 and the terminating path skips 3 and ends
on 8. The figure keeps those gaps. Note that the marker reaches the trunk's
appearance at a *different* connection in each flow: 6 going through (seize the
line link frame), 4 terminating (seize the trunk link frame).

They differ in two places only: which appearance is used, and what the marker
hands the number group. On a tandem job it is the trunk number, "an arbitrary
3-digit number (000 through 999) assigned to each trunk for the purpose of
obtaining the line link equipment location of the trunk" (4.131). On a
terminating call it is the called directory number. Those trunk numbers live
"either in a separate trunk number group frame or in a customer number group
frame" -- so sometimes a trunk is cross-connected into the same rack as the
customers.

Two more, in prose on the sheet:

- **Tandem screening** (4.134) lets the office deny specific office codes to
  specific incoming trunk groups, so that "customers in noncommon control
  offices, such as step-by-step" get unlimited access to the crossbar office and
  are denied the codes "not allowed on a free basis by their tariff". The older
  office cannot enforce its own billing rules, so the newer one does it on the
  way past. Toll screening (4.147) does the same for office and area codes.
- **One-way incoming intertoll trunks get three appearances**, two line link and
  one trunk link. 4.141 gives the reason: the two line link appearances are
  provided "in order to increase the number of channels between the intertoll
  trunks and the trunks to connecting offices and thus reduce the number of
  reorders." An extra front door bought purely to make the path hunt succeed
  more often.

## Special features

Sheet 17, from BSP 4.207-4.226. The office as a platform: five extensions,
each attaching at a different point in the machine the earlier sheets built up.

- **Centrex** (4.207) moves the PBX *into* the office. "All extensions
  terminate on the central office line equipment, eliminating the need for
  switching equipment at the customer location." It needs the 100-class office
  of 4.15, where classes 30-99 are recommended for centrex groups.
- **Line link pulsing** (4.210) is the opposite trade: the PBX stays outside
  and LLP "allows outward pulsing from the line link frame without requiring a
  tandem switching function." A frame built to terminate lines is made to pulse
  out of one; 3.02 lists line link pulsing among the things a line switch
  vertical may be. Its intercept path (4.214-4.217) has the marker seize the
  number group a *second* time, to find the intercept lines -- one call using
  that cross-connect field twice, once to fail and once to route the failure.
- **CCSA** (4.218) is multi-tenancy. One office switches for up to four private
  networks besides its own, "as well as regular No. 5 crossbar switching
  functions", with up to 20% AMA sampling of network usage for the customer's
  own cost analysis.
- **Direct access to No. 101 ESS** (4.221) is the best fact in the section. The
  marker "connects to the No. 101 ESS office as it would to a number group
  circuit" and passes four digits; the ESS translates them and "passes the line
  link frame appearance of this trunk to the marker." A stored-program computer
  impersonating a hand-wired cross-connect field, because the number group was
  defined as a question and an answer rather than as a piece of equipment. The
  payoff, flatly stated: it "eliminates the need for line link pulsing."
- **Range extension and unigauge** (4.223-4.225) is not about switching at all.
  26-gauge loops up to 30,000 feet use "approximately half the copper" of
  22-gauge, which costs resistance, so a range extender goes "in the line link
  frame between the line link primary and the line link secondary", mounted
  externally and cabled in.

"Line link primary" and "line link secondary" are 4.225's words, used once in
the whole practice; the drawing keeps them rather than assuming they map onto
the line switch and junctor switch of Sheet 14. The practice gives no date for
the No. 101 ESS and the page claims none.

## Getting around

Eighteen sheets is a drawing set, so it navigates like one. `src/ui/nav.js`
builds two things out of the titleblocks already in the markup, which means a
new sheet needs no change there:

- a floating **title block**, bottom left, naming the sheet you are on, with a
  progress rule across the top of the viewport;
- a full **sheet index** behind it, listing every sheet with its BSP reference,
  current sheet marked.

Every sheet carries a real id (`#sheet-0` for the cover through `#sheet-18`), so
links are shareable and the back button works. `[` and `]` step through the set.
Escape closes the index.

## The model

Dimensions, terminology and selection rules follow **Bell System Practices Section
958-110-100, Issue 3** (March 1968), *No. 5 Crossbar System — General Description*.
Paragraph numbers are cited in the source where a figure comes from it.

A talking path crosses four crossbar switches and occupies three links:

```
line → [line switch] → LINE LINK → [junctor switch] → JUNCTOR
     → [junctor switch] → TRUNK LINK → [trunk switch] → trunk
     \_______ line link frame _______/ \_______ trunk link frame _______/
```

The default office is 4 line link frames × 2 trunk link frames — the configuration
the practice itself draws in Fig. 6, "Junctor Distribution — Four Line Link and Two
Trunk Link Frames". 4 × 100 junctors leaving the line link frames exactly fill
2 × 200 junctor terminations, with nothing stranded.

**Line link frame** (BSP 2.13–2.16). Two bays of ten 200-point switches, organised
as ten *levels*. Each level carries one and a half switches' worth of line switch —
30 verticals — and the remaining half switch as a junctor switch, 10 verticals
terminating junctors. One vertical on each level is reserved for no-test access to
busy lines, so a 300-vertical frame serves **290 lines**. The ten no-test verticals
are vertical file 0 of vertical group 02.

A line's equipment location is its **vertical group** (00–05), **vertical file**
(0–4) and **horizontal group** (0–9, which is its line switch).

**Line links** (BSP 2.33, 2.15). One line link joins each line switch to each
junctor switch: 100 to a frame, laid out as a clean 10 × 10 grid. There is no
multipling between line switches; the contention is between the 29 lines sharing
a line switch's ten line links.

The wiring follows one rule, which Sheet 4 draws after the practice's Fig. 5: the
line switch horizontal number of a line link is the junctor switch number, and the
junctor switch horizontal number is the line switch number. The two numbers trade
places, which is why a line switch's ten links all arrive at the same port on ten
different junctor switches.

**Trunk links** (BSP 2.27, 2.34). The trunk link frame is the same drawing with the
concentration reversed: ten junctor switches, ten trunk switches, 200 trunk links,
and 160 outlets where everything that is not a customer lives. Its switches are
200-point switches worked as two independent 100-point halves, so each has twenty
verticals, and the halves never mix -- a left-half vertical only ever wires to a
left-half vertical. Showing one half at a time turns the pattern back into the
familiar ten-link fan, drawn twice.

**Trunk link frame** (BSP 2.26–2.30). Ten junctor switches whose horizontal
multiple is split into left and right halves, terminating 200 junctors and giving
200 trunk links. Ten 6-wire trunk switches with 16 trunk appearances apiece on 8
levels — **160 outlets** per frame, shared by trunks and registers.

**Junctor groups and subgroups.** The 100 junctors from a line link frame divide
into roughly equal groups, one per trunk link frame (50 each here), and each group
spreads over the ten junctor switches, five to a switch. Those five are *junctor
subgroups* (BSP Fig. 12): each subgroup holds one junctor on every junctor switch,
so each offers a complete set of channels 0–9. Five subgroups × ten channel numbers
= the fifty channels.

**Channels** (BSP 2.33–2.35). The junctor switch number is the same at both ends of
a junctor, and that number is the *channel number*:

> THE CHANNEL NUMBER ALWAYS CORRESPONDS TO THE LINE SWITCH HORIZONTAL NUMBER OF THE
> LINE LINK, THE TRUNK SWITCH VERTICAL NUMBER OF THE TRUNK LINK, AND THE JUNCTOR
> SWITCH NUMBER. — Fig. 12

So a channel is a complete path, not a middle link. Name a junctor and its line link
and trunk link follow; even the left-or-right half is fixed, because left only
connects to left (BSP 2.27). **The number of channels between a line and an outlet is
the size of the junctor group** — 50 here. The marker tests **ten at a time**, and
makes additional tests if none of the ten is idle (BSP 2.34).

**Selection preference.** Lines are served by a fixed preference chain whose point of
entry rotates one step per marker use, with vertical group 02 — coin, police, fire
and emergency — always served first (BSP 4.187–4.190). Trunk link frames are taken in
ascending numerical order from a frame memory circuit recording the last frame used,
not rotated (BSP 4.192).

**Outlet engineering.** The practice caps originating registers at **ten per trunk
link frame** (BSP 4.191), so this office has twenty for 1160 lines. The 320 outlets
are spent exactly: 20 registers, 90 intraoffice trunks (180 outlets), 55 outgoing,
50 incoming, 15 tone. Groups are striped across the ten trunk switches rather than
filling one at a time, because a switch has 16 trunks but only 20 trunk links and a
switch packed with one busy group blocks paths to its own idle trunks. With
dialling modelled at a realistic ten seconds, registers become the binding
constraint well before the fabric does.

## The completing sequence

The order of the completing marker's work follows Educational Bulletin 2.5-B-1
rather than the intuitive order, and the difference is real:

1. Check all trunk link frames for idle intra-office trunks (sketch 8, 9).
2. Number group translation for the called line (sketch 10).
3. Seize the called line link frame and close the **terminating channel**, from
   the intra-office trunk to the called line (sketch 11).
4. Seize the calling line link frame and select the **originating channel**;
   release the dialing channel and the register; then close through (sketch 12).

Building the originating channel first would still produce a working call, which
is why it has a test: `terminating channel is closed before the originating
channel`.

The bulletin also notes that the line link portion of the dialing channel may be
reused as part of the originating channel, which is why the originating register
stores it and hands it back to the marker. That is modelled: the held line link
is exempted from the busy test during the originating hunt, and preferred when
free.

## The three call flows

**Intraoffice** (Ed. Bulletin 2.5-B-1; BSP 4.26–4.33). Two channels and two
trunk outlets, because the fabric runs one way only and the call has to turn
around at an intra-office trunk. The terminating connection is built first, "so
that if the called line is busy, the marker can immediately connect the calling
line to a tone trunk and thus save holding time on equipment" (BSP 4.26).

**Outgoing** (BSP 4.35–4.40). The marker reads the office code, learns that the
call leaves the building and what pulsing the distant office wants, and seizes an
outgoing sender of that type through the outgoing sender connector. Senders come
four to a frame, all of one type, so an idle MF sender is no help to a call that
needs dial pulse. One channel, line to outgoing trunk; the sender outpulses and
then drops itself and the sender link.

**Incoming** (BSP 4.41–4.47). Starts at a trunk, not a line. The trunk seizes an
incoming register over an incoming register link, the register records which trunk
link frame the trunk is on, and hands the marker the digits. One channel, trunk to
called line — and **no originating register and no dialing connection at all**,
because nobody dialled in this building.

Note the asymmetry. The incoming call is the cheapest the office carries and the
one the marker can do least for. On the other two it may **recycle**: release the
trunk it was holding, take another, usually on another frame, and fall back to a
tone trunk if that fails too (BSP 4.29, 4.39). On an incoming call the distant
office chose the trunk, so there is nothing to swap. Failing, the marker sets
reorder on the ringing selection switch and lets go (BSP 4.45).

## What is modelled

Fabric and junctor grouping, the path hunt and its recycle, marker seizure and
holding times, number group translation, the call-back principle, all three call
flows with their senders and registers, and traffic with emergent blocking.

The connector frames are named and sequenced as the bulletin gives them, but
their capacity is not modelled — they never cause congestion here, and the
sources consulted do not give their quantities.

**Not modelled:** relay-by-relay marker internals, the actual MF and dial pulse
signalling a sender or incoming register performs, AMA recording, ringing selection
and party-line frequency coding, coin control, ANI, terminal and PBX line hunting,
the timed-release feature, reverting calls, foreign area translation, alternate
routing, intermarker group operation, and tandem and toll centre switching.

## What the practice corrected

This model was first built from secondary descriptions. BSP 958-110-100 settled
three open questions, two of them against what had been built:

1. **290 lines, and why.** Secondary accounts gave an itemised breakdown summing to
   280, and the model used 280. The practice: 300 verticals, 30 to a level, less ten
   no-test verticals, one to a level.
2. **No multipling between line switches.** The model had invented contention
   between line switch *N* and *N*+10 because no source said otherwise. There is
   none — one line link per (line switch, junctor switch) pair.
3. **A channel is a whole path.** The model treated the trunk link as a free choice
   alongside the junctor, giving 100 combinations. The junctor's half fixes it:
   50 junctors, 50 channels.

One judgement call survives: the Ed Bulletin says the dialing channel's line link
*may* be reused for the originating channel, and this model treats that as a
preference so the marker takes it when free. Left to the rotating preference order
alone the reuse would essentially never occur, making a documented behaviour
unobservable.

## Sources

Built from Bell System documentation of the No. 5 Crossbar switching system:

- **Bell System Practices Section 958-110-100, Issue 3** (March 1968), *No. 5
  Crossbar System — General Description* — the primary source for dimensions,
  terminology, channel structure and selection preference.
- [Number Five Crossbar Switching System](https://en.wikipedia.org/wiki/Number_Five_Crossbar_Switching_System)
- [Survey of Telephone Switching, ch. 7 — crossbar systems](https://www.telephonetribute.com/switches_survey_chapter_7.html)
- [Survey of Telephone Switching, ch. 6 — the crossbar switch](https://www.telephonetribute.com/switches_survey_chapter_6.html)
- Western Electric Educational Bulletin 2.5-B-1, *Crossbar No. 5 Dial Telephone
  System — Completion of a Call*, Training Department, Hawthorne Works — the
  fifteen-sketch call sequence and the frame terminology used on Sheet 6.

Engine and diagrams are original work.
