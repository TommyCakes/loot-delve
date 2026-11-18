import { chooseRoom } from '../game/engine';
import { ROOMS, ROOM_CHOICE_SECONDS, defaultRoom } from '../game/rooms';
import type { GameState } from '../game/types';
import { Sprite } from './Sprite';

interface Props {
  state: GameState;
  act: (fn: (s: GameState) => void) => void;
}

/** Three doors shown after a boss. Auto-picks the safe one when the timer runs out. */
export const RoomChoice = ({ state, act }: Props) => {
  const options = state.pendingRooms;
  if (!options) return null;
  const auto = defaultRoom(options);
  const left = Math.max(0, state.roomTimer);

  return (
    <section className="card room-choice" aria-label="Choose a room">
      <div className="row-between">
        <strong>Floor {state.floor}: choose a room</strong>
        <small className="muted">{Math.ceil(left)}s</small>
      </div>
      <div className="room-timer">
        <div style={{ width: `${(left / ROOM_CHOICE_SECONDS) * 100}%` }} />
      </div>
      <div className="room-list">
        {options.map((id) => {
          const room = ROOMS[id];
          return (
            <button
              key={id}
              className={`room ${room.risky ? 'risky' : ''}`}
              onClick={() => act((s) => chooseRoom(s, id))}
            >
              <Sprite src={room.sprite} label={room.name} size={52} rarity={room.risky ? 'legendary' : undefined} />
              <span className="grow">
                <span className="room-name">
                  {room.name}
                  {room.risky && <span className="risk-tag">Risky</span>}
                  {id === auto && <span className="auto-tag">Auto</span>}
                </span>
                <small className="room-desc">{room.desc}</small>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
