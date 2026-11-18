import { useState } from 'react';
import { FightView } from './components/FightView';
import { GearView } from './components/GearView';
import { HeroView } from './components/HeroView';
import { SkillsView } from './components/SkillsView';
import { canRankUp } from './game/engine';
import { SKILL_ORDER } from './game/skills';
import { useGame } from './useGame';

type Tab = 'fight' | 'gear' | 'skills' | 'hero';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'fight', label: 'Fight', icon: '⚔' },
  { id: 'gear', label: 'Gear', icon: '🛡' },
  { id: 'skills', label: 'Skills', icon: '✦' },
  { id: 'hero', label: 'Hero', icon: '☺' },
];

export default function App() {
  const { state, act, reset } = useGame();
  const [tab, setTab] = useState<Tab>('fight');

  const skillBadge = SKILL_ORDER.some((id) => canRankUp(state.hero, id));

  return (
    <div className="app">
      <main className="content">
        {tab === 'fight' && <FightView state={state} act={act} />}
        {tab === 'gear' && <GearView state={state} act={act} />}
        {tab === 'skills' && <SkillsView state={state} act={act} />}
        {tab === 'hero' && <HeroView state={state} onReset={reset} />}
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
            {t.id === 'skills' && skillBadge && <span className="badge" aria-label="points to spend" />}
          </button>
        ))}
      </nav>
    </div>
  );
}
