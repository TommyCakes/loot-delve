import { useState } from 'react';
import { INVENTORY_CAP } from '../game/balance';
import { equip, sell, sellUpTo, sellValue } from '../game/engine';
import { STAT_LABEL, formatStat, itemScore } from '../game/items';
import type { GameState, Item, Slot } from '../game/types';
import { Icon } from '../ui/Icon';
import { RARITY_LABEL } from '../ui/labels';
import { Button, Delta } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';
import { Sprite } from '../ui/Sprite';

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

const SLOT_LABEL: Record<Slot, string> = { weapon: 'Weapon', helm: 'Helm', chest: 'Chest', ring: 'Ring' };

export const GearView = ({ state, act }: Props) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { equipped } = state.hero;
  const selected =
    state.inventory.find((i) => i.id === selectedId) ??
    Object.values(equipped).find((i) => i?.id === selectedId) ??
    null;
  const selectedIsEquipped = !!selected && equipped[selected.slot]?.id === selected.id;
  const hasCommons = state.inventory.some((i) => i.rarity === 'common');

  return (
    <div className="view gear">
      <h2 className="section-title">Equipped</h2>
      <div className="slot-grid">
        {SLOTS.map(({ slot, label }) => {
          const item = equipped[slot];
          return item ? (
            <button key={slot} type="button" className="slot" onClick={() => setSelectedId(item.id)}>
              <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={40} />
              <span className="slot-text">
                <span className="t-caption t-muted">{label}</span>
                <span className={`slot-name t-${item.rarity}`}>{item.name}</span>
              </span>
            </button>
          ) : (
            <div key={slot} className="slot empty">
              <span className="t-muted">{label}</span>
            </div>
          );
        })}
      </div>

      <div className="row-between">
        <h2 className="section-title">
          Bag {state.inventory.length}/{INVENTORY_CAP}
        </h2>
        <Button size="sm" disabled={!hasCommons} onClick={() => act((s) => void sellUpTo(s, 'common'))}>
          Sell commons
        </Button>
      </div>

      {state.inventory.length === 0 ? (
        <p className="empty-note">Your bag is empty. Monsters drop gear as you fight.</p>
      ) : (
        <ul className="item-list">
          {state.inventory.map((item) => {
            const current = equipped[item.slot];
            const diff = itemScore(item) - (current ? itemScore(current) : 0);
            return (
              <li key={item.id}>
                <button type="button" className="row" onClick={() => setSelectedId(item.id)}>
                  <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={40} />
                  <span className="grow">
                    <span className={`row-name t-${item.rarity}`}>{item.name}</span>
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
  <Sheet
    title={item.name}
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
            Sell for <Icon name="coin" size={14} className="t-gold" />
            {sellValue(item.rarity, item.itemLevel)}
          </Button>
          <Button variant="primary" onClick={onEquip}>
            Equip
          </Button>
        </>
      )
    }
  >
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
      <p className="t-caption t-muted">
        Replaces <span className={`t-${compareTo.rarity}`}>{compareTo.name}</span> (score {itemScore(compareTo)})
      </p>
    )}
  </Sheet>
);
