import { useState } from 'react';
import {
  ENCHANTS,
  affordable,
  enchantDust,
  replaceDust,
  upgradeIron,
  MAX_UPGRADE,
  REFORGE_IRON,
  canEnchant,
  canReforge,
  enchantCost,
  enchantItem,
  reforgeCost,
  reforgeItem,
  replaceAffix,
  replaceCost,
  rerollAffix,
  rerollCost,
  upgradeChance,
  upgradeCost,
  upgradeItem,
  type ForgeResult,
} from '../game/forge';
import { EFFECT_LABEL } from '../game/heroes';
import { STAT_LABEL, UPGRADE_STEP, formatStat, itemLabel, upgradedBase } from '../game/items';
import { deepest } from '../game/tiers';
import type { GameState, Item } from '../game/types';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';
import { Sprite } from '../ui/Sprite';

export type ForgeMode = 'smith' | 'enchant';

interface Props {
  mode: ForgeMode;
  item: Item;
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
  onClose: () => void;
}

/** A gold price on a button; dims when the player can't pay. */
const Cost = ({ gold, iron = 0, dust = 0 }: { gold: number; iron?: number; dust?: number }) => (
  <span className="forge-cost">
    <Icon name="coin" size={14} className="t-gold" />
    {gold.toLocaleString()}
    {iron > 0 && (
      <>
        <Icon name="ingot" size={14} />
        {iron}
        <span className="visually-hidden"> iron</span>
      </>
    )}
    {dust > 0 && (
      <>
        <Icon name="dust" size={14} />
        {dust}
        <span className="visually-hidden"> dust</span>
      </>
    )}
  </span>
);

