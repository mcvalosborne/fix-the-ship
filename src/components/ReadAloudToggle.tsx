import { stop } from '../audio/player.ts';
import { setReadAloud, useReadAloudSetting } from '../audio/settings.ts';

/** On/off switch for reading every scene aloud. Remembered on this device. */
export function ReadAloudToggle() {
  const on = useReadAloudSetting();
  return (
    <button
      type="button"
      className={`read-aloud-toggle ${on ? 'on' : ''}`}
      aria-pressed={on}
      onClick={() => {
        if (on) stop();
        setReadAloud(!on);
      }}
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span> Read aloud: {on ? 'On' : 'Off'}
    </button>
  );
}
