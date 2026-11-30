---
name: Loot Delve
description: A number-driven dungeon grinder for phones, read through a carved scrying circle on a near-black void.
colors:
  void: "#07080c"
  void-glow: "#0d1220"
  void-stone: "#0e1118"
  raised-stone: "#161b25"
  carved-line: "#222b3a"
  ring-slate: "#3d5470"
  ring-bed: "#182131"
  rune: "#5c7896"
  bone-text: "#e3e8ef"
  slate-muted: "#8796aa"
  empty-track: "#04050a"
  trace-bone: "#e8e1d0"
  trace-white-hot: "#ffffff"
  trace-frost: "#c4f2df"
  torch-amber: "#e0a84a"
  torch-ink: "#1a1206"
  coin-gold: "#f2c94c"
  gem-cyan: "#5fd4e8"
  shard-lime: "#c4e05a"
  blood-hp: "#d9534f"
  foe-crimson: "#b23a48"
  rune-xp: "#5b8def"
  mend-green: "#5cc98a"
  warn-red: "#e06c6c"
  risk-ember: "#ffb08a"
  rarity-common: "#b8b4bf"
  rarity-rare: "#4fa3ff"
  rarity-epic: "#b57bff"
  rarity-legendary: "#ff9a3c"
  rarity-mythic: "#ff4f7b"
typography:
  display:
    fontFamily: "Marcellus, 'Iowan Old Style', Georgia, serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.02em"
  headline:
    fontFamily: "Marcellus, 'Iowan Old Style', Georgia, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.2
  title:
    fontFamily: "Marcellus, 'Iowan Old Style', Georgia, serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.2
  inscription:
    fontFamily: "Marcellus, 'Iowan Old Style', Georgia, serif"
    fontSize: "15px"
    fontWeight: 400
    letterSpacing: "0.1em"
  readout:
    fontFamily: "'Barlow Semi Condensed', system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "'Barlow Semi Condensed', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.4
  caption:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.3
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 650
    letterSpacing: "0.12em"
rounded:
  carve: "3px"
  tag: "4px"
  bar: "6px"
  control: "10px"
  sheet: "16px"
  pill: "999px"
  ring: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.torch-amber}"
    textColor: "{colors.torch-ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-default:
    backgroundColor: "{colors.void-stone}"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-small:
    backgroundColor: "{colors.void-stone}"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "36px"
  slab:
    backgroundColor: "{colors.void-stone}"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.carve}"
    padding: "12px 14px"
  ledger-row:
    textColor: "{colors.bone-text}"
    padding: "9px 4px"
  medallion:
    backgroundColor: "{colors.raised-stone}"
    rounded: "{rounded.ring}"
    size: "56px"
  tag-active:
    backgroundColor: "{colors.bone-text}"
    textColor: "{colors.void}"
    rounded: "{rounded.tag}"
    padding: "1px 6px"
  speed-stud:
    backgroundColor: "{colors.empty-track}"
    textColor: "{colors.slate-muted}"
    rounded: "{rounded.pill}"
    height: "32px"
  sheet:
    backgroundColor: "{colors.void-stone}"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.sheet}"
    padding: "22px 16px 16px"
---

# Design System: Loot Delve

## Overview

**Creative North Star: "The Scrying Ring"**

Every fight is one frozen event inside a carved scrying circle. The monster sits at the centre, hits curl in as tracks, the enemy's life drains around the rim, and loot flares outward in its rarity colour. The rest of the game is cut from the same stone: rings, rune ticks and carved lines on a near-black void with a faint grain, lit by a cold glow from above. It refuses the category default of stacked dark cards with gold trim.

The world is quiet so that loot can be loud. Neutrals are cold slate, almost colourless; type is a carved inscription face for names and a condensed figure face for numbers. The only warm, saturated colours on screen are the ones that mean something: rarity on gear, heroes and pets; coin gold and gem cyan on currency; one torch on the next thing to do. Everything a player owns or collects sits inside a ring: hero portraits, pets, item sprites, game medallions, gear slots on the Gear ring.

Phone portrait, one-handed, 375px wide; a 520px column on larger screens. Animation is light enough to run at 4x speed.

**Key Characteristics:**
- Rings, not cards: the scrying circle, the Gear ring, the passive wheel's carved rings, circular medallions for every sprite.
- Lists are ledgers: carved hairlines between rows, not boxed cards.
- Panels are slabs: nearly square corners with bracket marks cut into each corner.
- Inscriptions in Marcellus; numbers in Barlow Semi Condensed with tabular digits.
- Colour is reserved for meaning; the stone itself stays slate and bone.

