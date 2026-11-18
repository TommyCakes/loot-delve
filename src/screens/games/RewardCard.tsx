import type { Payout } from '../../game/arcade';
import { BOOSTS } from '../../game/minigames';
import { getPet } from '../../game/pets';
import { Fling, type FlingItem } from '../../ui/fx';
import { useCountUp } from '../../ui/useCountUp';
import { Icon } from '../../ui/Icon';
import { Button } from '../../ui/primitives';
import { Sprite } from '../../ui/Sprite';

interface Props {
  payout: Payout;
  /** true for a loss (bust, cave-in, jam): no fanfare */
  lost?: boolean;
  onDone: () => void;
}

const CountRow = ({ value, icon, tone, label }: { value: number; icon: 'coin' | 'gem' | 'shard'; tone: string; label: string }) => {
  const shown = useCountUp(value, 900);
  return (
    <li className={`reward-row currency ${tone}`}>
      <Icon name={icon} size={18} />
      <span className="reward-num">+{shown.toLocaleString()}</span>
      <span className="t-muted reward-unit">{label}</span>
    </li>
  );
};

export const RewardCard = ({ payout, lost, onDone }: Props) => {
  const flings: FlingItem[] = [];
  if (payout.gold > 0) flings.push({ icon: 'coin', tone: 'gold', label: 'gold' });
  if (payout.gems > 0) flings.push({ icon: 'gem', tone: 'gem', label: 'gems' });
  if (payout.fragments > 0) flings.push({ icon: 'shard', tone: 'fragment', label: 'fragments' });
  const pet = payout.eggPetId ? getPet(payout.eggPetId) : undefined;
  const nothing = !payout.gold && !payout.gems && !payout.fragments && payout.items.length === 0 && !pet;

  return (
    <section className={`card reward-card ${lost ? 'lost' : 'won'}`} aria-live="polite">
      {!lost && <Fling items={flings} />}
      <h2 className="reward-headline">{payout.headline}</h2>
      {!nothing && (
        <ul className="reward-list">
          {payout.gold > 0 && <CountRow value={payout.gold} icon="coin" tone="t-gold" label="gold" />}
          {payout.gems > 0 && <CountRow value={payout.gems} icon="gem" tone="t-gem" label="gems" />}
          {payout.fragments > 0 && <CountRow value={payout.fragments} icon="shard" tone="t-fragment" label={payout.fragments === 1 ? "fragment" : "fragments"} />}
          {payout.items.map((item) => (
            <li key={item.id} className="reward-row reward-item">
              <Sprite src={item.sprite} label={item.name} rarity={item.rarity} size={36} />
              <span className={`t-title t-${item.rarity}`}>{item.name}</span>
            </li>
          ))}
          {pet && (
            <li className="reward-row reward-item">
              <Sprite src={pet.sprite} label={pet.name} rarity={pet.rarity} size={36} />
              <span className={`t-title t-${pet.rarity}`}>{pet.name}</span>
            </li>
          )}
          {payout.boost && (
            <li className="reward-row">
              <span className="t-title">{BOOSTS[payout.boost].name}</span>
              <span className="t-caption t-muted">{BOOSTS[payout.boost].desc} for 10 minutes</span>
            </li>
          )}
        </ul>
      )}
      <Button variant="primary" onClick={onDone}>
        {lost ? 'Back to games' : 'Collect'}
      </Button>
    </section>
  );
};
