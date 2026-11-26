import { useState } from 'react';
import { RARITIES } from '../game/balance';
import { buyEgg, currentEggCost, petGold, setActivePet, upgradePet, type HatchResult } from '../game/engine';
import { describeEffects } from '../game/heroes';
import {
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
import type { GameState } from '../game/types';
import { Icon } from '../ui/Icon';
import { RARITY_LABEL } from '../ui/labels';
import { Button, Tag } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';
import { Sprite } from '../ui/Sprite';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const TIERS = [...RARITIES].reverse().filter((r) => PETS.some((p) => p.rarity === r));

export const PetsView = ({ state, act }: Props) => {
  const [hatched, setHatched] = useState<HatchResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRates, setShowRates] = useState(false);
  const gold = state.hero.gold;
  const selected = selectedId ? getPet(selectedId) : undefined;
  const hatchedDef = hatched ? getPet(hatched.petId) : undefined;

  const hatch = () => {
    let r: HatchResult | null = null;
    act((s) => {
      r = buyEgg(s);
    });
    if (r) setHatched(r);
  };

  return (
    <div className="view pets">
      <section className="card card-act summon" aria-labelledby="hatch-title">
        <div className="grow">
          <div className="row-between">
            <h2 id="hatch-title" className="t-title">
              Hatch an egg
            </h2>
            <span className="t-caption t-muted">
              {Object.keys(state.pets).length}/{PETS.length} found
            </span>
          </div>
          <p className="t-caption t-muted">
            Pets fight beside you and give a passive bonus. Bosses sometimes drop eggs too.
          </p>
          <Button variant="primary" disabled={gold < currentEggCost(state)} onClick={hatch}>
            <Icon name="egg" size={18} />
            Hatch for <Icon name="coin" size={14} />
            {currentEggCost(state).toLocaleString()}
          </Button>
          <button type="button" className="link-btn" aria-expanded={showRates} onClick={() => setShowRates((v) => !v)}>
            {showRates ? 'Hide rates' : 'Show rates'}
          </button>
          {showRates && (
            <ul className="rates">
              {TIERS.map((r) => (
                <li key={r}>
                  <span className={`t-${r}`}>{RARITY_LABEL[r]}</span>
                  <span>{EGG_RATES[r]}%</span>
                </li>
              ))}
              <li className="t-muted">Duplicates add 2 levels.</li>
            </ul>
          )}
        </div>
      </section>

      {TIERS.map((rarity) => (
        <section key={rarity} className="tier" aria-label={`${RARITY_LABEL[rarity]} pets`}>
          <div className="tier-head">
            <span className={`t-${rarity}`}>{RARITY_LABEL[rarity]}</span>
          </div>
          <div className="tile-grid">
            {PETS.filter((p) => p.rarity === rarity).map((p) => {
              const owned = state.pets[p.id];
              const active = state.activePetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`tile ${owned ? '' : 'unowned'} ${active ? 'active' : ''}`}
                  onClick={() => setSelectedId(p.id)}
                  aria-label={owned ? `${p.name}, level ${owned.level}${active ? ', active' : ''}` : 'Not hatched yet'}
                >
                  <Sprite
                    src={owned ? p.sprite : undefined}
                    label={owned ? p.name : '?'}
                    rarity={owned ? p.rarity : undefined}
                    size={56}
                  />
                  <span className="tile-name">{owned ? p.name : '???'}</span>
                  <span className="t-caption t-muted">{owned ? `Lv ${owned.level}` : ' '}</span>
                  {active && <Tag tone="active">Active</Tag>}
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

      {hatched && hatchedDef && (
        <Sheet
          title="Egg hatched"
          accent={`var(--r-${hatched.rarity})`}
          titleColor="var(--text)"
          onClose={() => setHatched(null)}
          actions={
            <Button variant="primary" onClick={() => setHatched(null)}>
              Done
            </Button>
          }
        >
          <div className="reveal-grid single">
            <div className={`reveal-card r-${hatched.rarity}`}>
              <Sprite src={hatchedDef.sprite} label={hatchedDef.name} rarity={hatched.rarity} size={72} />
              <span className={`tile-name t-${hatched.rarity}`}>{hatchedDef.name}</span>
              {hatched.isNew ? (
                <Tag tone="new">New</Tag>
              ) : hatched.refund ? (
                <span className="t-caption t-gold">Max level · +{hatched.refund.toLocaleString()}</span>
              ) : (
                <span className="t-caption">Now level {hatched.level}</span>
              )}
            </div>
          </div>
        </Sheet>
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
  const cost = petUpgradeCost(def, level, petGold(state));
  return (
    <Sheet
      title={def.name}
      subtitle={`${RARITY_LABEL[def.rarity]} pet${owned ? ` · level ${level} of ${PET_MAX_LEVEL}` : ''}`}
      media={<Sprite src={owned ? def.sprite : undefined} label={owned ? def.name : '?'} rarity={def.rarity} size={72} />}
      accent={`var(--r-${def.rarity})`}
      onClose={onClose}
      actions={
        !owned ? (
          <Button onClick={onClose}>Not hatched yet</Button>
        ) : (
          <>
            <Button disabled={maxed || state.hero.gold < cost} onClick={onUpgrade}>
              {maxed ? (
                'Max level'
              ) : (
                <>
                  Level up · <Icon name="coin" size={14} className="t-gold" />
                  {cost.toLocaleString()}
                </>
              )}
            </Button>
            <Button variant={active ? 'default' : 'primary'} disabled={active} onClick={onActivate}>
              {active ? 'Active pet' : 'Make active'}
            </Button>
          </>
        )
      }
    >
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
    </Sheet>
  );
};
