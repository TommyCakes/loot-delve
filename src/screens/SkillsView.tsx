import { MAX_SKILL_RANK } from '../game/balance';
import { canRankUp, rankUpSkill, skillLocked, toggleSkillSlot } from '../game/engine';
import { BASE_SKILLS, CLASS_SKILLS, CLASS_SKILL_POINTS, SKILLS, SKILL_ORDER, SLOT_LEVELS, slotOpen } from '../game/skills';
import { CLASSES, classPoints } from '../game/tree';
import type { GameState, SkillId } from '../game/types';
import { Button, Tag } from '../ui/primitives';
import { Sprite } from '../ui/Sprite';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

export const SkillsView = ({ state, act }: Props) => {
  const { hero } = state;
  const openSlots = hero.skillSlots.filter((_, i) => slotOpen(hero.level, i)).length;
  const slotsFull = !hero.skillSlots.some((s, i) => s === null && slotOpen(hero.level, i));
  const nextSlotLevel = SLOT_LEVELS.find((lv) => lv > hero.level);
  const points = hero.skillPoints;
  const cp = classPoints(state);
  // the torch marks one next action: the first skill a point can go into
  const torchId = SKILL_ORDER.find((id) => canRankUp(state, id));

  const row = (id: SkillId) => {
    const def = SKILLS[id];
    const sk = hero.skills[id];
    const lockedWhy = skillLocked(state, id);
    const learned = sk.rank > 0;
    const inSlot = hero.skillSlots.includes(id);
    const canRank = canRankUp(state, id);
    const cls = def.cls ? CLASSES.find((c) => c.id === def.cls) : undefined;
    return (
      <li key={id} className={`skill ${lockedWhy ? 'locked' : ''} ${inSlot ? 'slotted' : ''}`}>
        <Sprite src={def.sprite} label={def.name} size={44} />
        <div className="grow">
          <div className="row-between">
            <h3 className="t-title skill-title">
              {def.name}
              {inSlot && <Tag tone="auto">In slot</Tag>}
            </h3>
            <span className="t-caption t-muted">{learned ? `Rank ${sk.rank}/${MAX_SKILL_RANK}` : ''}</span>
          </div>
          {cls && (
            <p className="t-caption t-muted skill-class">
              {cls.name} ·{' '}
              {(cp[cls.id] ?? 0) >= CLASS_SKILL_POINTS
                ? `${cp[cls.id]} points in the tree`
                : `${cp[cls.id] ?? 0} of ${CLASS_SKILL_POINTS} points`}
            </p>
          )}
          <p className="skill-desc">
            {def.describe(Math.max(1, sk.rank))} {def.cooldown}s cooldown.
          </p>
          {learned && sk.rank < MAX_SKILL_RANK && !lockedWhy && (
            <p className="t-caption t-muted">Next rank: {def.describe(sk.rank + 1)}</p>
          )}
          {lockedWhy ? (
            <p className="t-caption skill-lock">
              {lockedWhy}
              {learned ? '. It stays learned but won’t fire until then.' : '.'}
            </p>
          ) : (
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
  };

  return (
    <div className="view skills">
      <div className="row-between">
        <p className="t-caption t-muted skills-intro">
          Skills in your {openSlots} slots fire on their own in battle. One point per level.
          {nextSlotLevel ? ` Another slot opens at level ${nextSlotLevel}.` : ''}
        </p>
        <span className={`pill ${points > 0 ? 'pill-act' : ''}`}>
          {points} point{points === 1 ? '' : 's'}
        </span>
      </div>

      <h2 className="section-title">Core skills</h2>
      <ul className="skill-list">{BASE_SKILLS.map(row)}</ul>

      <h2 className="section-title">Class skills</h2>
      <p className="t-caption t-muted">
        One per passive-tree class. Each needs level 10 and 3 points spent in its class.
      </p>
      <ul className="skill-list">{CLASS_SKILLS.map(row)}</ul>
    </div>
  );
};
