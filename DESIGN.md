---
name: Loot Delve
description: A number-driven dungeon grinder for phones, lit like a tally sheet by torchlight.
colors:
  dungeon-dusk: "#121016"
  crypt-stone: "#1d1a23"
  raised-stone: "#26222e"
  chisel-line: "#3a3444"
  parchment-text: "#ece8f1"
  ash-muted: "#9a92a6"
  torch-amber: "#e0a84a"
  torch-ink: "#1a1206"
  coin-gold: "#f2c94c"
  gem-cyan: "#5fd4e8"
  blood-hp: "#d9534f"
  foe-crimson: "#b23a48"
  rune-xp: "#5b8def"
  mend-green: "#5cc98a"
  warn-red: "#e06c6c"
  rarity-common: "#b8b4bf"
  rarity-rare: "#4fa3ff"
  rarity-epic: "#b57bff"
  rarity-legendary: "#ff9a3c"
  rarity-mythic: "#ff4f7b"
typography:
  headline:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.4
  title-small:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.3
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.08em"
  caption:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.3
  micro:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 650
    lineHeight: 1.3
  tag:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "10px"
    fontWeight: 700
    letterSpacing: "0.04em"
  log:
    fontFamily: "ui-monospace, 'Cascadia Mono', Menlo, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  tag: "4px"
  bar: "6px"
  control: "10px"
  card: "12px"
  sheet: "16px"
  pill: "999px"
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
    backgroundColor: "{colors.raised-stone}"
    textColor: "{colors.parchment-text}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-small:
    backgroundColor: "{colors.raised-stone}"
    textColor: "{colors.parchment-text}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "36px"
  card:
    backgroundColor: "{colors.crypt-stone}"
    textColor: "{colors.parchment-text}"
    rounded: "{rounded.card}"
    padding: "12px"
  list-row:
    backgroundColor: "{colors.crypt-stone}"
    textColor: "{colors.parchment-text}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
  tab-bar:
    backgroundColor: "{colors.crypt-stone}"
    textColor: "{colors.ash-muted}"
    height: "64px"
  tab-bar-active:
    textColor: "{colors.torch-amber}"
  pill:
    backgroundColor: "{colors.raised-stone}"
    textColor: "{colors.torch-amber}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
  bottom-sheet:
    backgroundColor: "{colors.crypt-stone}"
    textColor: "{colors.parchment-text}"
    rounded: "{rounded.sheet}"
    padding: "16px"
---

# Design System: Loot Delve

## Overview

**Creative North Star: "The Torchlit Tally"**

Loot Delve looks like a dungeon tally sheet read by torchlight. The page is dark stone with a faint violet tint, the numbers are written in plain, tough, legible type, and light falls only on what matters: the next action in Torch Amber, the currencies, and above all the rarity of loot. A two-minute check-in on a phone should read at a glance; the tally is the game.

Everything is built for a thumb in portrait. Surfaces are flat panels separated by thin chiselled lines, controls are chunky with generous touch targets and a small press response, and the layout is a single centred column. Spectacle is rationed: glows, pulses and the summoning circle are reserved for loot, rarity and rewards, so when something does light up it means something.

The world is fantasy, but the interface is not ornate. There are no framed parchment borders or embossed metal; flavour comes from sprites, names and rarity colour, while the chrome stays sturdy and plain. It must never drift toward a generic SaaS dashboard: no corporate blues as the main accent, no light theme, no tidy stat cards with icons in coloured circles.

**Key Characteristics:**
- Dark, violet-tinted stone surfaces; no light mode.
- One warm accent (Torch Amber) for primary actions and "something to do" signals.
- A fixed five-step rarity ladder whose colours mean the same thing on gear, heroes and pets.
- Flat at rest; glow only for loot, rarity and summons.
- Chunky, tactile controls with 44px touch targets in a single mobile column.
- Every entity reads with or without a sprite.

## Colors

A near-black violet stone base, one warm torchlight accent, a small set of functional status colours, and the rarity ladder.

