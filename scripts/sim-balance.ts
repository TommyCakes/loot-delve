// Headless greedy player: equips best gear, ranks skills, spends tree points,
// retries after a death once it has grinded a bit. Prints when each depth is reached.
import { newGame, tick, equip, rankUpSkill, allocateNode, setAutoAdvance, setTier, heroStats, sellUpTo } from '../src/game/engine';
import { itemScore } from '../src/game/items';
import { monsterScale } from '../src/game/balance';
import { TREE_NODES, canAllocate } from '../src/game/tree';
import { depth } from '../src/game/tiers';
import type { SkillId, Slot } from '../src/game/types';

const HOURS = Number(process.argv[2] ?? 3);
const DT = 0.1;
const s = newGame();
s.autoAdvance = true;
let t = 0;
let deaths = 0;
let lastDeathAt = -1e9;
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
  if (s.tiersUnlocked > s.tier + 1) setTier(s, s.tier + 1);
};

while (t < HOURS * 3600) {
  const before = s.floor;
  const wasAuto = s.autoAdvance;
  tick(s, DT);
  t += DT;
  if (wasAuto && !s.autoAdvance) { deaths++; lastDeathAt = t; }
  if (!s.autoAdvance && t - lastDeathAt > 120) setAutoAdvance(s, true); // grind 2 min, retry
  const d = depth(s);
  if (!reached.has(d) && s.floor !== before) {
    const st = heroStats(s);
    reached.set(d, { t, lvl: s.hero.level, deaths, atk: Math.round(st.attack), hp: Math.round(st.maxHp), def: Math.round(st.defense) });
  }
  if (Math.round(t / DT) % 300 === 0) manage();
}
const rows = [...reached.entries()].sort((a, b) => a[0] - b[0]);
for (const [d, r] of rows) if (d % 5 === 0 || d === rows.at(-1)![0]) console.log(`depth ${String(d).padStart(3)}  ${(r.t / 60).toFixed(1).padStart(6)} min  lvl ${r.lvl}  deaths ${r.deaths}  hero atk/hp/def ${r.atk}/${r.hp}/${r.def}  mob hp/atk ${Math.round(monsterScale(d).hp)}/${Math.round(monsterScale(d).attack)}`);
const st = heroStats(s);
console.log(`end: depth ${depth(s)} lvl ${s.hero.level} deaths ${deaths} gold ${Math.round(s.hero.gold)} atk ${Math.round(st.attack)} hp ${Math.round(st.maxHp)} def ${Math.round(st.defense)} | monster hp ${s.monster.maxHp} atk ${s.monster.attack}`);
