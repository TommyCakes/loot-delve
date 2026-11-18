import { useState } from 'react';
import { INVENTORY_CAP } from '../game/balance';
import { equip, sell, sellUpTo, sellValue } from '../game/engine';
import { STAT_LABEL, formatStat, itemScore } from '../game/items';
import type { GameState, Item, Slot } from '../game/types';
import { Sprite } from './Sprite';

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

export const GearView = ({ state, act }: Props) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { equipped } = state.hero;
  const selected =
    state.inventory.find((i) => i.id === selectedId) ??
    Object.values(equipped).find((i) => i?.id === selectedId) ??
    null;
  const selectedIsEquipped = !!selected && equipped[selected.slot]?.id === selected.id;

  return (
    <div className="view gear">
      <h2>Equipped</h2>
      <div className="slot-grid">
        {SLOTS.map(({ slot, label }) => {
          const item = equipped[slot];
          return (
            <button
              key={slot}
              className={`slot ${item ? `r-${item.rarity}` : 'empty'}`}
              onClick={() => item && setSelectedId(item.id)}
            >
              {item ? (
                <>
                  <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={40} />
                  <span className={`item-name t-${item.rarity}`}>{item.name}</span>
                </>
              ) : (
                <span className="muted">{label}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="row-between">
        <h2>
          Bag {state.inventory.length}/{INVENTORY_CAP}
        </h2>
        <button
          className="btn small"
          disabled={!state.inventory.some((i) => i.rarity === 'common')}
          onClick={() => act((s) => void sellUpTo(s, 'common'))}
        >
          Sell commons
        </button>
      </div>

      {state.inventory.length === 0 ? (
        <p className="muted empty-note">No loot yet. Keep fighting.</p>
      ) : (
        <ul className="item-list">
          {state.inventory.map((item) => {
            const current = equipped[item.slot];
            const diff = itemScore(item) - (current ? itemScore(current) : 0);
            return (
              <li key={item.id}>
                <button className="item-row" onClick={() => setSelectedId(item.id)}>
                  <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={40} />
                  <span className="grow">
                    <span className={`item-name t-${item.rarity}`}>{item.name}</span>
                    <small className="muted">
                      {item.slot} · ilvl {item.itemLevel}
                    </small>
                  </span>
                  <span className={`score ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}`}>
                    {diff > 0 ? '▲' : diff < 0 ? '▼' : '='} {Math.abs(diff)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected && (
        <ItemSheet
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
}

const ItemSheet = ({ item, compareTo, isEquipped, onClose, onEquip, onSell }: SheetProps) => (
  <div className="sheet-backdrop" onClick={onClose}>
    <div className={`sheet r-${item.rarity}`} onClick={(e) => e.stopPropagation()} role="dialog">
      <div className="sheet-head">
        <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={56} />
        <div>
          <strong className={`t-${item.rarity}`}>{item.name}</strong>
          <small className="muted">
            {item.rarity} {item.slot} · ilvl {item.itemLevel} · score {itemScore(item)}
          </small>
        </div>
      </div>
      <ul className="stat-list">
        {item.base.map((a, i) => (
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
      </ul>
      {compareTo && (
        <p className="muted compare">
          Equipped: <span className={`t-${compareTo.rarity}`}>{compareTo.name}</span> (score{' '}
          {itemScore(compareTo)})
        </p>
      )}
      <div className="sheet-actions">
        {isEquipped ? (
          <button className="btn" onClick={onClose}>
            Close
          </button>
        ) : (
          <>
            <button className="btn" onClick={onSell}>
              Sell {sellValue(item.rarity, item.itemLevel)} g
            </button>
            <button className="btn primary" onClick={onEquip}>
              Equip
            </button>
          </>
        )}
      </div>
    </div>
  </div>
);
