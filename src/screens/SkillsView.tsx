import { MAX_SKILL_RANK } from '../game/balance';
import { canRankUp, rankUpSkill, toggleSkillSlot } from '../game/engine';
import { SKILLS, SKILL_ORDER } from '../game/skills';
import type { GameState } from '../game/types';
import { Button, Tag } from '../ui/primitives';
import { Sprite } from '../ui/Sprite';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

export const SkillsView = ({ state, act }: Props) => {
  const { hero } = state;
  const slotsFull = !hero.skillSlots.includes(null);
  const points = hero.skillPoints;
  // the torch marks one next action: the first skill a point can go into
  const torchId = SKILL_ORDER.find((id) => canRankUp(hero, id));

  return (
    <div className="view skills">
      <div className="row-between">
        <p className="t-caption t-muted skills-intro">
          Skills in your {hero.skillSlots.length} slots fire on their own in battle. One point per level.
        </p>
        <span className={`pill ${points > 0 ? 'pill-act' : ''}`}>
          {points} point{points === 1 ? '' : 's'}
        </span>
      </div>

      <ul className="skill-list">
        {SKILL_ORDER.map((id) => {
          const def = SKILLS[id];
          const sk = hero.skills[id];
          const locked = hero.level < def.unlockLevel;
          const learned = sk.rank > 0;
          const inSlot = hero.skillSlots.includes(id);
          const canRank = canRankUp(hero, id);
          return (
            <li key={id} className={`skill ${locked ? 'locked' : ''} ${inSlot ? 'slotted' : ''}`}>
              <Sprite src={def.sprite} label={def.name} size={44} />
              <div className="grow">
                <div className="row-between">
                  <h2 className="t-title skill-title">
                    {def.name}
                    {inSlot && <Tag tone="auto">In slot</Tag>}
                  </h2>
                  <span className="t-caption t-muted">
                    {locked ? `Unlocks at level ${def.unlockLevel}` : `Rank ${sk.rank}/${MAX_SKILL_RANK}`}
                  </span>
                </div>
                <p className="skill-desc">
                  {def.describe(Math.max(1, sk.rank))} {def.cooldown}s cooldown.
                </p>
                {learned && sk.rank < MAX_SKILL_RANK && (
                  <p className="t-caption t-muted">Next rank: {def.describe(sk.rank + 1)}</p>
                )}
                {!locked && (
                  <div className="skill-actions">
                    <Button
                      size="sm"
                      variant={id === torchId ? 'primary' : 'default'}
                      disabled={!canRank}
                      onClick={() => act((s) => rankUpSkill(s, id))}
                    >
                      {learned ? 'Rank up' : 'Learn'}
                    </Button>
                    {learned && (
                      <Button size="sm" disabled={!inSlot && slotsFull} onClick={() => act((s) => toggleSkillSlot(s, id))}>
                        {inSlot ? 'Remove from slot' : 'Put in slot'}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
