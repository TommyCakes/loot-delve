import { useRef, useState } from 'react';
import { BAG_STEP, RARITIES, bagCap } from '../game/balance';
import { SALVAGE_YIELD, equip, salvage, salvageUpTo, sell, sellUpTo, sellValue, setAutoSalvage, setAutoSell } from '../game/engine';
import { buyBagUpgrade, nextBagCost } from '../game/shop';
import { STAT_LABEL, formatStat, itemLabel, itemScore, upgradedBase } from '../game/items';
import { EFFECT_LABEL } from '../game/heroes';
import { ForgeSheet, type ForgeMode } from './ForgeSheet';
import type { AutoSellRarity, GameState, Item, Rarity, Slot } from '../game/types';
import { Icon } from '../ui/Icon';
import { RARITY_LABEL, SLOT_LABEL } from '../ui/labels';
import { Button, Delta } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';
import { Sprite } from '../ui/Sprite';
import { getHero } from '../game/heroes';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const SLOTS: { slot: Slot; label: string }[] = [
  { slot: 'weapon', label: 'Weapon' },
  { slot: 'helm', label: 'Helm' },
  { slot: 'chest', label: 'Chest' },
  { slot: 'ring', label: 'Ring' },
];

const SELL_FILTER: { value: AutoSellRarity | null; label: string }[] = [
  { value: null, label: 'Never' },
  { value: 'common', label: 'Common' },
  { value: 'rare', label: 'Rare' },
  { value: 'epic', label: 'Epic' },
];

type SortId = 'new' | 'rarity' | 'upgrade';
const SORTS: { value: SortId; label: string }[] = [
  { value: 'new', label: 'Newest' },
  { value: 'rarity', label: 'Rarity' },
  { value: 'upgrade', label: 'Upgrade' },
];

interface ChoiceRowProps<T> {
  label: string;
  value: T;
  options: { value: T; label: string; dot?: string }[];
  onChange: (value: T) => void;
  /** let the row scroll sideways on narrow phones instead of squeezing */
  scroll?: boolean;
}

/** A labelled single-choice row of carved pills (radio group). */
const ChoiceRow = <T,>({ label, value, options, onChange, scroll }: ChoiceRowProps<T>) => (
  <div className={scroll ? 'choice-row scroll' : 'choice-row'} role="radiogroup" aria-label={label}>
    <div className="choice-group">
      {options.map((o) => (
        <button
          key={o.label}
          type="button"
          role="radio"
          aria-checked={value === o.value}

          onClick={() => onChange(o.value)}
        >
          {o.dot && <span className="choice-dot" style={{ background: o.dot }} aria-hidden />}
          {o.label}
        </button>
      ))}
    </div>
  </div>
);