### Primary
- **Torch Amber** (#e0a84a): the only action colour. Primary buttons (filled, with Torch Ink text), the active tab, the "points to spend" badges and dots, reachable-node pulses, the room-choice frame and the summon panel border.
- **Torch Ink** (#1a1206): text and icons on Torch Amber fills only.

### Secondary
- **Coin Gold** (#f2c94c): gold amounts and hero stars. Never used for actions.
- **Gem Cyan** (#5fd4e8): gem amounts and gem log lines; the premium currency's only colour.

### Tertiary (functional status)
- **Blood HP** (#d9534f): the hero's HP bar.
- **Foe Crimson** (#b23a48): the enemy's HP bar.
- **Rune XP** (#5b8def): the XP bar.
- **Mend Green** (#5cc98a): healing, pet attacks, upgrade arrows (▲), "NEW" tags.
- **Warn Red** (#e06c6c): deaths, downgrade arrows (▼), penalties on keystones, destructive actions.

### Rarity
- **Common** (#b8b4bf), **Rare** (#4fa3ff), **Epic** (#b57bff), **Legendary** (#ff9a3c), **Mythic** (#ff4f7b): item names, sprite frames, hero and pet tiles, sheet top borders, summon-circle tint and log lines for drops. Mythic frames add a soft glow in their own colour.

### Neutral
- **Dungeon Dusk** (#121016): the page background.
- **Crypt Stone** (#1d1a23): cards, list rows, the tab bar, the currency bar, bottom sheets, the combat log.
- **Raised Stone** (#26222e): secondary buttons, pills, sprite-frame fill and anything that sits on a card.
- **Chisel Line** (#3a3444): every 1px border, divider and empty-state dashed outline; locked tree edges.
- **Parchment Text** (#ece8f1): primary text and numbers.
- **Ash Muted** (#9a92a6): secondary text, inactive tabs, labels, hit lines in the log.

### Effects
Small supporting values live in `src/styles/tokens.css` and are not palette colours: the cooldown shade (45% black), bar text (white on a 90% black shadow), passive-tree node fill and stroke, the tree's radial backdrop, and the summoning overlay's glow, dark and white flash. Log lines use two extra tints: crit gold (#ffd479) and skill blue (#9fd0ff). Risky rooms use a muted rust (line #6b3b2a, tag #4a2418 with #ffb08a text).

### Named Rules
**The One Torch Rule.** Torch Amber marks the next thing to do and nothing else. Never use it for decoration, headings or currency.

**The Rarity Is Sacred Rule.** The five rarity colours belong to the rarity ladder. Never reuse them for status, classes or UI chrome, and never show a rarity without its colour.

**The Currency Has One Colour Rule.** Gold is always Coin Gold, gems are always Gem Cyan, wherever they appear.

## Typography

**Body Font:** the platform system UI stack (system-ui, -apple-system, Segoe UI, Roboto, sans-serif)
**Log Font:** the platform monospace (ui-monospace, Cascadia Mono, Menlo, monospace)

**Character:** Native, plain and fast to read, so numbers feel trustworthy on any phone. The monospace combat log is the one place the tally-sheet idea shows in the type itself.

### Hierarchy
- **Headline** (700, 16px, 1.3): the floor heading and sheet titles. The largest text in the game.
- **Title** (600, 15px, 1.4): card, monster, skill and room names.
- **Title small** (600, 14px, 1.3): item names in rows and slots, segmented control labels, small buttons.
- **Body** (400, 15px, 1.4): default text and descriptions.
- **Label** (600, 13px, 0.08em, uppercase, Ash Muted): section headings such as EQUIPPED, ROSTER, TREE BONUSES, and rarity tier headers.
- **Caption** (400, 12px, 1.3): secondary lines and tab labels.
- **Micro** (650, 11px): text on stat bars, with a dark text shadow.
- **Tag** (700, 10px, 0.04em, uppercase): RISKY, AUTO, NEW, ACTIVE tags.
- **Log** (400, 13px monospace): the scrolling combat log only.

### Named Rules
**The Tabular Numbers Rule.** Any column or bar of changing numbers uses tabular figures (`font-variant-numeric: tabular-nums`) so values don't jitter as they tick.

**The No Display Type Rule.** There is no large display size. Hierarchy comes from weight, colour and position, not big headlines.

## Layout

A single centred column, max 520px wide, filling the viewport height: a currency bar on top, a scrolling content area, and a fixed bottom tab bar (64px plus the safe-area inset). Content gutters are 16px; vertical gaps between blocks are 10–12px, tighter (4–8px) inside cards. Grids are small and fixed: 2 columns for equipment slots, 3 columns for skill chips and hero/pet tiles, 5 for ×10 summon results. Above 720px nothing reflows; the column simply stays centred. Safe-area insets are respected at the top and bottom for an iOS wrapper.

Detail opens in bottom sheets that rise from the bottom edge, never centred modals. Large canvases (the passive tree) scroll inside their own framed area and open centred on the starting node.

## Elevation & Depth

Flat. Depth comes from tone, not shadow: Dungeon Dusk background, Crypt Stone surfaces, Raised Stone elements on top, each edged with a 1px Chisel Line. The only shadows are coloured glows that mean "valuable": Mythic sprite frames (10px glow in Rarity Mythic), Legendary and Mythic summon reveal cards, and the summoning circle. Sheets use a dark scrim (60% black), not a shadow.

### Shadow Vocabulary
- **Mythic glow** (`box-shadow: 0 0 10px #ff4f7b`): Mythic sprite frames.
- **Legendary reveal** (`box-shadow: 0 0 8px #ff9a3c`): Legendary summon result cards.
- **Mythic reveal** (`box-shadow: 0 0 12px #ff4f7b`): Mythic summon result cards.
- **Summon aura** (`filter: drop-shadow(0 0 8px <rarity colour>)`): the summoning circle.

### Named Rules
**The Light Means Loot Rule.** Glows, pulses and flashes are earned by rarity or reward. Ordinary panels never glow.

## Shapes

Soft, sturdy corners with no sharp edges and no fully round cards. Tags are 4px, bars and small chips 6px, controls and rows 10px, cards 12px, bottom sheets 16px on the top corners only, and pills and thin tracks fully round. Borders are 1px Chisel Line by default; empty slots use a dashed Chisel Line; rarity raises a sprite frame to a 2px border in its colour. Sheets show their rarity or class colour on a 40×4px grab handle at the top centre, never as a thick border. Sprite frames are rounded squares that clip pixel art, rendered crisp (`image-rendering: pixelated`) except smooth-scaled portraits.

**Icons** are an authored set on a 24px grid with a 1.75 stroke and round caps (sword, shield, sparkles, crown, scroll for the tabs; coin, gem, star and carets as filled glyphs). Never use emoji or Unicode symbols as icons.

## Components

### Buttons
Sturdy and tactile: solid fills, 44px tall, clear labels.
- **Shape:** gently rounded (10px).
- **Primary:** Torch Amber fill, Torch Ink text, 600 weight, 0 16px padding. One per view or sheet.
- **Default:** Raised Stone fill, 1px Chisel Line border, Parchment Text.
- **Small:** 36px tall, 14px text, for inline actions (Sell commons, Rank up, Reset).
- **Danger:** Default style with Warn Red text (Reset save).
- **Disabled:** 40% opacity, no pointer.
- **Press:** room and choice cards scale to 98% on press.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** Crypt Stone.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px Chisel Line; Torch Amber for "act now" cards (summon panel, room choice); Legendary orange for boss monsters.
- **Internal Padding:** 12px, with a 12px gap between a sprite and its content.

### List Rows and Tiles
- **Item rows:** full-width Crypt Stone rows (10px corners, 8px 10px padding) with a sprite, a rarity-coloured name, a caption, and a compare score (▲ Mend Green / ▼ Warn Red).
- **Hero and pet tiles:** 3-column grid, centred sprite, name and stars or level; unowned shows "???" at 45% opacity; the active one gets a Torch Amber border and an ACTIVE tag.

### Navigation
- **Tab bar:** five equal tabs (Fight, Gear, Skills, Heroes, Stats) with a glyph over a 12px label; Ash Muted inactive, Torch Amber active; an 8px Torch Amber dot marks tabs with something to spend.
- **Segmented control:** inside a tab (Active skills / Passive tree, Heroes / Pets); Crypt Stone track, Raised Stone selected segment, optional amber dot.
- **Currency bar:** right-aligned gold (●) and gems (◆) in their currency colours, tabular figures.

### Bottom Sheets
Rise from the bottom over a dark scrim with a short exponential ease-out slide (0.22s). 16px top corners, a grab handle in the rarity or class colour, a headline-size title in the same colour, and a two-button action row (default + primary) or one full-width button. They are real dialogs: Escape or a tap on the scrim closes them, focus is trapped inside and restored on close.

### Stat Bars
18px tall (12px for XP), 6px corners, a near-black track, the fill in its status colour, and the value centred on top in 11px bold text with a dark shadow. Fill widths ease over 0.12s.

### Sprite Frame (signature)
A rounded square in Raised Stone with a 2px border in the rarity colour, holding a sprite or, when there is none, the entity's initials in the rarity colour. This is how art stays optional everywhere.

### Room Choice (signature)
An amber-framed card that replaces the monster card after a boss: a draining amber timer bar, then three tappable room rows with an icon, name, description, and RISKY or AUTO tags.

### Summoning Circle (signature)
A full-screen dark overlay with a spinning rune ring, a counter-rotating hexagram and a charging core, all tinted to the best rarity pulled; Legendary and Mythic add light beams and a shake before a flash. Tap to skip; skipped entirely under reduced motion.

## Do's and Don'ts

### Do:
- **Do** keep every touch target at least 44px (36px only for inline small buttons).
- **Do** colour every rarity mention with its rarity colour, and every currency amount with its currency colour.
- **Do** show numbers with tabular figures and keep them the most legible thing on screen.
- **Do** give every sprite slot a framed initials fallback so a missing image never breaks the layout.
- **Do** open details in bottom sheets and keep the main column single and centred at 520px max.
- **Do** respect safe-area insets and `prefers-reduced-motion`.

### Don't:
- **Don't** make it look like a generic SaaS dashboard: no corporate-blue primary, no light theme, no icon-in-a-circle stat cards, no tidy KPI grids.
- **Don't** use Torch Amber for anything that isn't the next action or a "something to spend" signal.
- **Don't** add drop shadows to ordinary panels; glow is reserved for loot and summons.
- **Don't** reuse rarity colours for classes, status or decoration.
- **Don't** add ornate fantasy chrome (parchment textures, metal frames, embossed borders); flavour comes from sprites, names and rarity.
- **Don't** introduce large display headlines; hierarchy comes from weight, colour and placement.