/** The Blacksmith (base stats, item level) or the Enchanter (affixes, enchantment) for one item. */
export const ForgeSheet = ({ mode, item, state, act, onClose }: Props) => {
  const [result, setResult] = useState<ForgeResult | null>(null);
  const gold = state.hero.gold;
  const { iron, dust } = state.materials;
  const run = (fn: (s: GameState) => ForgeResult | null) =>
    act((s) => {
      const r = fn(s);
      if (r) setResult(r);
    });

  const level = item.upgrade ?? 0;
  const next = { ...item, upgrade: level + 1 };

  return (
    <Sheet
      title={itemLabel(item)}
      subtitle={mode === 'smith' ? 'Blacksmith: hammer the base stats, reforge old gear.' : 'Enchanter: rework affixes, add an enchantment.'}
      media={<Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={56} />}
      accent={`var(--r-${item.rarity})`}
      onClose={onClose}
      actions={<Button onClick={onClose}>Done</Button>}
      className="forge-sheet"
    >
      <p className="forge-purse t-caption" aria-label={`You have ${iron} iron and ${dust} dust`}>
        <Icon name="ingot" size={14} /> {iron} iron <Icon name="dust" size={14} /> {dust} dust
        <span className="t-muted"> · salvage gear for more</span>
      </p>
      {mode === 'smith' ? (
        <>
          <section className="forge-block" aria-labelledby="forge-upgrade">
            <h3 className="section-title" id="forge-upgrade">
              Upgrade {level >= MAX_UPGRADE ? `+${level} (max)` : `+${level} to +${level + 1}`}
            </h3>
            <ul className="stat-list card">
              {upgradedBase(item).map((a, i) => (
                <li key={i}>
                  <span>{STAT_LABEL[a.stat]}</span>
                  <span>
                    {formatStat(a.stat, a.value)}
                    {level < MAX_UPGRADE && (
                      <small className="t-mend"> → {formatStat(a.stat, upgradedBase(next)[i].value)}</small>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {level < MAX_UPGRADE ? (
              <>
                <p className="t-caption t-muted">
                  Each level adds {Math.round(UPGRADE_STEP * 100)}% to base stats.{' '}
                  {upgradeChance(level + 1) < 1
                    ? `${Math.round(upgradeChance(level + 1) * 100)}% chance; a miss costs only the gold and iron.`
                    : 'This one always succeeds.'}
                </p>
                <Button
                  variant="primary"
                  disabled={!affordable(state, upgradeCost(item), { iron: upgradeIron(item) })}
                  onClick={() => run((s) => upgradeItem(s, item.id))}
                >
                  Upgrade · <Cost gold={upgradeCost(item)} iron={upgradeIron(item)} />
                </Button>
              </>
            ) : (
              <p className="t-caption t-muted">Fully upgraded.</p>
            )}
          </section>

          <section className="forge-block" aria-labelledby="forge-reforge">
            <h3 className="section-title" id="forge-reforge">
              Reforge
            </h3>
            {canReforge(state, item) ? (
              <>
                <p className="t-caption t-muted">
                  Item level {item.itemLevel} to {deepest(state)}. Every number rolls again at the new level; the
                  stats, upgrades and enchantment stay.
                </p>
                <Button
                  disabled={!affordable(state, reforgeCost(state, item), { iron: REFORGE_IRON })}
                  onClick={() => run((s) => reforgeItem(s, item.id))}
                >
                  Reforge · <Cost gold={reforgeCost(state, item)} iron={REFORGE_IRON} />
                </Button>
              </>
            ) : (
              <p className="t-caption t-muted">Already at your deepest item level ({item.itemLevel}).</p>
            )}
          </section>
        </>
      ) : (
        <>
          <section className="forge-block" aria-labelledby="forge-affixes">
            <h3 className="section-title" id="forge-affixes">
              Affixes
            </h3>
            {item.affixes.length === 0 ? (
              <p className="t-caption t-muted">Common gear has no affixes to rework.</p>
            ) : (
              <ul className="forge-affixes">
                {item.affixes.map((a, i) => (
                  <li key={i}>
                    <span className="grow">
                      <span className="forge-affix-stat">{STAT_LABEL[a.stat]}</span>
                      <span className="forge-affix-val">{formatStat(a.stat, a.value)}</span>
                    </span>
                    <Button
                      size="sm"
                      disabled={gold < rerollCost(item)}
                      onClick={() => run((s) => rerollAffix(s, item.id, i))}
                      aria-label={`Reroll ${STAT_LABEL[a.stat]} value for ${rerollCost(item)} gold`}
                    >
                      Reroll
                    </Button>
                    <Button
                      size="sm"
                      disabled={!affordable(state, replaceCost(item), { dust: replaceDust(item) })}
                      onClick={() => run((s) => replaceAffix(s, item.id, i))}
                      aria-label={`Replace ${STAT_LABEL[a.stat]} with another stat for ${replaceCost(item)} gold`}
                    >
                      Replace
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {item.affixes.length > 0 && (
              <p className="t-caption t-muted">
                Reroll keeps the stat, new value · <Cost gold={rerollCost(item)} />. Replace swaps in a stat the item
                lacks · <Cost gold={replaceCost(item)} dust={replaceDust(item)} />.
              </p>
            )}
          </section>

          <section className="forge-block" aria-labelledby="forge-enchant">
            <h3 className="section-title" id="forge-enchant">
              Enchantment
            </h3>
            {canEnchant(item) ? (
              <>
                <p className="forge-enchant-line">
                  {item.enchant ? EFFECT_LABEL[item.enchant.effect](item.enchant.value) : <span className="t-muted">None yet</span>}
                </p>
                <p className="t-caption t-muted">
                  One of: {Object.keys(ENCHANTS).map((k) => EFFECT_LABEL[k as keyof typeof ENCHANTS](0).replace(/^\+?0% /, '')).join(', ')}.
                  {item.enchant ? ' A new enchantment replaces this one.' : ''}
                </p>
                <Button
                  variant="primary"
                  disabled={!affordable(state, enchantCost(item), { dust: enchantDust(item) })}
                  onClick={() => run((s) => enchantItem(s, item.id))}
                >
                  {item.enchant ? 'Re-enchant' : 'Enchant'} · <Cost gold={enchantCost(item)} dust={enchantDust(item)} />
                </Button>
              </>
            ) : (
              <p className="t-caption t-muted">Only Epic, Legendary and Mythic gear holds an enchantment.</p>
            )}
          </section>
        </>
      )}

      <p className={`forge-result ${result ? (result.ok ? 't-mend' : 't-warn') : ''}`} aria-live="polite">
        {result?.text ?? ''}
      </p>
    </Sheet>
  );
};
