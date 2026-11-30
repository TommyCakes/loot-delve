import type { CloudCopy } from '../online/cloudSave';
import { TIERS } from '../game/tiers';
import type { GameState } from '../game/types';
import { Button } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';

interface Props {
  cloud: CloudCopy;
  local: GameState;
  onKeep: (keep: 'cloud' | 'device') => void;
}

const ago = (ms: number) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
};

const Summary = ({ title, s, at }: { title: string; s: GameState; at?: number }) => (
  <div className="cloud-copy">
    <h3 className="cloud-copy-title">{title}</h3>
    <p>
      Level {s.hero.level} · {TIERS[Math.min(s.tier ?? 0, TIERS.length - 1)].name} floor {s.maxFloor}
    </p>
    <p className="t-caption t-muted">
      {Math.floor(s.hero.gold).toLocaleString()} gold · {s.hero.gems.toLocaleString()} gems
      {at ? ` · saved ${ago(at)}` : ''}
    </p>
  </div>
);

/** Two devices both have progress: the player picks one; the other is kept as a local backup. */
export const CloudChoice = ({ cloud, local, onKeep }: Props) => (
  <Sheet
    title="Which save do you want?"
    subtitle="Your cloud save was changed on another device. Pick one to keep playing; the other is kept as a backup on this device."
    onClose={() => onKeep('device')}
    actions={
      <>
        <Button onClick={() => onKeep('device')}>Keep this device's</Button>
        <Button variant="primary" onClick={() => onKeep('cloud')}>
          Load the cloud save
        </Button>
      </>
    }
  >
    <div className="cloud-copies">
      <Summary title="Cloud save" s={cloud.state} at={cloud.savedAt} />
      <Summary title="This device" s={local} at={local.savedAt} />
    </div>
  </Sheet>
);
