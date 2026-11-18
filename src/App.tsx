import { useState } from 'react';
import { canRankUp } from './game/engine';
import { summonCost } from './game/gacha';
import { EGG_COST } from './game/pets';
import { SKILL_ORDER } from './game/skills';
import { passivePoints } from './game/tree';
import { FightView } from './screens/FightView';
import { GearView } from './screens/GearView';
import { HeroesView } from './screens/HeroesView';
import { PetsView } from './screens/PetsView';
import { SkillsView } from './screens/SkillsView';
import { StatsView } from './screens/StatsView';
import { TreeView } from './screens/TreeView';
import { Icon, type IconName } from './ui/Icon';
import { Gems, Gold } from './ui/primitives';
import { Segmented } from './ui/Segmented';
import { useGame } from './useGame';

type Tab = 'fight' | 'gear' | 'skills' | 'heroes' | 'stats';
type SkillsSub = 'active' | 'tree';
type HeroesSub = 'heroes' | 'pets';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'fight', label: 'Fight', icon: 'sword' },
  { id: 'gear', label: 'Gear', icon: 'shield' },
  { id: 'skills', label: 'Skills', icon: 'sparkles' },
  { id: 'heroes', label: 'Heroes', icon: 'crown' },
  { id: 'stats', label: 'Stats', icon: 'scroll' },
];

export default function App() {
  const { state, act, reset } = useGame();
  const [tab, setTab] = useState<Tab>('fight');
  const [skillsSub, setSkillsSub] = useState<SkillsSub>('active');
  const [heroesSub, setHeroesSub] = useState<HeroesSub>('heroes');

  const activeBadge = SKILL_ORDER.some((id) => canRankUp(state.hero, id));
  const treeBadge = passivePoints(state) > 0;
  const summonBadge = state.hero.gems >= summonCost(1);
  const eggBadge = state.hero.gold >= EGG_COST;

  const badges: Partial<Record<Tab, boolean>> = {
    skills: activeBadge || treeBadge,
    heroes: summonBadge || eggBadge,
  };

  return (
    <div className="app">
      <header className="topbar">
        <span className="topbar-title">Loot Delve</span>
        <div className="topbar-purse" aria-label="Currencies">
          <Gold value={state.hero.gold} />
          <Gems value={state.hero.gems} />
        </div>
      </header>

      <main className="content">
        {tab === 'fight' && <FightView state={state} act={act} />}
        {tab === 'gear' && <GearView state={state} act={act} />}
        {tab === 'skills' && (
          <>
            <Segmented
              value={skillsSub}
              onChange={setSkillsSub}
              options={[
                { id: 'active', label: 'Active skills', badge: activeBadge },
                { id: 'tree', label: 'Passive tree', badge: treeBadge },
              ]}
            />
            {skillsSub === 'active' ? <SkillsView state={state} act={act} /> : <TreeView state={state} act={act} />}
          </>
        )}
        {tab === 'heroes' && (
          <>
            <Segmented
              value={heroesSub}
              onChange={setHeroesSub}
              options={[
                { id: 'heroes', label: 'Heroes', badge: summonBadge },
                { id: 'pets', label: 'Pets', badge: eggBadge },
              ]}
            />
            {heroesSub === 'heroes' ? <HeroesView state={state} act={act} /> : <PetsView state={state} act={act} />}
          </>
        )}
        {tab === 'stats' && <StatsView state={state} onReset={reset} />}
      </main>

      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className="tab"
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
          >
            <Icon name={t.icon} size={22} />
            {t.label}
            {badges[t.id] && <span className="tab-dot" />}
            {badges[t.id] && <span className="visually-hidden">, something to spend</span>}
          </button>
        ))}
      </nav>
    </div>
  );
}
