import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { KILLS_PER_FLOOR, xpToLevel } from '../game/balance';
import { floorLimit, heroStats, returnToCamp, setAutoAdvance, setFloor } from '../game/engine';
import { DUNGEONS, DUNGEON_FIGHTS } from '../game/dungeons';
import { ELITES } from '../game/monsters';
import { getHero } from '../game/heroes';
import { PET_ATTACK_INTERVAL, getPet } from '../game/pets';
import { ROOMS } from '../game/rooms';
import { SKILLS, slotOpen } from '../game/skills';
import { FLOORS_PER_TIER, TIERS, tierDef } from '../game/tiers';
import type { CombatEvent, GameState } from '../game/types';
import { Bar } from '../ui/Bar';
import { Icon } from '../ui/Icon';
import { Button, Stars } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';
import { Sprite } from '../ui/Sprite';
import { useWide } from '../ui/useWide';
import { CampView } from './CampView';
import { RoomChoice } from './RoomChoice';
import { DepthTrack, THEME_BANDS } from './DepthTrack';
import { ScryingRing } from './ScryingRing';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const SPEEDS = [1, 2, 4];
const nextSpeed = (s: number) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length] ?? 1;

const FLOAT_MS = 900;
type Floater = CombatEvent & { born: number; dx: number; slot: number };
const GOLDEN = 2.39996; // radians: successive numbers land far apart around the ring
/** Where a number pops on the ring: the band between the centre disc and the fight notches. */
const ringSpot = (slot: number): CSSProperties => {
  const a = slot * GOLDEN;
  const r = slot % 2 ? 31 : 35; // percent of the ring's width
  return {
    left: `${50 + r * Math.sin(a)}%`,
    top: `${50 - r * Math.cos(a)}%`,
    '--ux': `${(Math.sin(a) * 14).toFixed(1)}px`,
    '--uy': `${(-Math.cos(a) * 14).toFixed(1)}px`,
  } as CSSProperties;
};

const Floaters = ({ events, target }: { events: Floater[]; target: CombatEvent['target'] }) => (
  <div className={target === 'monster' ? 'floaters ring-floaters' : 'floaters'} aria-hidden>
    {events
      .filter((f) => f.target === target)
      .map((f) => (
        <span
          key={f.id}
          className={`floater floater-${f.kind}`}
          style={target === 'monster' ? ringSpot(f.slot) : ({ '--fx': `${f.dx}px` } as CSSProperties)}
        >
          {f.kind === 'heal' ? '+' : f.kind === 'hurt' ? '-' : ''}
          {f.amount.toLocaleString()}
        </span>
      ))}
  </div>
);

/** The Fight tab: the battle during a run, camp between runs. */
export const FightView = (props: Props) => (props.state.run ? <Battle {...props} /> : <CampView {...props} />);

