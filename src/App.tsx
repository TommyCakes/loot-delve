import { useRef, useState } from 'react';
import { canRankUp } from './game/engine';
import { summonCost } from './game/gacha';
import { FRAGMENTS_PER_SUMMON, TORCH_MAX } from './game/minigames';
import { DevConsole } from './screens/DevConsole';
import { GamesView } from './screens/GamesView';
import { currentEggCost } from './game/engine';
import { SKILL_ORDER } from './game/skills';
import { passivePoints } from './game/tree';
import { FightView } from './screens/FightView';
import { GearView } from './screens/GearView';
import { HeroesView } from './screens/HeroesView';
import { PetsView } from './screens/PetsView';
import { ShopView } from './screens/ShopView';
import { SkillsView } from './screens/SkillsView';
import { StatsView } from './screens/StatsView';
import { TreeView } from './screens/TreeView';
import { Icon, type IconName } from './ui/Icon';
import { Gems, Gold } from './ui/primitives';
import { Segmented } from './ui/Segmented';
import { useGame } from './useGame';
import { useCloudSync } from './online/useCloudSync';
import { CloudChoice } from './screens/CloudChoice';
import { GuideBubble } from './screens/GuideBubble';
import { pendingTip, replayGuide } from './game/tips';

type Tab = 'fight' | 'gear' | 'skills' | 'heroes' | 'games' | 'stats';
type SkillsSub = 'active' | 'tree';
type HeroesSub = 'heroes' | 'pets';
type GearSub = 'bag' | 'shop';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'fight', label: 'Fight', icon: 'sword' },
  { id: 'gear', label: 'Gear', icon: 'shield' },
  { id: 'skills', label: 'Skills', icon: 'sparkles' },
  { id: 'heroes', label: 'Heroes', icon: 'crown' },
  { id: 'games', label: 'Games', icon: 'dice' },
  { id: 'stats', label: 'Stats', icon: 'scroll' },
];

const DEV_KEY = 'loot-delve-dev';
const readDevFlag = () => {
  try {
    return import.meta.env.DEV || localStorage.getItem(DEV_KEY) === '1';
  } catch {
    return import.meta.env.DEV;
  }
};

export default function App() {
  const { state, act, reset, replaceState, getState } = useGame();
  const cloud = useCloudSync(getState, replaceState);
  const [tab, setTab] = useState<Tab>('fight');
  const [skillsSub, setSkillsSub] = useState<SkillsSub>('active');
  const [heroesSub, setHeroesSub] = useState<HeroesSub>('heroes');
  const [gearSub, setGearSub] = useState<GearSub>('bag');
  const [devMode, setDevMode] = useState(readDevFlag);
  const [devOpen, setDevOpen] = useState(false);
  const titleTaps = useRef<number[]>([]);
  const tip = pendingTip(state, tab);

  // five quick taps on the title toggle dev mode (works in any build, e.g. TestFlight)
  const tapTitle = () => {
    const now = Date.now();
    titleTaps.current = [...titleTaps.current.filter((t) => now - t < 2000), now];
    if (titleTaps.current.length >= 5) {
      titleTaps.current = [];
      const next = !devMode;
      setDevMode(next);
      try {
        localStorage.setItem(DEV_KEY, next ? '1' : '0');
      } catch {
        // storage unavailable: dev mode lasts for this session only
      }
    }
  };

  const activeBadge = SKILL_ORDER.some((id) => canRankUp(state, id));
  const treeBadge = passivePoints(state) > 0;
  const summonBadge = state.hero.gems >= summonCost(1) || state.fragments >= FRAGMENTS_PER_SUMMON;
  const eggBadge = state.hero.gold >= currentEggCost(state);

  const badges: Partial<Record<Tab, boolean>> = {
    skills: activeBadge || treeBadge,
    heroes: summonBadge || eggBadge,
    games: state.torches >= TORCH_MAX,
  };

  return (
    <div className="app">
      <header className="topbar">
        <span className="topbar-title" onClick={tapTitle}>
          Loot Delve
        </span>
        <div className="topbar-purse" aria-label="Currencies">
          {devMode && (
            <button type="button" className="dev-btn" aria-label="Open developer console" onClick={() => setDevOpen(true)}>
              <Icon name="wrench" size={16} />
            </button>
          )}
          <Gold value={state.hero.gold} />
          <Gems value={state.hero.gems} />
        </div>
      </header>

      <main className="content">
        {tab === 'fight' && <FightView state={state} act={act} />}
        {tab === 'gear' && (
          <>
            <Segmented
              value={gearSub}
              onChange={setGearSub}
              options={[
                { id: 'bag', label: 'Bag' },
                { id: 'shop', label: 'Shop' },
              ]}
            />
            {gearSub === 'bag' ? <GearView state={state} act={act} /> : <ShopView state={state} act={act} />}
          </>
        )}
        {tab === 'games' && <GamesView state={state} act={act} />}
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
        {tab === 'stats' && <StatsView state={state} onReset={reset} cloud={cloud.status} onSyncNow={cloud.syncNow} onReplayGuide={() => act(replayGuide)} />}
      </main>
      {cloud.choice && <CloudChoice cloud={cloud.choice} local={state} onKeep={cloud.resolve} />}
      {tip && !devOpen && !cloud.choice && <GuideBubble tip={tip} act={act} />}
      {devOpen && <DevConsole state={state} act={act} onClose={() => setDevOpen(false)} />}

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
