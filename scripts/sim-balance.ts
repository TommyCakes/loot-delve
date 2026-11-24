// Headless greedy player for checking the difficulty curve.
//   npx tsx scripts/sim-balance.ts [hours] [strong]
// It equips its best gear, ranks skills and spends tree points at random. With
// "strong" it also hatches and levels pets and keeps the strongest one out, like a
// player who uses every system. Each death ends the run; it starts the next one at
// the deepest checkpoint of its highest tier. Prints when each depth is first reached.
import {
  allocateNode,
  buyEgg,
  equip,
  heroStats,
  newGame,
  rankUpSkill,
  returnToCamp,
  sellUpTo,
  setActivePet,
  startRun,
  tick,
  upgradePet,
} from '../src/game/engine';
import { itemScore } from '../src/game/items';
import { monsterScale } from '../src/game/balance';
import { TREE_NODES, canAllocate } from '../src/game/tree';
import { checkpointsFor, depth } from '../src/game/tiers';
import type { SkillId, Slot } from '../src/game/types';

const HOURS = Number(process.argv[2] ?? 3);
const STRONG = process.argv[3] === 'strong';
const DT = 0.1;
const s = newGame();
let t = 0;
let deaths = 0;
const reached = new Map<number, Record<string, number>>();
const SKILLS: SkillId[] = ['powerStrike', 'fireball', 'battleCry', 'secondWind'];

const manage = () => {
  for (const slot of ['weapon', 'helm', 'chest', 'ring'] as Slot[]) {
    const cur = s.hero.equipped[slot];
    let best = cur ? itemScore(cur) : -1;
    let id: string | null = null;
    for (const it of s.inventory) if (it.slot === slot && itemScore(it) > best) { best = itemScore(it); id = it.id; }
    if (id) equip(s, id);
  }
  if (s.inventory.length > 60) sellUpTo(s, 'epic');
  for (let i = 0; i < 5; i++) for (const id of SKILLS) rankUpSkill(s, id);
  for (let i = 0; i < 3; i++) {
    const opts = TREE_NODES.filter((n) => canAllocate(s, n.id));
    if (!opts.length) break;
    allocateNode(s, opts[Math.floor(Math.random() * opts.length)].id);
  }
  if (STRONG) {
    for (let i = 0; i < 3; i++) buyEgg(s);
    for (const id of Object.keys(s.pets)) for (let i = 0; i < 3; i++) upgradePet(s, id);
    const best = Object.keys(s.pets).sort((a, b) => s.pets[b].level - s.pets[a].level)[0];
    if (best && s.activePetId !== best) setActivePet(s, best);
  }
  // a cleared tier: go back to camp and start the next one
  if (s.run && s.tiersUnlocked > s.tier + 1) returnToCamp(s);
};

const begin = () => {
  const tier = s.tiersUnlocked - 1;
  const cps = checkpointsFor(s, tier);
  startRun(s, tier, cps[cps.length - 1]);
};

while (t < HOURS * 3600) {
  if (!s.run) {
    if (s.lastRun?.killedBy) deaths++;
    begin();
  }
  const before = depth(s);
  tick(s, DT);
  t += DT;
  const d = depth(s);
  if (!reached.has(d) && d !== before && s.run) {
    const st = heroStats(s);
    reached.set(d, { t, lvl: s.hero.level, deaths, atk: Math.round(st.attack), hp: Math.round(st.maxHp), def: Math.round(st.defense) });
  }
  if (Math.round(t / DT) % 300 === 0) manage();
}
const rows = [...reached.entries()].sort((a, b) => a[0] - b[0]);
for (const [d, r] of rows) {
  if (d % 5 !== 0 && d !== rows.at(-1)![0]) continue;
  const m = monsterScale(d);
  console.log(
    `depth ${String(d).padStart(3)}  ${(r.t / 60).toFixed(1).padStart(6)} min  lvl ${r.lvl}  deaths ${r.deaths}  ` +
      `hero atk/hp/def ${r.atk}/${r.hp}/${r.def}  mob hp/atk ${Math.round(m.hp)}/${Math.round(m.attack)}`,
  );
}
console.log(`end: depth ${depth(s)} lvl ${s.hero.level} deaths ${deaths} gold ${Math.round(s.hero.gold)}`);
