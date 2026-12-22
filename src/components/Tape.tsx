/** Ролетка: лентата е начертана веднъж (1 cm = 34 px), кутията се движи по нея и я открива. */
const CM = 34, LONG = 76;
const DISPLAY = { fontFamily: "var(--font-display)", fontWeight: 800 } as const;

export function Tape() {
  const W = CM * LONG;
  return (
    <div className="tape" aria-hidden="true">
      <div className="tape-strip">
        <svg width={W} height={84} viewBox={`0 0 ${W} 84`}>
          <defs>
            <linearGradient id="t-y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c98f1d" /><stop offset="0.07" stopColor="#eab338" /><stop offset="0.36" stopColor="#f7cb57" /><stop offset="0.62" stopColor="#efba3e" /><stop offset="0.93" stopColor="#d79c27" /><stop offset="1" stopColor="#a87414" /></linearGradient>
            <pattern id="t-mm" width={CM} height="84" patternUnits="userSpaceOnUse">
              {Array.from({ length: 10 }, (_, i) => { const h = i === 0 ? 30 : i === 5 ? 21 : 13, x = i * (CM / 10) + 0.6; return <g key={i} stroke="#15181b" strokeWidth={i ? 0.9 : 1.4}><path d={`M${x} 0v${h}`} /><path d={`M${x} 84v-${i === 0 ? 22 : 9}`} /></g>; })}
            </pattern>
            <linearGradient id="t-m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8d969d" /><stop offset="0.5" stopColor="#dfe4e8" /><stop offset="1" stopColor="#838c93" /></linearGradient>
          </defs>
          <rect width={W} height="84" fill="url(#t-y)" /><rect width={W} height="84" fill="url(#t-mm)" />
          {Array.from({ length: LONG - 1 }, (_, i) => i + 1).map((n) => <text key={n} x={n * CM - 4} y="57" textAnchor="end" fontSize={n % 10 ? 27 : 34} fill={n % 10 ? "#15181b" : "#a3261a"} style={DISPLAY}>{n}</text>)}
          {/* стоманената кука в началото */}
          <rect x="0" y="0" width="13" height="84" fill="url(#t-m)" /><circle cx="6.5" cy="24" r="2.6" fill="#5b646b" /><circle cx="6.5" cy="60" r="2.6" fill="#5b646b" />
        </svg>
      </div>
      <div className="tape-hook" />
      <svg className="tape-case" width="188" height="176" viewBox="0 0 188 176">
        <defs>
          <linearGradient id="c-b" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stopColor="#3a4046" /><stop offset="0.35" stopColor="#1d2125" /><stop offset="1" stopColor="#0d0f11" /></linearGradient>
          <linearGradient id="c-s" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#eef1f3" /><stop offset="0.4" stopColor="#aab3ba" /><stop offset="0.6" stopColor="#cdd3d8" /><stop offset="1" stopColor="#7c868e" /></linearGradient>
        </defs>
        <path d="M34 6h88c36 0 60 28 60 62v82c0 12-8 20-20 20H18c-9 0-14-5-14-13V44C4 22 14 6 34 6Z" fill="url(#c-b)" />
        <path d="M36 11h85c33 0 56 26 56 57" fill="none" stroke="#6b757d" strokeWidth="1.6" opacity="0.8" />
        <path d="M150 104c14 0 27-3 32-7v48c-5-4-18-7-32-7Z" fill="#0a0c0e" /><path d="M50 0h34c5 0 8 3 8 7H42c0-4 3-7 8-7Z" fill="#0a0c0e" />
        <circle cx="88" cy="84" r="58" fill="url(#c-s)" /><circle cx="88" cy="84" r="52" fill="none" stroke="#5d676f" strokeWidth="1" opacity="0.6" />
        <text x="88" y="97" textAnchor="middle" fontSize="39" fill="#15181b" style={DISPLAY}>FRAMA</text>
        {[[20, 24], [164, 156]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="4" fill="#59626a" /><path d={`M${x - 2.6} ${y - 1.6}l5.2 3.2`} stroke="#15181b" strokeWidth="1.2" /></g>)}
      </svg>
    </div>
  );
}
