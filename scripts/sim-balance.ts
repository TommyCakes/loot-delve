// Headless greedy player for checking the difficulty curve and the economy.
//   npx tsx scripts/sim-balance.ts [hours] [strong]
// Always: equips its best gear, ranks skills, spends tree points at random.
// "strong" plays like someone using every system: hatches and levels pets, salvages
// low gear, upgrades / reforges / enchants its equipped gear with the Blacksmith and
// Enchanter, and buys bag space. Each death ends the run; the next one starts at the
// deepest checkpoint of its highest tier. Prints depth milestones, then where the gold went.
import { bagCap, bagUpgradeCost, BAG_MAX_UPGRADES } from '../src/game/balance';
import {
  allocateNode,
  buyEgg,
  equip,
  heroStats,
  newGame,
  rankUpSkill,
  returnToCamp,
  salvageUpTo,
  sellUpTo,
  setActivePet,
  startDungeon,
  startRun,
  tick,
  upgradePet,
} from '../src/game/engine';
import {
  affordable,
  canEnchant,
  canReforge,
  enchantCost,
  enchantDust,
  enchantItem,
  reforgeCost,
  reforgeItem,
  upgradeCost,
  upgradeIron,
  upgradeItem,
  MAX_UPGRADE,
} from '../src/game/forge';
import { itemScore } from '../src/game/items';
import { monsterScale } from '../src/game/balance';
import { PET_MAX_LEVEL } from '../src/game/pets';
import { buyBagUpgrade } from '../src/game/shop';
import { TREE_NODES, canAllocate } from '../src/game/tree';
import { checkpointsFor, deepest, depth } from '../src/game/tiers';
import type { GameState, Slot } from '../src/game/types';
import { SKILL_ORDER } from '../src/game/skills';

const HOURS = Number(process.argv[2] ?? 3);
const STRONG = process.argv[3] === 'strong';
const DT = 0.1;
const s = newGame();
let t = 0;
let deaths = 0;
const reached = new Map<number, Record<string, number>>();
const spent: Record<string, number> = { forge: 0, pets: 0, bag: 0 };
let earned = 0;

/** Run an action and book the gold it cost under a heading. */
const spend = (what: string, fn: (st: GameState) => unknown) => {
  const before = s.hero.gold;
  fn(s);
  spent[what] += Math.max(0, before - s.hero.gold);
};

const manage = () => {
  for (const slot of ['weapon', 'helm', 'chest', 'ring'] as Slot[]) {
    const cur = s.hero.equipped[slot];
    let best = cur ? itemScore(cur) : -1;
    let id: string | null = null;
    // upgrades stay with the item, so a strong player keeps +3 or better gear (and reforges it)
    // unless a drop clearly beats it
    if (STRONG && cur && (cur.upgrade ?? 0) >= 3) best *= 1.3;
    for (const it of s.inventory) if (it.slot === slot && itemScore(it) > best) { best = itemScore(it); id = it.id; }
    if (id) equip(s, id);
  }
  if (s.inventory.length > 60) {
    if (STRONG) salvageUpTo(s, 'epic');
    sellUpTo(s, 'epic');
  }
  for (let i = 0; i < 5; i++) for (const id of SKILL_ORDER) rankUpSkill(s, id);
  for (let i = 0; i < 3; i++) {
    const opts = TREE_NODES.filter((n) => canAllocate(s, n.id));
    if (!opts.length) break;
    allocateNode(s, opts[Math.floor(Math.random() * opts.length)].id);
  }
  if (STRONG) {
    // forge: keep equipped gear near the deepest item level, then push upgrades
    for (const item of Object.values(s.hero.equipped)) {
      if (!item) continue;
      const lag = (item.upgrade ?? 0) >= 3 ? 3 : 8;
      if (canReforge(s, item) && deepest(s) - item.itemLevel >= lag &&s.hero.gold > reforgeCost(s, item) * 2) {
        spend('forge', (st) => reforgeItem(st, item.id));
      }
      for (let i = 0; i < 3 && (item.upgrade ?? 0) < MAX_UPGRADE; i++) {
        if (!affordable(s, upgradeCost(item) * 1.5, { iron: upgradeIron(item) })) break;
        spend('forge', (st) => upgradeItem(st, item.id));
      }
      if (canEnchant(item) && !item.enchant && affordable(s, enchantCost(item) * 1.5, { dust: enchantDust(item) })) {
        spend('forge', (st) => enchantItem(st, item.id));
      }
    }
    // pets: hatch, level, keep the strongest out
    for (let i = 0; i < 3; i++) spend('pets', buyEgg);
    for (const id of Object.keys(s.pets)) for (let i = 0; i < 3; i++) spend('pets', (st) => upgradePet(st, id));
    const best = Object.keys(s.pets).sort((a, b) => s.pets[b].level - s.pets[a].level)[0];
    if (best && s.activePetId !== best) setActivePet(s, best);
    if ((s.bagUpgrades ?? 0) < BAG_MAX_UPGRADES && s.hero.gold > bagUpgradeCost(s.bagUpgrades ?? 0) * 3) {
      spend('bag', buyBagUpgrade);
    }
  }
  // a cleared tier: go back to camp and start the next one
  if (s.run && s.tiersUnlocked > s.tier + 1) returnToCamp(s);
};