## Colors

A cold, nearly colourless stone world whose few saturated colours each carry one meaning.

### Primary
- **Torch Amber** (#e0a84a): the one next action per view: the primary button, unspent-points pill, the tab dot for something to spend, the room-choice timer. Text on it is **Torch Ink** (#1a1206).

### Secondary (signal colours)
- **Bone Trace** (#e8e1d0): a normal hit's track in the circle, the floor needle on the depth arc, the Vault's marked window.
- **White-hot Trace** (#ffffff): a crit's track and the Last crit readout, always with a white glow, never gold.
- **Frost Trace** (#c4f2df): skills: a skill's track, a ready skill chip's edge, a slotted skill's ring, skill damage numbers and log lines. Pale mint so it stays clear of gem cyan and rare blue.
- **Blood HP** (#d9534f): the enemy rim and every HP figure. **Foe Crimson** (#b23a48) on enemy bars.
- **Mend Green** (#5cc98a): healing, the pet's track and swing bar, "Ready" text.
- **Rune XP** (#5b8def): the XP bar only.
- **Warn Red** (#e06c6c), **Risk Ember** (#ffb08a on #4a2418): danger text and risky rooms.

### Tertiary (currencies)
- **Coin Gold** (#f2c94c): gold amounts and the coin icon only. The wheel's jackpot slice, because it pays gold.
- **Gem Cyan** (#5fd4e8): gem amounts and the gem icon only.
- **Shard Lime** (#c4e05a): summon fragments.

### Rarity (sacred)
- **Common** (#b8b4bf), **Rare** (#4fa3ff), **Epic** (#b57bff), **Legendary** (#ff9a3c), **Mythic** (#ff4f7b): gear, heroes, pets, drop flares, chest and fish rarity, and their names. Nothing else.

### Neutral
- **Void** (#07080c): page background, top and tab bars, the face of chips and frames. Under it, **Void Glow** (#0d1220) falls from the top of the screen and a 5% fractal grain gives the stone its tooth.
- **Void Stone** (#0e1118): slabs, sheets, default buttons, the circle's centre disc.
- **Raised Stone** (#161b25): sprite frame fill.
- **Carved Line** (#222b3a): every 1px hairline: ledger rows, slab edges, dividers, the inscription rule.
- **Ring Slate** (#3d5470): carved rings, bracket corners, reached floors, the selected-tab underline, button borders.
- **Ring Bed** (#182131): the groove a ring is cut into: empty arcs, unreached floors, the outer ring of a medallion.
- **Rune** (#5c7896): rune ticks, the tier name, the current theme band.
- **Bone Text** (#e3e8ef) for text; **Slate Muted** (#8796aa) for secondary text and labels. **Empty Track** (#04050a) inside bars and studs.

### Named Rules
**The Light Means Loot Rule.** Rarity colours appear only on gear, heroes and pets, and only those things glow. A risky room, a selection or a win never borrows a rarity colour.

**The One Torch Rule.** Torch Amber marks the single next action on a view. When several things could be done (four games, four skills), they are default buttons and at most one is the torch.

**The Coin Is Gold Rule.** Gold and gem colours mean those currencies. A selected stake, a sweet spot or a winning panel uses bone, not gold.

## Typography

**Display Font:** Marcellus (self-hosted via @fontsource), falling back to Iowan Old Style and Georgia.
**Figure Font:** Barlow Semi Condensed 500 and 700 (self-hosted), for every readout and figure.
**Body Font:** the system UI stack.

**Character:** Marcellus reads as letters cut into stone: names, titles and headings are inscriptions. Barlow Semi Condensed is narrow and upright, so big numbers fit the readouts and the circle. Body copy stays native and quiet.

### Hierarchy
- **Display** (Marcellus 400, 22px, 1.1): the floor number, mini-game titles, reward headlines.
- **Headline** (Marcellus 400, 19–20px, 1.2): monster name at the circle's centre, slab and sheet titles.
- **Title** (Marcellus 400, 17–18px, 1.2): skill and game names, hero name, room names, tier names.
- **Inscription** (Marcellus 400, 15px, uppercase, 0.1em): section headings with their carved rule, rarity group heads, the tier word before the floor.
- **Readout** (Barlow 700, 26px, 1, −0.01em): Last hit, Last crit, Your HP; pot and reward figures run 26–32px.
- **Figure** (Barlow 600–700, 14–18px): ledger values, HP text, stakes, speed, band ranges.
- **Body** (system 400, 15px, 1.4): descriptions; **Caption** (12px, 1.3) for secondary lines.
- **Label** (system 650, 11px, uppercase, 0.12em): readout labels, the Auto switch, depth-arc band names.

### Named Rules
**The Tabular Numbers Rule.** Every number uses tabular digits (`font-variant-numeric: tabular-nums` on body), so ticking values never jitter.

**The Inscription Rule.** A heading is an inscription in Marcellus at weight 400, never bolded and never preceded by a kicker label.

## Layout

One column, 16px side gutters, 520px maximum. Views stack with a 10px gap (8px on the Fight screen). The Fight screen fills the first viewport at 375×812: floor bar, the circle (between 272px and 340px, sized by `calc(100dvh − 506px)` so the skills stay above the tab bar), hero strip, three readouts, drop strip, three skill chips. The combat log hides behind a tap.

Desktop (from 1024px, `src/styles/wide.css`, `useWide()` in `src/ui/useWide.ts`): the app grows to 1320px with the top bar over a 104px side rail (the tab bar turned on end) and a wide stage. Plain screens keep an 820px reading column; Fight, camp, Gear and the passive tree get 1120px. Fight puts the circle beside a standing combat log (sticky, always open, the circle sized to the window height); camp puts the last run beside the next descent; Gear puts the equipment ring (sticky) beside the bag. The passive tree fits the window height.

Lists are full-width ledgers: a carved line on top, one under every row, 9–14px vertical padding. Collections are a three-column medallion grid. Mini-games sit straight on the void with no frame. The passive tree sits in a full-bleed band between two hairlines. It opens as the whole wheel fitted to the width, with branch names lettered round the ring like a dial and node labels hidden; a tap anywhere zooms to full size centred on that spot, where it pans and nodes open their sheet. A round zoom button in the corner switches back.

## Elevation & Depth

Depth is carving, not lifting. Surfaces sit flat on the void and read as cut into it: hairline edges, rings sunk into a darker bed, inset shadow inside the Auto slot. The only cast shadow is the sheet's (`0 -12px 32px rgb(0 0 0 / 0.5)`). Glow is reserved: crits glow white, Legendary and Mythic loot glows in its colour, lit torches glow amber.

### Named Rules
**The Carved Not Raised Rule.** Never lift a panel with a drop shadow. Separate with a hairline or a ring bed.

## Shapes

Two shapes do all the work. Things a player owns or collects are **circles**: sprites (50%), medallions with a 3px void gap and a 1px ring-bed outer ring, the Gear ring, the scrying circle, the depth arc (a shallow slice of a large circle that bows like the ring under it). Panels and chips are **slabs**: nearly square (3px), 1px carved line, with 12px bracket marks in ring slate cut into all four corners. Controls keep a 10px radius; pills and studs are fully round; sheets are 16px at the top.

Small diamonds (a 5–6px square rotated 45°) mark a heading, the current theme band and the separator between tier and floor.

## Components

### Buttons
- **Shape:** gently rounded (10px); 44px tall, 36px small.
- **Primary:** Torch Amber fill, Torch Ink text, weight 650. One per view.
- **Default:** void stone with a ring-slate border, bone text, weight 600.
- **Press:** scale 0.97; disabled at 40% opacity.

### Slabs (`.card`)
- **Corner Style:** 3px, with ring-slate bracket corners (`--corner`).
- **Background:** void stone; 1px carved line.
- **Decision slab** (`.card-act`): bone brackets and a ring-slate edge for the panel that holds the screen's main decision (summon, hatch, room choice). Never a torch border.
- **Heading:** Marcellus 19px.

### Ledgers
- **Rows** (`.row`, skills, games, shop, stats): no box; carved line beneath; hover lifts the row to void stone.
- **Stat ledger** (`.stat-list.card`): slate label left, Barlow figure right.

### Medallions and tiles
- Sprite in its rarity ring, a 3px void gap, a ring-bed outer ring. Active: the outer ring turns bone with a bone "Active" tag. Unowned: dashed, 60%.

### Section headings
- Inscription with a ring-slate diamond before it and a carved line running to the right edge. When a heading shares a row with actions, the line drops.

### Navigation
- Void top bar and tab bar with hairline edges. The active tab is bone with a 2px ring-slate underline; a torch dot marks a tab with something to spend. Inner tabs are carved underline tabs in Marcellus.
- On desktop the tab bar becomes a side rail and the active tab's underline becomes a 2px bar on its left edge.

### Floor bar and depth arc (signature)
- One inscription: tier in rune caps, a diamond, "Floor 12" in display, a chevron to open the floor map. Below it the fight status, the Auto slot (a sliding stone in a carved groove) and the speed stud.
- The depth arc spans the tier's 30 floors: five theme bands of 6 cut by gaps, one rune tick per floor (long every tenth), reached floors in ring slate (the current band in rune), a bone needle and pip on the current floor, a bone notch at the best floor when ahead, and a carved gate at floor 30 that fills once the tier is cleared. The current band's name sits under its stretch. Step chevrons flank it. Tapping the arc or the title opens the floor map: the five bands with ranges and progress, then the tier list.

### Scrying circle (signature)
- Rim: enemy HP in blood red, draining anticlockwise from 12 o'clock; boss rims are thicker and their rune ticks turn red. Inner ring: the floor's fights as notches (done in ring slate, current in bone). Tracks curl in from the rim (bone, white-hot, frost; the pet's dotted green). Drops fly out through the top as rarity flares; Legendary and Mythic light the whole ring.
- Damage numbers pop in the band between the centre disc and the notches, placed by the golden angle so successive numbers land far apart, and drift outward.

### Dungeons
- **Camp ledger:** a slab below Next descent with the key count (key glyph, Barlow figure, "/ 10" in slate) on the heading row; one ledger row per dungeon: the boss in its medallion, the name in Marcellus, the reward line in bone, the blurb in slate, a default "Enter" button (never torch: the descent keeps the one torch). Locked: a lock glyph and one slate line.
- **Floor bar in a dungeon:** the dungeon name in rune caps, a diamond, "Level 19" in display; the status line ends with the reward. No Auto slot and no depth arc; the scrying circle's notches count the dungeon's 11 fights. The title opens a sheet with the boss medallion and "Leave the dungeon".
- **Run report:** "Cleared", "Fallen" or "Returned" over "Iron Mine · Level 19"; "Fights won n of 11" replaces floors cleared; a "Found" row lists iron, dust and eggs with their glyphs.

### Bottom sheets
- Void stone, ring-slate top edge, 16px top corners, a grab handle in the subject's rarity or class colour, Marcellus title.
- On desktop sheets open as centred dialogs, up to 560px wide, fully bordered, with no grab handle.

### The guide (Ithra)
- A slab docked above the tab bar (bottom right of the stage on desktop) that never blocks play: Ithra's medallion, her name in Marcellus in rune slate, one line at a time, small progress dots, a muted "Skip guide" text button and a default (never torch) Next / Got it button. One short intro on first launch, then one tip the first time each system matters (`src/game/tips.ts`, `GuideBubble.tsx`). Replay from Stats.

### Mini-games
- **Wheel:** stone and ring-bed slices, a carved rim with rune studs, bone pointer, bone-ringed stake selection.
- **Descent:** the pot in a carved oval; shaft levels as rungs between two carved walls; the current level boxed in bone.
- **Vault:** chest in its rarity colour; the marked window in bone, a white-hot needle.
- **Angling:** underlake water in a carved frame; the catch bar turns mend green on the fish.

## Do's and Don'ts

### Do:
- **Do** put anything owned or collected in a ring: a 50% sprite inside a void gap and a ring-bed outer ring.
- **Do** separate list items with 1px carved lines (#222b3a), not boxes.
- **Do** give exactly one control per view the torch (#e0a84a); make the rest default buttons.
- **Do** set every name and heading in Marcellus at 400 and every figure in Barlow Semi Condensed.
- **Do** keep combat signals off the rarity, coin-gold and gem-cyan hues: bone, white-hot, frost, mend green, blood red.
- **Do** check every screen at 375px with no horizontal scroll.

### Don't:
- **Don't** use rarity colours for anything but gear, heroes and pets (a risky room is ember, not Legendary).
- **Don't** mark selections, sweet spots or wins in coin gold.
- **Don't** stack rounded dark cards with gold or amber borders.
- **Don't** lift surfaces with drop shadows; carve them.
- **Don't** add emoji or Unicode glyphs as icons: author 24px, 1.75-stroke SVGs in `src/ui/Icon.tsx`.
- **Don't** put a kicker label above a heading.
