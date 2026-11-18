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
  summonWithFragments,
  type SummonResult,
} from '../game/gacha';
import { FRAGMENTS_PER_SUMMON } from '../game/minigames';
import { HEROES, MAX_STARS, STAR_BONUS, describeEffects, getHero, scaledEffects, type HeroDef } from '../game/heroes';
import type { GameState, Rarity } from '../game/types';
import { Icon } from '../ui/Icon';
import { RARITY_LABEL } from '../ui/labels';
import { Button, Gems, Stars, Tag } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';
import { Sprite } from '../ui/Sprite';
import { SummonCircle } from './SummonCircle';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

// best first
const TIERS = [...RARITIES].reverse();

const bestRarity = (list: SummonResult[]) =>
  list.reduce<Rarity>((best, r) => (RARITIES.indexOf(r.rarity) > RARITIES.indexOf(best) ? r.rarity : best), 'common');

export const HeroesView = ({ state, act }: Props) => {
  const [results, setResults] = useState<SummonResult[] | null>(null);
  const [summoning, setSummoning] = useState<SummonResult[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRates, setShowRates] = useState(false);
  const pendingRef = useRef<SummonResult[] | null>(null);
  const gems = state.hero.gems;
  const owned = Object.keys(state.roster).length;

  const doSummon = (count: 1 | 10 | 'fragments') => {
    let out: SummonResult[] = [];
    act((s) => {
      out = count === 'fragments' ? summonWithFragments(s) : summon(s, count);
    });
    if (out.length) {
      pendingRef.current = out;
      setSummoning(out); // play the circle, then show results
    }
  };

  const finishSummon = useCallback(() => {
    if (pendingRef.current) setResults(pendingRef.current);
    pendingRef.current = null;
    setSummoning(null);
  }, []);

  const selected = selectedId ? getHero(selectedId) : null;
  const selectedOwned = selected ? state.roster[selected.id] : undefined;
  const canOne = gems >= summonCost(1);
  const canTen = gems >= summonCost(10);

  return (
    <div className="view heroes">
      <section className="card card-act summon" aria-labelledby="summon-title">
        <div className="grow">
          <div className="row-between">
            <h2 id="summon-title" className="t-title">
              Summon heroes
            </h2>
            <Gems value={gems} />
          </div>
          <p className="t-caption t-muted">
            Epic or better in {EPIC_PITY - state.pity.sinceEpic} · Legendary or better in{' '}
            {LEGENDARY_PITY - state.pity.sinceLegendary}
          </p>
          <div className="summon-actions">
            <Button variant={canOne && !canTen ? 'primary' : 'default'} disabled={!canOne} onClick={() => doSummon(1)}>
              ×1 · <Icon name="gem" size={14} className={canOne && !canTen ? "" : "t-gem"} />
              {summonCost(1)}
            </Button>
            <Button variant={canTen ? 'primary' : 'default'} disabled={!canTen} onClick={() => doSummon(10)}>
              ×10 · <Icon name="gem" size={14} className={canTen ? "" : "t-gem"} />
              {summonCost(10)}
            </Button>
          </div>
          <Button
            className="fragment-summon"
            disabled={state.fragments < FRAGMENTS_PER_SUMMON}
            onClick={() => doSummon('fragments')}
          >
            Summon with fragments ·{' '}
            <span className="currency t-fragment">
              <Icon name="shard" size={14} />
              {state.fragments}/{FRAGMENTS_PER_SUMMON}
            </span>
          </Button>
          <button type="button" className="link-btn" aria-expanded={showRates} onClick={() => setShowRates((v) => !v)}>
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
              <li className="t-muted">
                Duplicates add a star, up to {MAX_STARS}. Each star makes bonuses {STAR_BONUS * 100}% stronger.
              </li>
            </ul>
          )}
        </div>
      </section>

      <h2 className="section-title">
        Roster {owned}/{HEROES.length}
      </h2>
      {TIERS.map((rarity) => {
        const tier = HEROES.filter((h) => h.rarity === rarity);
        const ownedInTier = tier.filter((h) => state.roster[h.id]).length;
        return (
          <section key={rarity} className="tier" aria-label={`${RARITY_LABEL[rarity]} heroes`}>
            <div className="tier-head">
              <span className={`t-${rarity}`}>{RARITY_LABEL[rarity]}</span>
              <span className="t-caption t-muted">
                {ownedInTier}/{tier.length}
              </span>
            </div>
            <div className="tile-grid">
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
        <Sheet
          title={selected.name}
          subtitle={
            <>
              {selected.title} · {RARITY_LABEL[selected.rarity]}
              {selectedOwned && (
                <>
                  {' '}
                  · <Stars count={selectedOwned.stars} />
                </>
              )}
            </>
          }
          media={
            <Sprite
              src={selectedOwned ? selected.sprite : undefined}
              label={selectedOwned ? selected.name : '?'}
              rarity={selected.rarity}
              size={72}
              smooth
            />
          }
          accent={`var(--r-${selected.rarity})`}
          onClose={() => setSelectedId(null)}
          actions={
            !selectedOwned ? (
              <Button onClick={() => setSelectedId(null)}>Not summoned yet</Button>
            ) : state.hero.activeHeroId === selected.id ? (
              <Button onClick={() => setSelectedId(null)}>Active hero</Button>
            ) : (
              <>
                <Button onClick={() => setSelectedId(null)}>Close</Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    act((s) => setActiveHero(s, selected.id));
                    setSelectedId(null);
                  }}
                >
                  Make active
                </Button>
              </>
            )
          }
        >
          <ul className="stat-list">
            {describeEffects(
              state.hero.activeHeroId === selected.id
                ? heroEffects(state)
                : scaledEffects(selected, selectedOwned?.stars ?? 1),
            ).map((line) => (
              <li key={line} className={line.startsWith('-') ? 'penalty' : 'affix'}>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </Sheet>
      )}

      {summoning && <SummonCircle rarity={bestRarity(summoning)} onDone={finishSummon} />}
      {results && <SummonReveal results={results} onClose={() => setResults(null)} />}
    </div>
  );
};

const HeroTile = ({ def, stars, active, onClick }: { def: HeroDef; stars?: number; active: boolean; onClick: () => void }) => {
  const owned = stars !== undefined;
  return (
    <button
      type="button"
      className={`tile ${owned ? '' : 'unowned'} ${active ? 'active' : ''}`}
      onClick={onClick}
      aria-label={owned ? `${def.name}, ${stars} stars${active ? ', active' : ''}` : 'Not summoned yet'}
    >
      <Sprite
        src={owned ? def.sprite : undefined}
        label={owned ? def.name : '?'}
        rarity={owned ? def.rarity : undefined}
        size={56}
        smooth
      />
      <span className="tile-name">{owned ? def.name : '???'}</span>
      {owned ? <Stars count={stars} size={11} /> : <span className="t-caption">&nbsp;</span>}
      {active && <Tag tone="active">Active</Tag>}
    </button>
  );
};

const SummonReveal = ({ results, onClose }: { results: SummonResult[]; onClose: () => void }) => {
  // best pulls first
  const sorted = [...results].sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));
  const best = sorted[0].rarity;
  return (
    <Sheet
      title="Summon results"
      accent={`var(--r-${best})`}
      titleColor="var(--text)"
      onClose={onClose}
      actions={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className={`reveal-grid ${results.length === 1 ? 'single' : ''}`}>
        {sorted.map((r, i) => {
          const def = getHero(r.heroId);
          return (
            <div key={i} className={`reveal-card r-${r.rarity}`} style={{ animationDelay: `${i * 50}ms` }}>
              <Sprite src={def.sprite} label={def.name} rarity={r.rarity} size={44} smooth />
              <span className={`tile-name t-${r.rarity}`}>{def.name}</span>
              {r.isNew ? (
                <Tag tone="new">New</Tag>
              ) : r.refund ? (
                <span className="t-caption t-gold">+{r.refund.toLocaleString()}</span>
              ) : (
                <Stars count={r.stars} size={9} />
              )}
            </div>
          );
        })}
      </div>
    </Sheet>
  );
};