const dng = { runs: 0, cleared: 0, keys: 0 };
/** At camp with a key, a strong player runs the dungeon it needs most. */
const pickDungeon = () => {
  if (Object.keys(s.pets).length < 4) return 'beastDen' as const;
  if (s.materials.iron < 80) return 'ironMine' as const;
  if (s.materials.dust < 20) return 'arcaneVault' as const;
  return 'gildedHoard' as const;
};

const begin = () => {
  if (STRONG && s.keys > 0) {
    startDungeon(s, pickDungeon());
    if (s.run) { dng.runs++; return; }
  }
  const tier = s.tiersUnlocked - 1;
  const cps = checkpointsFor(s, tier);
  startRun(s, tier, cps[cps.length - 1]);
};

const snapshots: string[] = [];
while (t < HOURS * 3600) {
  if (!s.run) {
    if (s.lastRun?.dungeon) { if (s.lastRun.cleared) dng.cleared++; }
    else if (s.lastRun?.killedBy) deaths++;
    begin();
  }
  const before = depth(s);
  const gold0 = s.hero.gold;
  tick(s, DT);
  earned += Math.max(0, s.hero.gold - gold0);
  t += DT;
  const d = depth(s);
  if (!reached.has(d) && d !== before && s.run) {
    const st = heroStats(s);
    reached.set(d, { t, lvl: s.hero.level, deaths, atk: Math.round(st.attack), hp: Math.round(st.maxHp), def: Math.round(st.defense) });
  }
  if (Math.round(t / DT) % 300 === 0) manage();
  if (Math.round(t / DT) % 36000 === 0) {
    const pet = Object.values(s.pets).reduce((m, p) => Math.max(m, p.level), 0);
    snapshots.push(
      `  ${(t / 3600).toFixed(0)}h: depth ${depth(s)} (best ${deepest(s)}), lvl ${s.hero.level}, gold ${Math.round(s.hero.gold).toLocaleString()}, ` +
        `kill gold ${Math.round(monsterScale(deepest(s)).gold).toLocaleString()}, best pet ${pet}/${PET_MAX_LEVEL}, pets ${Object.keys(s.pets).length}, ` +
        `iron ${s.materials.iron}, dust ${s.materials.dust}, gear +${Object.values(s.hero.equipped).map((i) => i?.upgrade ?? 0).join('/+')}`,
    );
  }
}
console.log(`dungeons: ${dng.runs} runs, ${dng.cleared} cleared, ${s.keys} keys left`);
const rows = [...reached.entries()].sort((a, b) => a[0] - b[0]);
for (const [d, r] of rows) {
  if (d % 10 !== 0 && d !== rows.at(-1)![0]) continue;
  const m = monsterScale(d);
  console.log(
    `depth ${String(d).padStart(3)}  ${(r.t / 60).toFixed(0).padStart(4)} min  lvl ${r.lvl}  deaths ${r.deaths}  ` +
      `hero atk/hp/def ${r.atk}/${r.hp}/${r.def}  mob hp/atk ${Math.round(m.hp)}/${Math.round(m.attack)}`,
  );
}
console.log(snapshots.join('\n'));
const totalSpent = spent.forge + spent.pets + spent.bag;
console.log(
  `end: depth ${depth(s)} lvl ${s.hero.level} deaths ${deaths} bag ${s.inventory.length}/${bagCap(s)} | gold earned ${Math.round(earned).toLocaleString()}, ` +
    `spent forge ${Math.round(spent.forge).toLocaleString()} pets ${Math.round(spent.pets).toLocaleString()} bag ${Math.round(spent.bag).toLocaleString()} ` +
    `(${earned ? Math.round((totalSpent / earned) * 100) : 0}% of income), banked ${Math.round(s.hero.gold).toLocaleString()}`,
);
