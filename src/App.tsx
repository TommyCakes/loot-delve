import { useState } from 'react';
import { FightView } from './components/FightView';
import { GearView } from './components/GearView';
import { HeroView } from './components/HeroView';
import { HeroesView } from './components/HeroesView';
import { summonCost } from './game/gacha';
import { SkillsView } from './components/SkillsView';
import { canRankUp } from './game/engine';
import { SKILL_ORDER } from './game/skills';
import { useGame } from './useGame';

type Tab = 'fight' | 'gear' | 'skills' | 'heroes' | 'stats';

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

  const badges: Partial<Record<Tab, boolean>> = {
    skills: SKILL_ORDER.some((id) => canRankUp(state.hero, id)),
    heroes: state.hero.gold >= summonCost(1),
  };

  return (
    <div className="app">
      <main className="content">
        {tab === 'fight' && <FightView state={state} act={act} />}
        {tab === 'gear' && <GearView state={state} act={act} />}
        {tab === 'skills' && <SkillsView state={state} act={act} />}
        {tab === 'heroes' && <HeroesView state={state} act={act} />}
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
