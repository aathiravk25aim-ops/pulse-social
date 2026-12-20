import { avatarEmoji, avatarHue } from '../lib/utils.js';

// Emoji avatar on a colourful gradient - unique per username.
export default function Avatar({ name, size = 40, ring }) {
  const h = avatarHue(name);
  return (
    <span
      className={`avatar ${ring ? 'ring' : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.55, background: `linear-gradient(135deg, hsl(${h} 90% 72%), hsl(${(h + 50) % 360} 85% 60%))` }}
      aria-hidden="true"
    >
      {avatarEmoji(name)}
    </span>
  );
}
