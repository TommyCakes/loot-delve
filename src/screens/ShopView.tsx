import { useEffect, useState } from 'react';
import { BAG_STEP, bagCap } from '../game/balance';
import { itemScore } from '../game/items';
import {
  SHOP_REROLL_GEMS,
  buyBagUpgrade,
  buyOffer,
  cantBuy,
  nextBagCost,
  offerDesc,
  offerName,
  refreshShop,
  rerollShop,
} from '../game/shop';
import type { GameState, ShopOffer } from '../game/types';
import { Icon, type IconName } from '../ui/Icon';
import { RARITY_LABEL, SLOT_LABEL } from '../ui/labels';
import { Button, Delta } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';
import { Sprite } from '../ui/Sprite';
import { ItemStats } from './GearView';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

const hms = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const SUPPLY_ICON: Record<Exclude<ShopOffer['kind'], 'item'>, { icon: IconName; tone: string }> = {
  torch: { icon: 'flame', tone: 'torch-lit' },
  fragments: { icon: 'shard', tone: 't-fragment' },
  gems: { icon: 'gem', tone: 't-gem' },
  boost: { icon: 'sparkles', tone: 't-muted' },
  egg: { icon: 'egg', tone: 't-muted' },
};

const Price = ({ offer }: { offer: Pick<ShopOffer, 'price' | 'currency'> }) => (
  <>
    <Icon name={offer.currency === 'gold' ? 'coin' : 'gem'} size={14} className={offer.currency === 'gold' ? 't-gold' : 't-gem'} />
    {offer.price.toLocaleString()}
    <span className="visually-hidden"> {offer.currency}</span>
  </>
);

export const ShopView = ({ state, act }: Props) => {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const now = Date.now();
  const expired = state.shop.offers.length === 0 || now >= state.shop.restockAt;

  useEffect(() => {
    if (expired) act(refreshShop);
  }, [expired, act]);

  const buy = (id: string) => {
    let line: string | null = null;
    act((s) => {
      line = buyOffer(s, id);
    });
    if (line) setNotice(line);
  };

  const gear = state.shop.offers.filter((o) => o.kind === 'item');
  const supplies = state.shop.offers.filter((o) => o.kind !== 'item');
  const preview = gear.find((o) => o.id === previewId);
  const bagCost = nextBagCost(state);
  const cap = bagCap(state);

  /** A block the price alone doesn't explain (full torches, full bag); shown in the row, since phones have no tooltips. */
  const blocker = (o: ShopOffer) => {
    const reason = cantBuy(state, o);
    return reason === 'Torches full' || reason === 'Bag full' ? reason : null;
  };

  const buyButton = (o: ShopOffer) => {
    const reason = cantBuy(state, o);
    if (o.left <= 0) return <span className="t-caption t-muted shop-soldout">Sold out</span>;
    return (
      <Button size="sm" disabled={!!reason} title={reason ?? undefined} onClick={() => buy(o.id)}>
        <Price offer={o} />
      </Button>
    );
  };

  return (
    <div className="view shop">
      <section className="card shop-status">
        <div className="grow">
          <h2 className="t-title">Wandering Merchant</h2>
          <p className="t-caption t-muted">New stock in {hms(state.shop.restockAt - now)}</p>
        </div>
        <Button size="sm" disabled={state.hero.gems < SHOP_REROLL_GEMS} onClick={() => act(rerollShop)}>
          <Icon name="reset" size={14} />
          <Icon name="gem" size={14} className="t-gem" />
          {SHOP_REROLL_GEMS}
          <span className="visually-hidden"> gems to restock now</span>
        </Button>
      </section>

      <p className="t-caption shop-notice" aria-live="polite">
        {notice}
      </p>

      <h2 className="section-title">Gear</h2>
      <ul className="item-list">
        {gear.map((o) => {
          const item = o.item!;
          const current = state.hero.equipped[item.slot];
          const diff = itemScore(item) - (current ? itemScore(current) : 0);
          return (
            <li key={o.id} className={`shop-row ${o.left <= 0 ? 'sold' : ''}`}>
              <button type="button" className="shop-info" onClick={() => setPreviewId(o.id)}>
                <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={40} />
                <span className="grow shop-text">
                  <span className={`row-name t-${item.rarity}`}>{item.name}</span>
                  <span className="t-caption t-muted">
                    {SLOT_LABEL[item.slot]} · item level {item.itemLevel}
                    {blocker(o) && <span className="shop-blocked"> · {blocker(o)}</span>}
                  </span>
                </span>
                <Delta value={diff} />
              </button>
              {buyButton(o)}
            </li>
          );
        })}
      </ul>

      <h2 className="section-title">Supplies</h2>
      <ul className="item-list">
        {supplies.map((o) => {
          const look = SUPPLY_ICON[o.kind as keyof typeof SUPPLY_ICON];
          return (
            <li key={o.id} className={`shop-row ${o.left <= 0 ? 'sold' : ''}`}>
              <span className="shop-info">
                <span className={`shop-glyph ${look.tone}`}>
                  <Icon name={look.icon} size={22} />
                </span>
                <span className="grow shop-text">
                  <span className="row-name">{offerName(o)}</span>
                  <span className="t-caption t-muted">
                    {offerDesc(o)}
                    {o.left > 1 ? ` · ${o.left} left` : ''}
                    {blocker(o) && <span className="shop-blocked"> · {blocker(o)}</span>}
                  </span>
                </span>
              </span>
              {buyButton(o)}
            </li>
          );
        })}
      </ul>

      <h2 className="section-title">Upgrades</h2>
      <ul className="item-list">
        <li className="shop-row">
          <span className="shop-info">
            <span className="shop-glyph t-muted">
              <Icon name="bag" size={22} />
            </span>
            <span className="grow shop-text">
              <span className="row-name">Bigger bag</span>
              <span className="t-caption t-muted">
                {bagCost === null ? `Fully upgraded · ${cap} slots` : `${cap} → ${cap + BAG_STEP} slots, permanent`}
              </span>
            </span>
          </span>
          {bagCost !== null && (
            <Button size="sm" disabled={state.hero.gold < bagCost} onClick={() => act(buyBagUpgrade)}>
              <Price offer={{ price: bagCost, currency: 'gold' }} />
            </Button>
          )}
        </li>
      </ul>

      {preview && (
        <Sheet
          title={preview.item!.name}
          subtitle={`${RARITY_LABEL[preview.item!.rarity]} ${SLOT_LABEL[preview.item!.slot].toLowerCase()} · item level ${preview.item!.itemLevel} · score ${itemScore(preview.item!)}`}
          media={<Sprite src={preview.item!.sprite} label={preview.item!.name} rarity={preview.item!.rarity} size={56} />}
          accent={`var(--r-${preview.item!.rarity})`}
          onClose={() => setPreviewId(null)}
          actions={
            <>
              <Button onClick={() => setPreviewId(null)}>Close</Button>
              <Button
                variant="primary"
                disabled={!!cantBuy(state, preview)}
                onClick={() => {
                  buy(preview.id);
                  setPreviewId(null);
                }}
              >
                {cantBuy(state, preview) ?? (
                  <>
                    Buy for <Price offer={preview} />
                  </>
                )}
              </Button>
            </>
          }
        >
          <ItemStats item={preview.item!} compareTo={state.hero.equipped[preview.item!.slot]} />
        </Sheet>
      )}
    </div>
  );
};
