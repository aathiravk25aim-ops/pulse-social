// Decorative hero illustration: sun, drifting clouds, paper plane and layered waves.
export default function Scene() {
  return (
    <svg className="scene" viewBox="0 0 640 360" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="sunG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="1" stopColor="#ff7a59" /></linearGradient>
        <linearGradient id="w1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3be0d0" /><stop offset="1" stopColor="#1b8fd6" /></linearGradient>
        <linearGradient id="w2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b5bff" /><stop offset="1" stopColor="#1a2a8f" /></linearGradient>
      </defs>
      <circle className="sun" cx="470" cy="150" r="70" fill="url(#sunG)" />
      <g className="cloud c1" fill="#fff" opacity=".9"><ellipse cx="120" cy="90" rx="50" ry="20" /><ellipse cx="150" cy="78" rx="34" ry="22" /><ellipse cx="92" cy="80" rx="26" ry="16" /></g>
      <g className="cloud c2" fill="#fff" opacity=".7"><ellipse cx="400" cy="50" rx="40" ry="14" /><ellipse cx="425" cy="42" rx="26" ry="16" /></g>
      <g className="plane"><path d="M0 0l46 14-46 14 10-14z" fill="#fff" /><path d="M10 14h36l-28 6z" fill="#cfe3ff" /></g>
      <path className="wave w-a" d="M-40 250q80-40 160 0t160 0 160 0 160 0 160 0 160 0v120H-40z" fill="url(#w1)" />
      <path className="wave w-b" d="M-40 290q80-36 160 0t160 0 160 0 160 0 160 0 160 0v80H-40z" fill="url(#w2)" opacity=".92" />
    </svg>
  );
}
