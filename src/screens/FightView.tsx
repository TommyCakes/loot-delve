import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { KILLS_PER_FLOOR, xpToLevel } from '../game/balance';
import { heroStats, setAutoAdvance, setFloor, setTier } from '../game/engine';
import { getHero } from '../game/heroes';
import { floorTheme } from '../game/monsters';
import { PET_ATTACK_INTERVAL, getPet } from '../game/pets';
import { ROOMS } from '../game/rooms';
import { SKILLS } from '../game/skills';
import { FLOORS_PER_TIER, TIERS, tierDef } from '../game/tiers';
import type { CombatEvent, GameState } from '../game/types';
import { Bar } from '../ui/Bar';
import { Icon } from '../ui/Icon';
import { Button, Stars } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';
import { Sprite } from '../ui/Sprite';
import { RoomChoice } from './RoomChoice';
import { ScryingRing } from './ScryingRing';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const SPEEDS = [1, 2, 4];
const nextSpeed = (s: number) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length] ?? 1;

const FLOAT_MS = 900;
type Floater = CombatEvent & { born: number; dx: number };

const Floaters = ({ events, target }: { events: Floater[]; target: CombatEvent['target'] }) => (
  <div className="floaters" aria-hidden>
    {events
      .filter((f) => f.target === target)
      .map((f) => (
        <span key={f.id} className={`floater floater-${f.kind}`} style={{ '--fx': `${f.dx}px` } as CSSProperties}>
          {f.kind === 'heal' ? '+' : f.kind === 'hurt' ? '-' : ''}
          {f.amount.toLocaleString()}
        </span>
      ))}
  </div>
);

