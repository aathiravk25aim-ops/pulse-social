// Relative time like "5m", "3h", "2d" - falls back to a short date.
export function timeAgo(date) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const ANIMALS = ['🦊', '🐼', '🐨', '🦁', '🐯', '🐸', '🐙', '🦄', '🐧', '🦉', '🐬', '🦋', '🐳', '🦩', '🐢', '🦔', '🐰', '🐻', '🦜', '🐝'];
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, 7);

// Every username gets a stable animal emoji and gradient colour.
export const avatarEmoji = (name = '?') => ANIMALS[hash(name) % ANIMALS.length];
export const avatarHue = (name = '?') => hash(name) % 360;

// Resize + compress an image file in the browser so uploads stay small and fast.
export function compressImage(file, maxSide = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'));
    if (file.size > 20 * 1024 * 1024) return reject(new Error('That image is over 20 MB. Choose a smaller one.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("We couldn't read that image. Try a JPG or PNG."));
    };
    img.src = url;
  });
}

// Emoji particles that pop out of an element (likes, new posts, welcome...).
export function burst(el, emojis = ['❤️', '✨', '💖'], count = 10) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.textContent = emojis[i % emojis.length];
    Object.assign(s.style, { position: 'fixed', left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px`, fontSize: `${14 + Math.random() * 14}px`, pointerEvents: 'none', zIndex: 200 });
    document.body.appendChild(s);
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const d = 50 + Math.random() * 70;
    s.animate(
      [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 40}px)) scale(1.1) rotate(${(Math.random() - 0.5) * 80}deg)`, opacity: 0 }],
      { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.3,1)' }
    ).onfinish = () => s.remove();
  }
}

export const EMOJIS = ['😀', '😂', '🥹', '😍', '🤩', '😎', '🥳', '😴', '🤔', '😭', '🙌', '👏', '🔥', '✨', '💖', '💯', '🎉', '🚀', '🌊', '🌅', '🏖️', '✈️', '🌴', '🍕', '☕', '🎶', '📸', '💻', '🌈', '🍀', '🐶', '🐱'];
