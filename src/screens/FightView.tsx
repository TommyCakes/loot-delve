import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { KILLS_PER_FLOOR, xpToLevel } from '../game/balance';
import { heroStats, setAutoAdvance, setFloor } from '../game/engine';
import { getHero } from '../game/heroes';
import { floorTheme } from '../game/monsters';
import { PET_ATTACK_INTERVAL, getPet } from '../game/pets';
import { ROOMS } from '../game/rooms';
import { SKILLS } from '../game/skills';
import type { CombatEvent, GameState } from '../game/types';
import { Bar } from '../ui/Bar';
import { Icon } from '../ui/Icon';
import { Stars } from '../ui/primitives';
import { Sprite } from '../ui/Sprite';
import { RoomChoice } from './RoomChoice';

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

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [lastId]);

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
          <p className="t-caption t-muted floor-sub">{floorTheme(state.floor)}</p>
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
        <section className={`card combatant monster ${monster.isBoss ? 'boss' : ''} ${fighting ? '' : 'resting'}`}>
          <Floaters events={floaters} target="monster" />
          <Sprite
            src={monster.sprite}
            label={monster.name}
            size={64}
            rarity={monster.isBoss ? 'legendary' : undefined}
          />
          <div className="grow">
            <div className="row-between">
              <h2 className="t-title">{monster.name}</h2>
              <span className="t-caption t-muted">Lv {monster.level}</span>
            </div>
            <Bar value={monster.hp} max={monster.maxHp} kind="enemy" />
            <p className="t-caption t-muted">
              Attack {monster.attack} · Defense {monster.defense}
            </p>
          </div>
        </section>
      )}

      <section className="card combatant">
        <Floaters events={floaters} target="hero" />
        <Sprite src={heroDef.sprite} label={heroDef.name} size={56} rarity={heroDef.rarity} smooth />
        <div className="grow">
          <div className="hero-line">
            <h2 className={`t-title t-${heroDef.rarity}`}>{heroDef.name}</h2>
            <span className="t-caption t-muted">Lv {hero.level}</span>
            <Stars count={stars} />
          </div>
          <Bar value={hero.hp} max={stats.maxHp} kind="hp" />
          <Bar value={hero.xp} max={xpToLevel(hero.level)} kind="xp" label={`XP ${hero.xp} / ${xpToLevel(hero.level)}`} />
          {pet && (
            <div className="pet-line">
              <Sprite src={pet.sprite} label={pet.name} size={24} rarity={pet.rarity} />
              <span className="t-caption">
                <span className={`t-${pet.rarity}`}>{pet.name}</span>
                <span className="t-muted"> · Lv {state.pets[pet.id]?.level}</span>
              </span>
              <div className="pet-swing" aria-hidden>
                <div style={{ width: `${(1 - state.petSwing / PET_ATTACK_INTERVAL) * 100}%` }} />
              </div>
            </div>
          )}
        </div>
      </section>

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

      <ol className="log" ref={logRef} aria-live="polite" aria-label="Combat log">
        {state.log.map((e) => (
          <li key={e.id} className={`log-${e.kind} ${e.rarity ? `t-${e.rarity}` : ''}`}>
            {e.text}
          </li>
        ))}
      </ol>
    </div>
  );
};