export const GearView = ({ state, act: rawAct }: Props) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [forge, setForge] = useState<ForgeMode | null>(null);

  // Hold the list still while the tab is open: loot from combat joins at the bottom
  // instead of pushing rows down under the player's thumb. The player's own actions
  // (equip, sell, upgrade) reset it to the bag's newest-first order.
  const order = useRef<{ ranks: Map<string, number>; held: number } | null>(null);
  if (!order.current) {
    order.current = { ranks: new Map(state.inventory.map((item, i) => [item.id, i])), held: state.inventory.length };
  }
  const { ranks, held } = order.current;
  for (const item of state.inventory) if (!ranks.has(item.id)) ranks.set(item.id, ranks.size);
  const act = (fn: (s: GameState) => void) => {
    order.current = null;
    rawAct(fn);
  };
  const { equipped } = state.hero;

  // Filters and sort only touch the view, never the bag itself. Sorted views still hold
  // still: loot that arrives while the tab is open waits at the bottom.
  const [slotFilter, setSlotFilter] = useState<Slot | null>(null);
  const [rarityFilter, setRarityFilter] = useState<Rarity | null>(null);
  const [sort, setSort] = useState<SortId>('new');
  const upgrade = (item: Item) => {
    const current = equipped[item.slot];
    return itemScore(item) - (current ? itemScore(current) : 0);
  };
  const sortKey: Record<SortId, (a: Item, b: Item) => number> = {
    new: () => 0,
    rarity: (a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) || itemScore(b) - itemScore(a),
    upgrade: (a, b) => upgrade(b) - upgrade(a),
  };
  const isLate = (item: Item) => ranks.get(item.id)! >= held;
  const bag = state.inventory
    .filter((i) => (!slotFilter || i.slot === slotFilter) && (!rarityFilter || i.rarity === rarityFilter))
    .sort(
      (a, b) =>
        Number(isLate(a)) - Number(isLate(b)) ||
        (isLate(a) ? 0 : sortKey[sort](a, b)) ||
        ranks.get(a.id)! - ranks.get(b.id)!,
    );
  const filtering = slotFilter !== null || rarityFilter !== null;
  const heroDef = getHero(state.hero.activeHeroId);
  const selected =
    state.inventory.find((i) => i.id === selectedId) ??
    Object.values(equipped).find((i) => i?.id === selectedId) ??
    null;
  const selectedIsEquipped = !!selected && equipped[selected.slot]?.id === selected.id;
  const hasCommons = state.inventory.some((i) => i.rarity === 'common');
  const cap = bagCap(state);
  const bagCost = nextBagCost(state);

  return (
    <div className="view gear">
      <h2 className="visually-hidden">Equipped</h2>
      <div className="gear-ring">
        <svg viewBox="0 0 300 300" className="gear-ring-svg" aria-hidden>
          <circle cx="150" cy="150" r="104" className="gear-ring-bed" />
          <circle cx="150" cy="150" r="104" className="gear-ring-line" />
          <circle cx="150" cy="150" r="58" className="gear-ring-inner" />
          {Array.from({ length: 48 }, (_, i) => {
            const a = (i / 48) * Math.PI * 2;
            const r0 = 112;
            const r1 = i % 4 === 0 ? 120 : 116;
            return (
              <line
                key={i}
                x1={150 + r0 * Math.sin(a)}
                y1={150 - r0 * Math.cos(a)}
                x2={150 + r1 * Math.sin(a)}
                y2={150 - r1 * Math.cos(a)}
                className="gear-ring-tick"
              />
            );
          })}
        </svg>
        <div className="gear-hero">
          <Sprite src={heroDef.sprite} label={heroDef.name} size={72} rarity={heroDef.rarity} smooth />
          <span className={`gear-hero-name t-${heroDef.rarity}`}>{heroDef.name}</span>
        </div>
        {SLOTS.map(({ slot, label }) => {
          const item = equipped[slot];
          return item ? (
            <button
              key={slot}
              type="button"
              className={`gear-slot at-${slot}`}
              onClick={() => setSelectedId(item.id)}
              aria-label={`${label}: ${item.name}`}
            >
              <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={52} />
              <span className={`gear-slot-name t-${item.rarity}`}>{itemLabel(item)}</span>
            </button>
          ) : (
            <div key={slot} className={`gear-slot empty at-${slot}`}>
              <span className="gear-slot-empty" aria-hidden />
              <span className="gear-slot-name t-muted">{label}</span>
            </div>
          );
        })}
      </div>

      <div className="gear-bag">
      <div className="row-between">
        <h2 className="section-title">
          Bag <span className={state.inventory.length > cap ? 't-warn' : undefined}>{state.inventory.length}/{cap}</span>
        </h2>
        <div className="bag-actions">
          {bagCost !== null && (
            <Button
              size="sm"
              disabled={state.hero.gold < bagCost}
              onClick={() => act(buyBagUpgrade)}
              aria-label={`Add ${BAG_STEP} bag slots for ${bagCost.toLocaleString()} gold`}
            >
              +{BAG_STEP} <Icon name="coin" size={14} className="t-gold" />
              {bagCost.toLocaleString()}
            </Button>
          )}
          <Button size="sm" disabled={!hasCommons} onClick={() => act((s) => void sellUpTo(s, 'common'))}>
            Sell commons
          </Button>
          <Button size="sm" disabled={!hasCommons} onClick={() => act((s) => void salvageUpTo(s, 'common'))}>
            Salvage commons
          </Button>
        </div>
      </div>

      <p className="materials t-caption" aria-label={`Materials: ${state.materials.iron} iron, ${state.materials.dust} dust`}>
        <span>
          <Icon name="ingot" size={14} /> {state.materials.iron} iron
        </span>
        <span>
          <Icon name="dust" size={14} /> {state.materials.dust} dust
        </span>
        <span className="t-muted">Salvage gear for the Blacksmith and Enchanter.</span>
      </p>

      <div className="sell-filter">
        <span className="t-caption t-muted" id="sell-filter-label">
          Bag full:
        </span>
        <div className="choice-group" role="radiogroup" aria-label="When the bag is full">
          <button
            type="button"
            role="radio"
            aria-checked={!state.autoSalvage}
            onClick={() => rawAct((s) => setAutoSalvage(s, false))}
          >
            Sell
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={state.autoSalvage}
            onClick={() => rawAct((s) => setAutoSalvage(s, true))}
          >
            Salvage
          </button>
        </div>
        <div className="choice-group" role="radiogroup" aria-labelledby="sell-filter-label">
          {SELL_FILTER.map((o) => (
            <button
              key={o.label}
              type="button"
              role="radio"
              aria-checked={state.autoSell === o.value}
              onClick={() => rawAct((s) => setAutoSell(s, o.value))}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <p className="t-caption t-muted sell-filter-note">
        {state.inventory.length > cap
          ? 'Over capacity. Nothing is lost; sell, salvage or add slots to make room.'
          : state.autoSell
            ? `When the bag is full, drops of this rarity or lower are ${state.autoSalvage ? 'salvaged' : 'sold'}. Legendary and Mythic never are.`
            : 'Nothing is sold or salvaged for you. A full bag keeps filling past its cap.'}
      </p>

      {state.inventory.length > 0 && (
        <div className="bag-filters">
          <ChoiceRow
            label="Type"
            value={slotFilter}
            options={[{ value: null, label: 'All' }, ...SLOTS.map((s) => ({ value: s.slot, label: s.label }))]}
            onChange={setSlotFilter}
          />
          <ChoiceRow
            label="Rarity"
            value={rarityFilter}
            options={[
              { value: null, label: 'All' },
              ...RARITIES.map((r) => ({ value: r, label: RARITY_LABEL[r], dot: `var(--r-${r})` })),
            ]}
            onChange={setRarityFilter}
            scroll
          />
          <div className="bag-filter-foot">
            <span className="t-caption t-muted">
              {filtering ? `Showing ${bag.length} of ${state.inventory.length}` : `${state.inventory.length} items`}
            </span>
            <ChoiceRow
              label="Sort"
              value={sort}
              options={SORTS}
              onChange={setSort}
            />
          </div>
        </div>
      )}

      {state.inventory.length === 0 ? (
        <p className="empty-note">Your bag is empty. Monsters drop gear as you fight.</p>
      ) : bag.length === 0 ? (
        <p className="empty-note">
          Nothing in the bag matches.{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setSlotFilter(null);
              setRarityFilter(null);
            }}
          >
            Clear filters
          </button>
        </p>
      ) : (
        <ul className="item-list">
          {bag.map((item) => {
            const diff = upgrade(item);
            return (
              <li key={item.id}>
                <button type="button" className="row" onClick={() => setSelectedId(item.id)}>
                  <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={40} />
                  <span className="grow">
                    <span className={`row-name t-${item.rarity}`}>{itemLabel(item)}</span>
                    <span className="t-caption t-muted">
                      {SLOT_LABEL[item.slot]} · item level {item.itemLevel}
                    </span>
                  </span>
                  <Delta value={diff} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      </div>
      {selected && forge && (
        <ForgeSheet mode={forge} item={selected} state={state} act={rawAct} onClose={() => setForge(null)} />
      )}
      {selected && !forge && (
        <ItemSheet
          onForge={setForge}
          item={selected}
          compareTo={selectedIsEquipped ? undefined : equipped[selected.slot]}
          isEquipped={selectedIsEquipped}
          onClose={() => setSelectedId(null)}
          onEquip={() => {
            act((s) => equip(s, selected.id));
            setSelectedId(null);
          }}
          onSell={() => {
            act((s) => sell(s, selected.id));
            setSelectedId(null);
          }}
          onSalvage={() => {
            act((s) => salvage(s, selected.id));
            setSelectedId(null);
          }}
        />
      )}
    </div>
  );
};

interface SheetProps {
  item: Item;
  compareTo?: Item;
  isEquipped: boolean;
  onClose: () => void;
  onEquip: () => void;
  onSell: () => void;
  onForge: (mode: ForgeMode) => void;
  onSalvage: () => void;
}

const ItemSheet = ({ item, compareTo, isEquipped, onClose, onEquip, onSell, onForge, onSalvage }: SheetProps) => (
  <Sheet
    title={itemLabel(item)}
    subtitle={`${RARITY_LABEL[item.rarity]} ${SLOT_LABEL[item.slot].toLowerCase()} · item level ${item.itemLevel} · score ${itemScore(item)}`}
    media={<Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={56} />}
    accent={`var(--r-${item.rarity})`}
    onClose={onClose}
    actions={
      isEquipped ? (
        <Button onClick={onClose}>Close</Button>
      ) : (
        <>
          <Button onClick={onSell}>
            Sell <Icon name="coin" size={14} className="t-gold" />
            {sellValue(item.rarity, item.itemLevel).toLocaleString()}
          </Button>
          <Button onClick={onSalvage} aria-label={`Salvage for ${SALVAGE_YIELD[item.rarity].amount} ${SALVAGE_YIELD[item.rarity].kind}`}>
            Salvage <Icon name={SALVAGE_YIELD[item.rarity].kind === 'iron' ? 'ingot' : 'dust'} size={14} />
            {SALVAGE_YIELD[item.rarity].amount}
          </Button>
          <Button variant="primary" onClick={onEquip}>
            Equip
          </Button>
        </>
      )
    }
  >
    <ItemStats item={item} compareTo={compareTo} />
    <div className="forge-links">
      <Button size="sm" onClick={() => onForge('smith')}>
        <Icon name="hammer" size={14} /> Blacksmith
      </Button>
      <Button size="sm" onClick={() => onForge('enchant')}>
        <Icon name="sparkles" size={14} /> Enchanter
      </Button>
    </div>
  </Sheet>
);

/** An item's stat lines, plus what it would replace. Shared with the shop. */
export const ItemStats = ({ item, compareTo }: { item: Item; compareTo?: Item }) => (
  <>
    <ul className="stat-list">
      {upgradedBase(item).map((a, i) => (
        <li key={`b${i}`}>
          <span>{STAT_LABEL[a.stat]}</span>
          <span>{formatStat(a.stat, a.value)}</span>
        </li>
      ))}
      {item.affixes.map((a, i) => (
        <li key={`a${i}`} className="affix">
          <span>{STAT_LABEL[a.stat]}</span>
          <span>{formatStat(a.stat, a.value)}</span>
        </li>
      ))}
      {item.enchant && (
        <li className="enchant">
          <span>Enchantment</span>
          <span>{EFFECT_LABEL[item.enchant.effect](item.enchant.value)}</span>
        </li>
      )}
    </ul>
    {compareTo && (
      <p className="t-caption t-muted">
        Replaces <span className={`t-${compareTo.rarity}`}>{itemLabel(compareTo)}</span> (score {itemScore(compareTo)})
      </p>
    )}
  </>
);
