---
version: 1
slug: "src-screens-fightview-tsx"
primary_target: "src/screens/FightView.tsx"
related_targets: []
---

Scope: the Fight screen first (phase 1 of a whole-app redesign), then every other screen. Visitor mode: Experience (the player is inside the game). Phone portrait, one-handed, 375px.

Audience and job: idle-loot players checking in for two minutes; they read the fight's numbers at a glance, feel each drop, and make quick decisions. Owner finds v0.1 generic and flat, and its loot unexciting.

Constraints: rarity colours stay exclusive to gear, heroes and pets; Torch Amber marks only the next action; SVG icons only; game rules, screens, tabs and saves unchanged; animation must stay light at 4x speed.

## Direction contract

THESIS: Every fight is one frozen event inside a carved scrying circle: the monster at its centre, hits curling in as tracks, damage stacking as wedges on the rim, loot flaring outward in its rarity colour. It refuses the category default of stacked dark cards with gold trim.

OWN-WORLD: Near-black void ground with a faint stone grain; carved rings in muted slate blue with rune ticks; tracks in non-rarity signal colours (hits pale bone, crits hot white-gold flare, skills violet-free ice); damage wedges in blood red; rarity hues only on drop tracks and loot readouts. Tabular digits everywhere; one sharp geometric display face for big numbers; spare tracked caps labels.

STORY: The player sees at a glance who is winning (HP at the centre, damage wedges filling the rim), feels every drop as a flare, and taps through to gear or skills without reading a log.

FIRST VIEWPORT: Floor and currencies on a slim top line; the ring fills the middle (about 330px), monster name and HP at the centre, enemy HP as the rim arc; three big readouts below (last hit, crit, your HP); the drop strip; three skill slots; tab bar. Combat log behind a tap.

FORM: Collider event display fused as a scrying circle, a dealt challenger chosen by the owner (catalog scientific-notation-particle-detector-event-display). seed:91faa5507da454d0

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
