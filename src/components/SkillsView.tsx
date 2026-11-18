import { MAX_SKILL_RANK } from '../game/balance';
import { canRankUp, rankUpSkill, toggleSkillSlot } from '../game/engine';
import { SKILLS, SKILL_ORDER } from '../game/skills';
import type { GameState } from '../game/types';
import { Sprite } from './Sprite';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

export const SkillsView = ({ state, act }: Props) => {
  const { hero } = state;
  const slotsFull = !hero.skillSlots.includes(null);

  return (
    <div className="view skills">
      <div className="row-between">
        <h2>Skills</h2>
        <span className="pill">{hero.skillPoints} point{hero.skillPoints === 1 ? '' : 's'}</span>
      </div>
      <p className="muted">
        Skills in your {hero.skillSlots.length} slots are used automatically in battle. You earn
        one point per level.
      </p>

      <ul className="skill-list">
        {SKILL_ORDER.map((id) => {
          const def = SKILLS[id];
          const sk = hero.skills[id];
          const locked = hero.level < def.unlockLevel;
          const learned = sk.rank > 0;
          const inSlot = hero.skillSlots.includes(id);
          return (
            <li key={id} className={`card skill ${locked ? 'locked' : ''}`}>
              <Sprite src={def.sprite} label={def.name} size={44} rarity={inSlot ? 'epic' : undefined} />
              <div className="grow">
                <div className="row-between">
                  <strong>{def.name}</strong>
                  <small className="muted">
                    {locked ? `Unlocks at Lv ${def.unlockLevel}` : `Rank ${sk.rank}/${MAX_SKILL_RANK}`}
                  </small>
                </div>
                <p className="skill-desc">
                  {def.describe(Math.max(1, sk.rank))} {def.cooldown}s cooldown.
                </p>
                {learned && sk.rank < MAX_SKILL_RANK && (
                  <small className="muted">Next rank: {def.describe(sk.rank + 1)}</small>
                )}
                <div className="skill-actions">
                  <button
                    className="btn small primary"
                    disabled={!canRankUp(hero, id)}
                    onClick={() => act((s) => rankUpSkill(s, id))}
                  >
                    {learned ? 'Rank up' : 'Learn'}
                  </button>
                  {learned && (
                    <button
                      className="btn small"
                      disabled={!inSlot && slotsFull}
                      onClick={() => act((s) => toggleSkillSlot(s, id))}
                    >
                      {inSlot ? 'Unequip' : 'Equip'}
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