const Battle = ({ state, act }: Props) => {
  const { hero, monster } = state;
  const stats = heroStats(state);
  const heroDef = getHero(hero.activeHeroId);
  const stars = state.roster[hero.activeHeroId]?.stars ?? 1;
  const pet = state.activePetId ? getPet(state.activePetId) : undefined;
  const room = state.currentRoom ? ROOMS[state.currentRoom] : undefined;
  const logRef = useRef<HTMLOListElement>(null);
  const lastId = state.log[state.log.length - 1]?.id;
  const [logToggled, setLogOpen] = useState(false);
  const wide = useWide();
  const logOpen = wide || logToggled; // the desktop layout keeps the log open beside the fight
  const [tierOpen, setTierOpen] = useState(false);

  useEffect(() => {
    if (logOpen) logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [lastId, logOpen]);

  // floating damage numbers: collect new combat events, drop them after their animation
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const seenRef = useRef(0);
  const slotRef = useRef(0);
  const lastEventId = state.events[state.events.length - 1]?.id ?? 0;
  useEffect(() => {
    const fresh = state.events.filter((e) => e.id > seenRef.current && e.amount > 0);
    seenRef.current = Math.max(seenRef.current, lastEventId);
    const now = performance.now();
    const added = fresh.slice(-6).map((e) => ({
      ...e,
      born: now,
      dx: Math.round((Math.random() - 0.5) * 36),
      slot: e.target === 'monster' ? slotRef.current++ : 0,
    }));
    setFloaters((fs) => {
      const alive = fs.filter((f) => now - f.born < FLOAT_MS);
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
  const dungeon = state.run?.dungeon ? DUNGEONS[state.run.dungeon] : undefined;
  const fights = dungeon ? DUNGEON_FIGHTS + 1 : KILLS_PER_FLOOR;
  const status = state.pendingRooms
    ? 'Choosing a room'
    : monster.isBoss
      ? 'Boss fight'
      : `Fight ${state.killsOnFloor + 1} of ${fights}${monster.elite ? ' · Elite' : ''}`;

  return (
    <div className="view fight">
      <div className="fight-stage">
      <section className="floor-bar" aria-label="Floor">
        <div className="floor-head">
          <h1 className="floor-heading">
            <button type="button" className="floor-title" onClick={() => setTierOpen(true)} aria-haspopup="dialog">
              <span className="floor-tier">{dungeon ? dungeon.name : tierDef(state).name}</span>
              <span className="floor-dot" aria-hidden />
              <span className="floor-num">{dungeon ? `Level ${state.run?.dungeonLevel}` : `Floor ${state.floor}`}</span>
              <Icon name="chevron-down" size={16} />
            </button>
          </h1>
          <p className="floor-sub">
            {status} · {dungeon ? dungeon.reward : `best ${state.maxFloor}`}
          </p>
        </div>
        <div className="floor-ctrls">
          {!dungeon && (
            <button
              type="button"
              role="switch"
              aria-checked={state.autoAdvance}
              className={`auto-switch ${state.autoAdvance ? 'on' : ''}`}
              onClick={() => act((s) => setAutoAdvance(s, !s.autoAdvance))}
            >
              <span className="auto-knob" aria-hidden />
              Auto
            </button>
          )}
          <button
            type="button"
            className={`speed-btn ${state.speed > 1 ? 'fast' : ''}`}
            aria-label={`Game speed ${state.speed}x. Tap to change.`}
            onClick={() => act((s) => (s.speed = nextSpeed(s.speed)))}
          >
            <Icon name="fast" size={14} />
            {state.speed}×
          </button>
        </div>
        {!dungeon && (
          <div className="floor-track">
            <button
              type="button"
              className="step-btn"
              aria-label="Previous floor"
              disabled={state.floor <= 1}
              onClick={() => act((s) => setFloor(s, s.floor - 1))}
            >
              <Icon name="chevron-left" />
            </button>
            <button type="button" className="depth-btn" onClick={() => setTierOpen(true)} aria-haspopup="dialog">
              <DepthTrack floor={state.floor} best={state.maxFloor} />
            </button>
            <button
              type="button"
              className="step-btn"
              aria-label="Next floor"
              disabled={state.floor >= floorLimit(state)}
              onClick={() => act((s) => setFloor(s, s.floor + 1))}
            >
              <Icon name="chevron-right" />
            </button>
          </div>
        )}
      </section>

      {tierOpen && dungeon && (
        <Sheet
          title={dungeon.name}
          subtitle={`${dungeon.blurb} ${DUNGEON_FIGHTS} fights, then ${dungeon.boss.name}. ${dungeon.reward}; the boss always drops Epic or better.`}
          media={<Sprite src={dungeon.boss.sprite} label={dungeon.boss.name} size={48} />}
          onClose={() => setTierOpen(false)}
        >
          <p className="t-caption t-muted">
            Leaving ends the dungeon. The key is spent, but everything found so far stays yours.
          </p>
          <Button
            onClick={() => {
              act(returnToCamp);
              setTierOpen(false);
            }}
          >
            Leave the dungeon
          </Button>
        </Sheet>
      )}

      {tierOpen && !dungeon && (
        <Sheet
          title={`${tierDef(state).name} · Floor ${state.floor}`}
          subtitle={`Each tier is ${FLOORS_PER_TIER} floors. Beat floor ${FLOORS_PER_TIER}'s boss to open the next; deeper tiers drop better loot. This run can step back to any floor it has reached, up to ${floorLimit(state)}.`}
          onClose={() => setTierOpen(false)}
        >
          <ol className="band-list" aria-label={`${tierDef(state).name} floors`}>
            {THEME_BANDS.map((b) => {
              const here = state.floor >= b.from && state.floor <= b.to;
              const reached = Math.max(0, Math.min(b.to, state.maxFloor) - b.from + 1);
              const cleared =
                state.maxFloor > b.to || (b.to === FLOORS_PER_TIER && state.tiersUnlocked > state.tier + 1);
              return (
                <li key={b.from} className={`band-row ${here ? 'here' : ''} ${reached ? '' : 'unseen'}`}>
                  <span className="band-range">
                    {b.from}–{b.to}
                  </span>
                  <span className="band-name">{b.name}</span>
                  <span className="band-reach">
                    {cleared ? 'Cleared' : reached ? `${reached} of ${b.to - b.from + 1}` : 'Not reached'}
                  </span>
                </li>
              );
            })}
          </ol>
          <h3 className="section-title">Difficulty</h3>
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
                  {here && <span className="t-caption tier-here">You are here</span>}
                </li>
              );
            })}
          </ul>
          <p className="t-caption t-muted">
            Change tier at camp. Leaving now ends the run, but nothing you carry is lost.
          </p>
          <Button
            onClick={() => {
              act(returnToCamp);
              setTierOpen(false);
            }}
          >
            Return to camp
          </Button>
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
          killsPerFloor={fights}
          events={state.events}
          drops={drops}
          overlay={<Floaters events={floaters} target="monster" />}
        >
          <Sprite src={monster.sprite} label={monster.name} size={64} />
          <h2 className="ring-name">{monster.name}</h2>
          {monster.elite && <p className="ring-elite">Elite · {ELITES[monster.elite].desc}</p>}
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
          <Bar
            value={hero.xp}
            max={xpToLevel(hero.level)}
            kind="xp"
            label={`XP ${hero.xp} / ${xpToLevel(hero.level)}`}
          />
        </div>
        {pet && (
          <div className="pet-chip" aria-label={`${pet.name}, level ${state.pets[pet.id]?.level}`}>
            <Sprite src={pet.sprite} label={pet.name} size={32} rarity={pet.rarity} />
            <div className="pet-swing" aria-hidden>
              <div
                style={{
                  width: `${(1 - state.petSwing / PET_ATTACK_INTERVAL) * 100}%`,
                }}
              />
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
            <span
              style={{
                width: `${Math.max(0, Math.min(100, (hero.hp / stats.maxHp) * 100))}%`,
              }}
            />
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

      <section
        className="skill-row"
        aria-label="Equipped skills"
        style={{
          gridTemplateColumns: `repeat(${hero.skillSlots.filter((_, i) => slotOpen(hero.level, i)).length}, 1fr)`,
        }}
      >
        {hero.skillSlots.map((id, i) => {
          if (!slotOpen(hero.level, i)) return null;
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
      {(hero.buff || hero.guard || hero.haste) && (
        <p className="buff t-caption">
          {[
            hero.buff && `Battle Cry ${hero.buff.timeLeft.toFixed(1)}s`,
            hero.guard && `Shield Wall ${hero.guard.timeLeft.toFixed(1)}s`,
            hero.haste && `Blood Frenzy ${hero.haste.timeLeft.toFixed(1)}s`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}

      </div>
      <aside className="fight-side" aria-label="Combat log">
      {!wide && (
      <button
        type="button"
        className="log-toggle"
        aria-expanded={logOpen}
        aria-controls="combat-log"
        onClick={() => setLogOpen((o) => !o)}
      >
        {logOpen ? 'Hide combat log' : 'Show combat log'}
      </button>
      )}
      {wide && <h2 className="section-title">Combat log</h2>}
      {logOpen && (
        <ol className="log" id="combat-log" ref={logRef} aria-live="polite" aria-label="Combat log">
          {state.log.map((e) => (
            <li key={e.id} className={`log-${e.kind} ${e.rarity ? `t-${e.rarity}` : ''}`}>
              {e.text}
            </li>
          ))}
        </ol>
      )}
      </aside>
    </div>
  );
};
