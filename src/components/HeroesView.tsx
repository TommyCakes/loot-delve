import { useCallback, useRef, useState } from 'react';
import { RARITIES } from '../game/balance';
import { heroEffects } from '../game/engine';
import {
  EPIC_PITY,
  LEGENDARY_PITY,
  SUMMON_RATES,
  setActiveHero,
  summon,
  summonCost,
  type SummonResult,
} from '../game/gacha';
import { HEROES, MAX_STARS, STAR_BONUS, describeEffects, getHero, scaledEffects, type HeroDef } from '../game/heroes';
import type { GameState, Rarity } from '../game/types';
import { Sprite } from './Sprite';
import { SummonCircle } from './SummonCircle';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
  mythic: 'Mythic',
};

// best first
const TIERS = [...RARITIES].reverse();

export const HeroesView = ({ state, act }: Props) => {
  const [results, setResults] = useState<SummonResult[] | null>(null);
  const [summoning, setSummoning] = useState<SummonResult[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRates, setShowRates] = useState(false);
  const gems = state.hero.gems;
  const owned = Object.keys(state.roster).length;

  const doSummon = (count: 1 | 10) => {
    let out: SummonResult[] = [];
    act((s) => {
      out = summon(s, count);
    });
    if (out.length) {
      pendingRef.current = out;
      setSummoning(out); // play the circle, then show results
    }
  };

  const pendingRef = useRef<SummonResult[] | null>(null);
  const finishSummon = useCallback(() => {
    if (pendingRef.current) setResults(pendingRef.current);
    pendingRef.current = null;
    setSummoning(null);
  }, []);

  const bestRarity = (list: SummonResult[]) =>
    list.reduce<Rarity>((best, r) => (RARITIES.indexOf(r.rarity) > RARITIES.indexOf(best) ? r.rarity : best), 'common');

  const selected = selectedId ? getHero(selectedId) : null;

  return (
    <div className="view heroes">
      <section className="card summon">
        <div className="grow">
          <div className="row-between">
            <strong>Summon heroes</strong>
            <span className="gem">◆ {gems.toLocaleString()}</span>
          </div>
          <small className="muted">
            Epic+ in {EPIC_PITY - state.pity.sinceEpic} · Legendary+ in{' '}
            {LEGENDARY_PITY - state.pity.sinceLegendary}
          </small>
          <div className="summon-actions">
            <button className="btn" disabled={gems < summonCost(1)} onClick={() => doSummon(1)}>
              ×1 · ◆ {summonCost(1)}
            </button>
            <button className="btn primary" disabled={gems < summonCost(10)} onClick={() => doSummon(10)}>
              ×10 · ◆ {summonCost(10)}
            </button>
          </div>
          <button className="link-btn" onClick={() => setShowRates((v) => !v)}>
            {showRates ? 'Hide rates' : 'Show rates'}
          </button>
          {showRates && (
            <ul className="rates">
              {TIERS.map((r) => (
                <li key={r}>
                  <span className={`t-${r}`}>{RARITY_LABEL[r]}</span>
                  <span>{SUMMON_RATES[r]}%</span>
                </li>
              ))}
              <li className="muted">
                Duplicates add a star (max ★{MAX_STARS}, +{STAR_BONUS * 100}% bonuses each).
              </li>
            </ul>
          )}
        </div>
      </section>

      <h2>
        Roster {owned}/{HEROES.length}
      </h2>
      {TIERS.map((rarity) => {
        const tier = HEROES.filter((h) => h.rarity === rarity);
        const ownedInTier = tier.filter((h) => state.roster[h.id]).length;
        return (
          <section key={rarity} className="tier">
            <div className="tier-head">
              <span className={`t-${rarity}`}>{RARITY_LABEL[rarity]}</span>
              <small className="muted">
                {ownedInTier}/{tier.length}
              </small>
            </div>
            <div className="hero-grid">
              {tier.map((h) => (
                <HeroTile
                  key={h.id}
                  def={h}
                  stars={state.roster[h.id]?.stars}
                  active={state.hero.activeHeroId === h.id}
                  onClick={() => setSelectedId(h.id)}
                />
              ))}
            </div>
          </section>
        );
      })}

      {selected && (
        <div className="sheet-backdrop" onClick={() => setSelectedId(null)}>
          <div className={`sheet r-${selected.rarity}`} onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="sheet-head">
              <Sprite
                src={state.roster[selected.id] ? selected.sprite : undefined}
                label={state.roster[selected.id] ? selected.name : '?'}
                rarity={selected.rarity}
                size={72}
                smooth
              />
              <div>
                <strong className={`t-${selected.rarity}`}>{selected.name}</strong>
                <small className="muted">
                  {selected.title} · {RARITY_LABEL[selected.rarity]}
                  {state.roster[selected.id] && ` · ${'★'.repeat(state.roster[selected.id].stars)}`}
                </small>
              </div>
            </div>
            <ul className="stat-list">
              {describeEffects(
                state.hero.activeHeroId === selected.id
                  ? heroEffects(state)
                  : scaledEffects(selected, state.roster[selected.id]?.stars ?? 1),
              ).map((line) => (
                <li key={line}>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="sheet-actions">
              {!state.roster[selected.id] ? (
                <button className="btn" onClick={() => setSelectedId(null)}>
                  Not summoned yet
                </button>
              ) : state.hero.activeHeroId === selected.id ? (
                <button className="btn" onClick={() => setSelectedId(null)}>
                  Active
                </button>
              ) : (
                <>
                  <button className="btn" onClick={() => setSelectedId(null)}>
                    Close
                  </button>
                  <button
                    className="btn primary"
                    onClick={() => {
                      act((s) => setActiveHero(s, selected.id));
                      setSelectedId(null);
                    }}
                  >
                    Make active
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {summoning && <SummonCircle rarity={bestRarity(summoning)} onDone={finishSummon} />}
      {results && <SummonReveal results={results} onClose={() => setResults(null)} />}
    </div>
  );
};

const HeroTile = ({
  def,
  stars,
  active,
  onClick,
}: {
  def: HeroDef;
  stars?: number;
  active: boolean;
  onClick: () => void;
}) => {
  const owned = stars !== undefined;
  return (
    <button className={`hero-tile ${owned ? `r-${def.rarity}` : 'unowned'} ${active ? 'active' : ''}`} onClick={onClick}>
      <Sprite src={owned ? def.sprite : undefined} label={owned ? def.name : '?'} rarity={owned ? def.rarity : undefined} size={56} smooth />
      <span className="hero-name">{owned ? def.name : '???'}</span>
      <small className="stars">{owned ? '★'.repeat(stars) : ' '}</small>
      {active && <span className="active-tag">Active</span>}
    </button>
  );
};

const SummonReveal = ({ results, onClose }: { results: SummonResult[]; onClose: () => void }) => {
  // show best pulls first
  const sorted = [...results].sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet reveal" onClick={(e) => e.stopPropagation()} role="dialog">
        <strong>Summon results</strong>
        <div className={`reveal-grid ${results.length === 1 ? 'single' : ''}`}>
          {sorted.map((r, i) => {
            const def = getHero(r.heroId);
            return (
              <div key={i} className={`reveal-card r-${r.rarity}`} style={{ animationDelay: `${i * 60}ms` }}>
                <Sprite src={def.sprite} label={def.name} rarity={r.rarity} size={44} smooth />
                <span className={`hero-name t-${r.rarity}`}>{def.name}</span>
                <small>
                  {r.isNew ? <span className="new-tag">NEW</span> : r.refund ? `+${r.refund} g` : `★${r.stars}`}
                </small>
              </div>
            );
          })}
        </div>
        <button className="btn primary" onClick={onClose}>
          OK
        </button>
      </div>
    </div>
  );
};
