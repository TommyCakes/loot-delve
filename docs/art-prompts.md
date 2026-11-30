# Art prompt pack

Prompts for generating Loot Delve art in an image tool. Each asset has a file name; drop finished images into the folder named and tell Claude, who will trim, scale and wire them in. The placeholders in `public/sprites/dungeons/` were drawn in code (`scripts/draw-dungeon-sprites.py`) and can be replaced one at a time.

## How to generate

- Square canvas, one creature, centred, whole body in frame, nothing cropped.
- Plain flat background (transparent if the tool allows, otherwise solid #ff00ff magenta so it can be keyed out).
- Generate large (1024 px is fine); the game shows sprites at 64 px inside a ring medallion, so the silhouette must read when tiny.
- Keep the same style block on every prompt so the set matches the existing RLTiles monsters.
- No text, no frame, no border, no ground shadow beyond a faint one under the feet.
- Check the tool's licence allows commercial use before the App Store release.

## Style block (paste in front of every monster prompt)

> Retro roguelike pixel art sprite, 32x32 pixel grid upscaled crisply, three-quarter view facing right, dark 1-pixel outline, soft shading with light from the top left, muted earthy palette with one glowing accent colour, classic 1990s dungeon-crawler tile style, single creature, centred, full body, plain flat background, no text.

Negative prompt (if the tool has one): humans, faces of people, text, watermark, frame, blurry, photo, 3D render, anti-aliased edges, gradient background.

## Dungeon monsters (`public/sprites/dungeons/`)

### Iron Mine (rust, iron, ember)

| File | Prompt |
|---|---|
| `rust-golem.png` | A blocky golem made of rusted iron plates and ore, square head with two glowing orange eye slits, heavy fists, spots of green verdigris. |
| `tunnel-borer.png` | A segmented purple-grey cave worm rearing up, its head a metal drill cone, small red eyes, coils trailing behind. |
| `slag-crawler.png` | A low, wide beetle-like crawler with a crust of dark cooled slag, glowing orange lava cracks across its back, six stubby legs. |
| `forge-colossus.png` (boss) | A huge armoured iron giant, dark gunmetal plates, broad pauldrons, a glowing ember core in its chest, slit visor glowing orange. Larger and grander than the others. |

### Arcane Vault (stone, violet, cyan runes)

| File | Prompt |
|---|---|
| `rune-sentinel.png` | A grey stone obelisk guardian with a pointed top, a zigzag cyan rune glowing down its front, two floating stone fists at its sides, cyan eye points. |
| `mana-wisp.png` | A floating orb of violet magic with a bright white-lilac core and a comet tail of purple light, small sparks around it. |
| `grimoire-horror.png` | An open spellbook with a dark red cover, a fanged mouth where the pages meet, and one red eye on a stalk rising from the spine. |
| `vault-warden.png` (boss) | An empty floating violet robe with a deep hood and no face, only two cyan glowing eyes in the dark, gold trim, holding a staff topped with a cyan crystal. |

### Gilded Hoard (gold, treasure, jade)

| File | Prompt |
|---|---|
| `coin-mimic.png` | A wooden treasure chest with gold bands, its lid sprung open as a toothy mouth with a long pink tongue, gold coins spilling around it. |
| `gilded-scarab.png` | A large golden scarab beetle seen from above at an angle, jade spots on its shell, red eyes, spindly dark legs and antennae. |
| `hoard-drake.png` | A small olive-gold dragon with leathery wings spread, long tail, red eye, standing among a few gold coins. |
| `gold-gorged-wyrm.png` (boss) | A fat golden wyrm coiled on a heap of gold coins, pale gold belly, long neck and horned head, red eye, small wings. Larger and grander than the others. |

### Beast Den (fur, bone, ember eyes)

| File | Prompt |
|---|---|
| `dire-wolf.png` | A lean grey dire wolf in side view, bared white fangs, yellow eyes, bushy tail. |
| `cave-bear.png` | A heavy brown cave bear on all fours, round ears, pale muzzle, small black eyes. |
| `razorback.png` | A dark bristled boar with a ridge of spines along its back, curved white tusks, red eye. |
| `den-mother.png` (boss) | A huge dark wolf-mother with a silver mane, glowing orange eyes, a small cub at her feet. Larger and grander than the others. |

## Still wanted elsewhere

| File | Prompt |
|---|---|
| `public/sprites/heroes/mythic.png` | Painted fantasy portrait, head and shoulders, of a radiant hero in crimson-and-rose armour with a halo of red light; matches the four existing hero portraits in framing and finish; plain dark background, no text. (Look at the existing portraits in `public/sprites/heroes/` and match them.) |
| `public/textures/rune-ring.png` | Seamless circular ring of carved slate-blue runes on near-black stone, seen straight on, thin and even, centre transparent, 1024x1024; for the Fight screen's scrying ring (palette: #3d5470 ring, #5c7896 runes, #07080c background). |
| `public/sprites/npc/ithra.png` | Square pixel-art portrait (64x64, or 256x256 to scale down) of Ithra, a spirit who lives in a scrying ring: a pale bone-and-slate wisp of a face, a flame-like tip leaning to one side, two soft white glowing eyes, a thin trailing wisp below; calm, ancient, faintly kind; a thin ring of slate-blue runes around it; transparent background, no text. Palette: bone #cec8ba, mist #969ca8, ring #3d5470, runes #5c7896; no cyan, gold or bright colours. |
