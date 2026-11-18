import { useEffect, useRef } from 'react';
import { KILLS_PER_FLOOR, xpToLevel } from '../game/balance';
import { heroStats, setAutoAdvance, setFloor } from '../game/engine';
import { getHero } from '../game/heroes';
import { floorTheme } from '../game/monsters';
import { PET_ATTACK_INTERVAL, getPet } from '../game/pets';
import { ROOMS } from '../game/rooms';
import { RoomChoice } from './RoomChoice';
import { SKILLS } from '../game/skills';
import type { GameState } from '../game/types';
import { Bar } from './Bar';
import { Sprite } from './Sprite';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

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

  const fighting = state.respawnTimer <= 0;

  return (
    <div className="view fight">
      <section className="floor-bar">
        <button
          className="icon-btn"
          aria-label="Previous floor"
          disabled={state.floor <= 1}
          onClick={() => act((s) => setFloor(s, s.floor - 1))}
        >
          ‹
        </button>
        <div className="floor-info">
          <strong>
            Floor {state.floor} <span className="muted theme">· {floorTheme(state.floor)}</span>
          </strong>
          <small>
            {state.pendingRooms
              ? 'Choosing a room'
              : monster.isBoss
                ? 'Boss fight'
                : `Fight ${state.killsOnFloor + 1} / ${KILLS_PER_FLOOR}`}
            {' · '}best {state.maxFloor}
          </small>
        </div>
        <button
          className="icon-btn"
          aria-label="Next floor"
          disabled={state.floor >= state.maxFloor}
          onClick={() => act((s) => setFloor(s, s.floor + 1))}
        >
          ›
        </button>
        <label className="toggle">
          <input
            type="checkbox"
            checked={state.autoAdvance}
            onChange={(e) => act((s) => setAutoAdvance(s, e.target.checked))}
          />
          <span>Auto</span>
        </label>
      </section>

      {room && (
        <div className={`room-badge ${room.risky ? 'risky' : ''}`}>
          <Sprite src={room.sprite} label={room.name} size={22} />
          <small>
            <strong>{room.name}</strong> · {room.activeText ?? room.desc}
          </small>
        </div>
      )}

      {state.pendingRooms ? (
        <RoomChoice state={state} act={act} />
      ) : (
        <section className={`card monster ${monster.isBoss ? 'boss' : ''} ${fighting ? '' : 'dim'}`}>
          <Sprite src={monster.sprite} label={monster.name} size={64} rarity={monster.isBoss ? 'legendary' : undefined} />
          <div className="grow">
            <div className="row-between">
              <strong>{monster.name}</strong>
              <small>Lv {monster.level}</small>
            </div>
            <Bar value={monster.hp} max={monster.maxHp} kind="enemy" />
            <small className="muted">
              ATK {monster.attack} · DEF {monster.defense}
            </small>
          </div>
        </section>
      )}

      <section className="card hero">
        <Sprite src={heroDef.sprite} label={heroDef.name} size={56} rarity={heroDef.rarity} smooth />
        <div className="grow">
          <div className="row-between">
            <strong>
              <span className={`t-${heroDef.rarity}`}>{heroDef.name}</span> · Lv {hero.level}{' '}
              <span className="stars">{'★'.repeat(stars)}</span>
            </strong>
          </div>
          <Bar value={hero.hp} max={stats.maxHp} kind="hp" />
          <Bar
            value={hero.xp}
            max={xpToLevel(hero.level)}
            kind="xp"
            label={`XP ${hero.xp} / ${xpToLevel(hero.level)}`}
          />
          {pet && (
            <div className="pet-chip">
              <Sprite src={pet.sprite} label={pet.name} size={24} rarity={pet.rarity} />
              <small>
                <span className={`t-${pet.rarity}`}>{pet.name}</span> · Lv {state.pets[pet.id]?.level}
              </small>
              <div className="pet-swing">
                <div style={{ width: `${(1 - state.petSwing / PET_ATTACK_INTERVAL) * 100}%` }} />
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="skill-row">
        {hero.skillSlots.map((id, i) => {
          if (!id) return <div key={i} className="skill-chip empty">Empty</div>;
          const def = SKILLS[id];
          const sk = hero.skills[id];
          const cd = sk.cooldownLeft / def.cooldown;
          return (
            <div key={i} className={`skill-chip ${cd > 0 ? 'cooling' : 'ready'}`}>
              <div className="cd-fill" style={{ height: `${cd * 100}%` }} />
              <span className="skill-name">{def.name}</span>
              <small>{sk.cooldownLeft > 0 ? `${sk.cooldownLeft.toFixed(1)}s` : 'Ready'}</small>
            </div>
          );
        })}
      </section>
      {hero.buff && <div className="buff">Battle Cry: {hero.buff.timeLeft.toFixed(1)}s</div>}

      <ol className="log" ref={logRef} aria-live="polite">
        {state.log.map((e) => (
          <li key={e.id} className={`log-${e.kind} ${e.rarity ? `t-${e.rarity}` : ''}`}>
            {e.text}
          </li>
        ))}
      </ol>
    </div>
  );
};
