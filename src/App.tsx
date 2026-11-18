import { useState } from 'react';
import { FightView } from './components/FightView';
import { GearView } from './components/GearView';
import { HeroView } from './components/HeroView';
import { HeroesView } from './components/HeroesView';
import { PetsView } from './components/PetsView';
import { Segmented } from './components/Segmented';
import { SkillsView } from './components/SkillsView';
import { TreeView } from './components/TreeView';
import { canRankUp } from './game/engine';
import { summonCost } from './game/gacha';
import { EGG_COST } from './game/pets';
import { SKILL_ORDER } from './game/skills';
import { passivePoints } from './game/tree';
import { useGame } from './useGame';

type Tab = 'fight' | 'gear' | 'skills' | 'heroes' | 'stats';
type SkillsSub = 'active' | 'tree';
type HeroesSub = 'heroes' | 'pets';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'fight', label: 'Fight', icon: '⚔' },
  { id: 'gear', label: 'Gear', icon: '🛡' },
  { id: 'skills', label: 'Skills', icon: '✦' },
  { id: 'heroes', label: 'Heroes', icon: '♛' },
  { id: 'stats', label: 'Stats', icon: '☰' },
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
        <span className="gold">● {state.hero.gold.toLocaleString()}</span>
        <span className="gem">◆ {state.hero.gems.toLocaleString()}</span>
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
        {tab === 'stats' && <HeroView state={state} onReset={reset} />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'active' : ''}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
          >
            <span className="tab-icon" aria-hidden>
              {t.icon}
            </span>
            {t.label}
            {badges[t.id] && <span className="badge" aria-label="something to spend" />}
          </button>
        ))}
      </nav>
    </div>
  );
}
