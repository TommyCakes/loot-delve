import { useState } from 'react';
import { RARITIES } from '../game/balance';
import { buyEgg, setActivePet, upgradePet, type HatchResult } from '../game/engine';
import { describeEffects } from '../game/heroes';
import {
  EGG_COST,
  EGG_RATES,
  PETS,
  PET_ATTACK_INTERVAL,
  PET_MAX_LEVEL,
  getPet,
  petAttackPct,
  petEffectsAt,
  petUpgradeCost,
  type PetDef,
} from '../game/pets';
import type { GameState, Rarity } from '../game/types';
import { Sprite } from './Sprite';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const LABEL: Record<Rarity, string> = {
  common: 'Common',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
  mythic: 'Mythic',
};

const TIERS = [...RARITIES].reverse().filter((r) => PETS.some((p) => p.rarity === r));

export const PetsView = ({ state, act }: Props) => {
  const [hatched, setHatched] = useState<HatchResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRates, setShowRates] = useState(false);
  const gold = state.hero.gold;
  const selected = selectedId ? getPet(selectedId) : undefined;

  const hatch = () => {
    let r: HatchResult | null = null;
    act((s) => {
      r = buyEgg(s);
    });
    if (r) setHatched(r);
  };

  return (
    <div className="view pets">
      <section className="card summon">
        <div className="grow">
          <div className="row-between">
            <strong>Hatch an egg</strong>
            <small className="muted">
              {Object.keys(state.pets).length}/{PETS.length} found
            </small>
          </div>
          <small className="muted">
            Pets fight beside you and give a passive bonus. Bosses sometimes drop eggs too.
          </small>
          <button className="btn primary" disabled={gold < EGG_COST} onClick={hatch}>
            Hatch · {EGG_COST.toLocaleString()} g
          </button>
          <button className="link-btn" onClick={() => setShowRates((v) => !v)}>
            {showRates ? 'Hide rates' : 'Show rates'}
          </button>
          {showRates && (
            <ul className="rates">
              {TIERS.map((r) => (
                <li key={r}>
                  <span className={`t-${r}`}>{LABEL[r]}</span>
                  <span>{EGG_RATES[r]}%</span>
                </li>
              ))}
              <li className="muted">Duplicates add 2 levels.</li>
            </ul>
          )}
        </div>
      </section>

      {TIERS.map((rarity) => (
        <section key={rarity} className="tier">
          <div className="tier-head">
            <span className={`t-${rarity}`}>{LABEL[rarity]}</span>
          </div>
          <div className="hero-grid">
            {PETS.filter((p) => p.rarity === rarity).map((p) => {
              const owned = state.pets[p.id];
              const active = state.activePetId === p.id;
              return (
                <button
                  key={p.id}
                  className={`hero-tile ${owned ? `r-${p.rarity}` : 'unowned'} ${active ? 'active' : ''}`}
                  onClick={() => setSelectedId(p.id)}
                >
                  <Sprite src={owned ? p.sprite : undefined} label={owned ? p.name : '?'} rarity={owned ? p.rarity : undefined} size={56} />
                  <span className="hero-name">{owned ? p.name : '???'}</span>
                  <small className="muted">{owned ? `Lv ${owned.level}` : ' '}</small>
                  {active && <span className="active-tag">Active</span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {selected && (
        <PetSheet
          def={selected}
          state={state}
          onClose={() => setSelectedId(null)}
          onActivate={() => {
            act((s) => setActivePet(s, selected.id));
            setSelectedId(null);
          }}
          onUpgrade={() => act((s) => upgradePet(s, selected.id))}
        />
      )}

      {hatched && (
        <div className="sheet-backdrop" onClick={() => setHatched(null)}>
          <div className={`sheet reveal r-${hatched.rarity}`} onClick={(e) => e.stopPropagation()} role="dialog">
            <strong>Egg hatched!</strong>
            <div className="reveal-grid single">
              <div className={`reveal-card r-${hatched.rarity}`}>
                <Sprite src={getPet(hatched.petId)?.sprite} label={getPet(hatched.petId)!.name} rarity={hatched.rarity} size={72} />
                <span className={`hero-name t-${hatched.rarity}`}>{getPet(hatched.petId)!.name}</span>
                <small>
                  {hatched.isNew ? (
                    <span className="new-tag">NEW</span>
                  ) : hatched.refund ? (
                    `Max level: +${hatched.refund} g`
                  ) : (
                    `Now Lv ${hatched.level}`
                  )}
                </small>
              </div>
            </div>
            <button className="btn primary" onClick={() => setHatched(null)}>
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const PetSheet = ({
  def,
  state,
  onClose,
  onActivate,
  onUpgrade,
}: {
  def: PetDef;
  state: GameState;
  onClose: () => void;
  onActivate: () => void;
  onUpgrade: () => void;
}) => {
  const owned = state.pets[def.id];
  const level = owned?.level ?? 1;
  const active = state.activePetId === def.id;
  const maxed = level >= PET_MAX_LEVEL;
  const cost = petUpgradeCost(def, level);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className={`sheet r-${def.rarity}`} onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="sheet-head">
          <Sprite src={owned ? def.sprite : undefined} label={owned ? def.name : '?'} rarity={def.rarity} size={72} />
          <div>
            <strong className={`t-${def.rarity}`}>{def.name}</strong>
            <small className="muted">
              {LABEL[def.rarity]} pet{owned && ` · Lv ${level}/${PET_MAX_LEVEL}`}
            </small>
          </div>
        </div>
        <ul className="stat-list">
          <li>
            <span>Attack</span>
            <span>
              {Math.round(petAttackPct(def, level) * 100)}% of yours every {PET_ATTACK_INTERVAL}s
            </span>
          </li>
          {describeEffects(petEffectsAt(def, level)).map((line) => (
            <li key={line} className="affix">
              <span>{line}</span>
            </li>
          ))}
        </ul>
        {!owned ? (
          <div className="sheet-actions">
            <button className="btn" onClick={onClose}>
              Not hatched yet
            </button>
          </div>
        ) : (
          <div className="sheet-actions">
            <button className="btn" disabled={maxed || state.hero.gold < cost} onClick={onUpgrade}>
              {maxed ? 'Max level' : `Level up · ${cost.toLocaleString()} g`}
            </button>
            <button className="btn primary" disabled={active} onClick={onActivate}>
              {active ? 'Active' : 'Make active'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