export const FightView = ({ state, act }: Props) => {
  const { hero, monster } = state;
  const stats = heroStats(state);
  const heroDef = getHero(hero.activeHeroId);
  const stars = state.roster[hero.activeHeroId]?.stars ?? 1;
  const pet = state.activePetId ? getPet(state.activePetId) : undefined;
  const room = state.currentRoom ? ROOMS[state.currentRoom] : undefined;
  const logRef = useRef<HTMLOListElement>(null);
  const lastId = state.log[state.log.length - 1]?.id;
  const [logOpen, setLogOpen] = useState(false);
  const [tierOpen, setTierOpen] = useState(false);

  useEffect(() => {
    if (logOpen) logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [lastId, logOpen]);

  // floating damage numbers: collect new combat events, drop them after their animation
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const seenRef = useRef(0);
  const lastEventId = state.events[state.events.length - 1]?.id ?? 0;
  useEffect(() => {
    const fresh = state.events.filter((e) => e.id > seenRef.current && e.amount > 0);
    seenRef.current = Math.max(seenRef.current, lastEventId);
    const now = performance.now();
    setFloaters((fs) => {
      const alive = fs.filter((f) => now - f.born < FLOAT_MS);
      const added = fresh.slice(-6).map((e) => ({ ...e, born: now, dx: Math.round((Math.random() - 0.5) * 36) }));
      return [...alive, ...added].slice(-14);
    });
  }, [lastEventId, state.events]);

  // readouts: the last blow landed, the last crit, and loot as it drops
  const [lastHit, setLastHit] = useState<number | null>(null);
  const [lastCrit, setLastCrit] = useState<number | null>(null);
  useEffect(() => {
    for (const e of state.events) {
      if (e.target !== 'monster' || e.amount <= 0) continue;
      if (e.kind === 'crit') setLastCrit(e.amount);
      else setLastHit(e.amount);
    }
  }, [lastEventId, state.events]);
  const drops = state.log
    .filter((e) => e.kind === 'loot' && e.rarity)
    .map((e) => ({ id: e.id, rarity: e.rarity!, text: e.text }));
  const lastDrop = drops[drops.length - 1];

  const fighting = state.respawnTimer <= 0;
  const status = state.pendingRooms
    ? 'Choosing a room'
    : monster.isBoss
      ? 'Boss fight'
      : `Fight ${state.killsOnFloor + 1} of ${KILLS_PER_FLOOR}`;

  return (
    <div className="view fight">
      <section className="floor-bar" aria-label="Floor">
        <button
          className="icon-btn"
          aria-label="Previous floor"
          disabled={state.floor <= 1}
          onClick={() => act((s) => setFloor(s, s.floor - 1))}
        >
          <Icon name="chevron-left" />
        </button>
        <div className="floor-info">
          <h1 className="floor-title">Floor {state.floor}</h1>
          <button type="button" className="tier-btn" onClick={() => setTierOpen(true)} aria-haspopup="dialog">
            {tierDef(state).name} · {floorTheme(state.floor)}
          </button>
          <p className="t-caption t-muted floor-sub">
            {status} · best {state.maxFloor}
          </p>
        </div>
        <button
          className="icon-btn"
          aria-label="Next floor"
          disabled={state.floor >= state.maxFloor}
          onClick={() => act((s) => setFloor(s, s.floor + 1))}
        >
          <Icon name="chevron-right" />
        </button>
        <label className="toggle">
          <input
            type="checkbox"
            checked={state.autoAdvance}
            onChange={(e) => act((s) => setAutoAdvance(s, e.target.checked))}
          />
          <span>Auto</span>
        </label>
        <button
          type="button"
          className={`speed-btn ${state.speed > 1 ? 'fast' : ''}`}
          aria-label={`Game speed ${state.speed}x. Tap to change.`}
          onClick={() => act((s) => (s.speed = nextSpeed(s.speed)))}
        >
          <Icon name="fast" size={14} />
          {state.speed}×
        </button>
      </section>

      {tierOpen && (
        <Sheet
          title="Difficulty"
          subtitle={`Each tier is ${FLOORS_PER_TIER} floors. Beat floor ${FLOORS_PER_TIER}'s boss to open the next; deeper tiers drop better loot.`}
          onClose={() => setTierOpen(false)}
        >
          <ul className="tier-list">
            {TIERS.map((t, i) => {
              const open = i < state.tiersUnlocked;
              const here = i === state.tier;
              return (
                <li key={t.id} className={`tier-row ${here ? 'here' : ''} ${open ? '' : 'locked'}`}>
                  <div className="grow">
                    <h3 className="tier-name">{t.name}</h3>
                    <p className="t-caption t-muted">
                      {open
                        ? `${t.blurb} Best floor ${state.tierBest[i] ?? 1} of ${FLOORS_PER_TIER}.`
                        : `Locked. Beat floor ${FLOORS_PER_TIER} on ${TIERS[i - 1].name}.`}
                    </p>
                  </div>
                  {here ? (
                    <span className="t-caption tier-here">You are here</span>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!open}
                      onClick={() => {
                        act((s) => setTier(s, i));
                        setTierOpen(false);
                      }}
                    >
                      Enter
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}

      {room && (
        <div className={`room-badge ${room.risky ? 'risky' : ''}`}>
          <Sprite src={room.sprite} label={room.name} size={24} />
          <p className="t-caption">
            <span className="t-title">{room.name}</span> · {room.activeText ?? room.desc}
          </p>
        </div>
      )}

      {state.pendingRooms ? (
        <RoomChoice state={state} act={act} />
      ) : (
        <ScryingRing
          hp={monster.hp}
          maxHp={monster.maxHp}
          boss={monster.isBoss}
          resting={!fighting}
          kills={state.killsOnFloor}
          killsPerFloor={KILLS_PER_FLOOR}
          events={state.events}
          drops={drops}
        >
          <Floaters events={floaters} target="monster" />
          <Sprite src={monster.sprite} label={monster.name} size={64} />
          <h2 className="ring-name">{monster.name}</h2>
          <p className="ring-hp-text">
            {Math.ceil(monster.hp).toLocaleString()}
            <span> / {Math.ceil(monster.maxHp).toLocaleString()}</span>
          </p>
          <p className="ring-meta">
            {monster.isBoss ? 'Boss · ' : ''}Lv {monster.level} · Atk {monster.attack} · Def {monster.defense}
          </p>
        </ScryingRing>
      )}

      <section className="hero-strip" aria-label="Your hero">
        <Sprite src={heroDef.sprite} label={heroDef.name} size={44} rarity={heroDef.rarity} smooth />
        <div className="grow">
          <div className="hero-line">
            <h2 className={`hero-name t-${heroDef.rarity}`}>{heroDef.name}</h2>
            <span className="t-caption t-muted">Lv {hero.level}</span>
            <Stars count={stars} />
          </div>
          <Bar value={hero.xp} max={xpToLevel(hero.level)} kind="xp" label={`XP ${hero.xp} / ${xpToLevel(hero.level)}`} />
        </div>
        {pet && (
          <div className="pet-chip" aria-label={`${pet.name}, level ${state.pets[pet.id]?.level}`}>
            <Sprite src={pet.sprite} label={pet.name} size={32} rarity={pet.rarity} />
            <div className="pet-swing" aria-hidden>
              <div style={{ width: `${(1 - state.petSwing / PET_ATTACK_INTERVAL) * 100}%` }} />
            </div>
          </div>
        )}
      </section>

      <section className="readouts" aria-label="Fight readouts">
        <div className="readout">
          <span className="readout-num">{lastHit?.toLocaleString() ?? '–'}</span>
          <span className="readout-label">Last hit</span>
        </div>
        <div className="readout">
          <span className="readout-num crit">{lastCrit?.toLocaleString() ?? '–'}</span>
          <span className="readout-label">Last crit</span>
        </div>
        <div className="readout hp">
          <Floaters events={floaters} target="hero" />
          <span className="readout-num">
            {Math.ceil(hero.hp).toLocaleString()}
            <small> / {Math.ceil(stats.maxHp).toLocaleString()}</small>
          </span>
          <span className="readout-bar" aria-hidden>
            <span style={{ width: `${Math.max(0, Math.min(100, (hero.hp / stats.maxHp) * 100))}%` }} />
          </span>
          <span className="readout-label">Your HP</span>
        </div>
      </section>

      <p className={`drop-strip ${lastDrop ? `r-${lastDrop.rarity}` : 'empty'}`} aria-live="polite">
        {lastDrop ? (
          <span className={`t-${lastDrop.rarity}`} key={lastDrop.id}>
            {lastDrop.text}
          </span>
        ) : (
          <span className="t-muted">Loot flies out of the circle as it drops.</span>
        )}
      </p>

      <section className="skill-row" aria-label="Equipped skills">
        {hero.skillSlots.map((id, i) => {
          if (!id)
            return (
              <div key={i} className="skill-chip empty">
                Empty slot
              </div>
            );
          const def = SKILLS[id];
          const sk = hero.skills[id];
          const cd = sk.cooldownLeft / def.cooldown;
          const ready = sk.cooldownLeft <= 0;
          return (
            <div key={i} className={`skill-chip ${ready ? 'ready' : ''}`}>
              <div className="cd-fill" style={{ height: `${cd * 100}%` }} />
              <span className="skill-name">{def.name}</span>
              <span className={`t-caption ${ready ? 't-mend' : 't-muted'}`}>
                {ready ? 'Ready' : `${sk.cooldownLeft.toFixed(1)}s`}
              </span>
            </div>
          );
        })}
      </section>
      {hero.buff && <p className="buff t-caption">Battle Cry active · {hero.buff.timeLeft.toFixed(1)}s</p>}

      <button
        type="button"
        className="log-toggle"
        aria-expanded={logOpen}
        aria-controls="combat-log"
        onClick={() => setLogOpen((o) => !o)}
      >
        {logOpen ? 'Hide combat log' : 'Show combat log'}
      </button>
      {logOpen && (
        <ol className="log" id="combat-log" ref={logRef} aria-live="polite" aria-label="Combat log">
          {state.log.map((e) => (
            <li key={e.id} className={`log-${e.kind} ${e.rarity ? `t-${e.rarity}` : ''}`}>
              {e.text}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};
