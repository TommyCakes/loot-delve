import { chooseRoom } from '../game/engine';
import { ROOMS, ROOM_CHOICE_SECONDS, defaultRoom } from '../game/rooms';
import type { GameState } from '../game/types';
import { Tag } from '../ui/primitives';
import { Sprite } from '../ui/Sprite';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

/** Three rooms offered after a boss. Auto-picks the safe one when the timer runs out. */
export const RoomChoice = ({ state, act }: Props) => {
  const options = state.pendingRooms;
  if (!options) return null;
  const auto = defaultRoom(options);
  const left = Math.max(0, state.roomTimer);

  return (
    <section className="card card-act room-choice" aria-labelledby="room-choice-title">
      <div className="row-between">
        <h2 id="room-choice-title" className="t-title">
          Choose a room for floor {state.floor}
        </h2>
        <span className="t-caption t-muted" aria-label={`${Math.ceil(left)} seconds left`}>
          {Math.ceil(left)}s
        </span>
      </div>
      <div className="room-timer" aria-hidden>
        <div style={{ width: `${(left / ROOM_CHOICE_SECONDS) * 100}%` }} />
      </div>
      <div className="room-list">
        {options.map((id) => {
          const room = ROOMS[id];
          return (
            <button
              key={id}
              type="button"
              className={`room ${room.risky ? 'risky' : ''}`}
              onClick={() => act((s) => chooseRoom(s, id))}
            >
              <Sprite src={room.sprite} label={room.name} size={52} rarity={room.risky ? 'legendary' : undefined} />
              <span className="grow">
                <span className="room-name">
                  {room.name}
                  {room.risky && <Tag tone="risk">Risky</Tag>}
                  {id === auto && <Tag tone="auto">Auto</Tag>}
                </span>
                <span className="room-desc t-caption">{room.desc}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
