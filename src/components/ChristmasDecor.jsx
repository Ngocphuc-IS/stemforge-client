import { useId } from "react";

export function ChristmasLights({ className = "" }) {
  const colors = ["#f7d58b", "#d86658", "#a9c8ad", "#f7d58b"];
  return (
    <svg viewBox="0 0 1440 36" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      <path d="M-20 0Q90 26 200 7T420 7T640 7T860 7T1080 7T1300 7T1520 7" fill="none" stroke="#5c735d" strokeWidth="1.5" />
      {Array.from({ length: 36 }, (_, i) => {
        const x = 18 + i * 40;
        const y = 7 + Math.sin(i * 0.6) * 4;
        return <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0 0v7" stroke="#516653" strokeWidth="1.5" />
          <ellipse cy="15" rx="5" ry="7" fill={colors[i % 4]} className="christmas-bulb" />
          <path d="M-3 8h6" stroke="#5b6657" strokeWidth="3" />
        </g>;
      })}
    </svg>
  );
}

export function SantaHat() {
  return (
    <svg viewBox="0 0 38 28" className="christmas-logo-hat" aria-hidden="true" focusable="false">
      <path d="M5 21C8 12 10 3 21 4c7 1 10 7 12 12l-7 1c0-6-3-8-6-7l4 11Z" fill="#b8393e" />
      <path d="M5 20q10-3 20 0l1 6q-11-2-23 1Z" fill="#fff8e9" stroke="#e3d6c1" />
      <circle cx="32" cy="17" r="5" fill="#fff8e9" stroke="#e3d6c1" />
    </svg>
  );
}

export function HollySprig({ className = "" }) {
  return (
    <svg viewBox="0 0 58 32" className={className} aria-hidden="true" focusable="false">
      <path d="M28 24 11 5l-1 9-8-1 6 7-3 7 11-1 4 5Z" fill="#386c50" />
      <path d="M28 24 45 2l1 9 9-1-6 8 4 7-11-1-6 7Z" fill="#648865" />
      <path d="m12 15 15 10 17-12" stroke="#afbc8a" fill="none" />
      <circle cx="25" cy="24" r="4" fill="#b8393e" /><circle cx="32" cy="24" r="4" fill="#d15b53" /><circle cx="29" cy="29" r="3" fill="#a22f35" />
    </svg>
  );
}

export function ChristmasMusicArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 360 300" className="christmas-music-art" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-tree`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#6d9c75" /><stop offset="1" stopColor="#235447" /></linearGradient>
        <linearGradient id={`${id}-record`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#263e35" /><stop offset="1" stopColor="#0c211e" /></linearGradient>
      </defs>
      <ellipse cx="193" cy="280" rx="147" ry="9" fill="#071f1c" opacity=".35" />
      <g transform="rotate(-13 96 182)">
        <rect x="10" y="95" width="164" height="164" rx="7" fill="#b74742" />
        <rect x="19" y="104" width="146" height="146" rx="3" fill="none" stroke="#e6b981" opacity=".6" />
        <circle cx="105" cy="179" r="77" fill={`url(#${id}-record)`} />
        {[35, 43, 51, 59, 67].map(radius => <circle key={radius} cx="105" cy="179" r={radius} fill="none" stroke="#638372" strokeWidth=".7" opacity=".5" />)}
        <path d="M64 126q47-32 83 20" fill="none" stroke="#a7b591" strokeWidth="14" opacity=".09" />
        <circle cx="105" cy="179" r="25" fill="#e9c98c" /><circle cx="105" cy="179" r="4" fill="#173c32" />
        <path d="M97 173v-10l15-3v10m-15 3c0 5-8 5-8 1 0-3 5-5 8-3m15-1c0 5-8 5-8 1 0-3 5-5 8-3" fill="none" stroke="#99443d" strokeWidth="2" />
      </g>
      <path d="M218 225h24v43h-24Z" fill="#bc8959" />
      <path d="m231 43-45 75h23l-55 76h29l-54 64h204l-57-64h28l-55-76h24Z" fill={`url(#${id}-tree)`} stroke="#91b58a" strokeWidth="1" />
      <path d="m231 43 1 205M188 117l42 18 39-17m-107 75 70 26 65-25" stroke="#193f35" strokeWidth="2" opacity=".45" fill="none" />
      <path d="M214 84q32 27 48 21m-64 39q30 26 85 24m-105 43q48 32 127 18" fill="none" stroke="#eed094" strokeWidth="2" />
      {[[215, 87], [241, 105], [200, 146], [233, 164], [278, 170], [181, 214], [214, 230], [259, 236], [299, 231]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="#fff0b8" />)}
      {[[229, 116, "#c34b48"], [210, 177, "#e4bb75"], [255, 190, "#c34b48"], [231, 238, "#fff3d4"], [172, 239, "#d88960"], [275, 133, "#e4bb75"]].map(([x, y, fill], i) => <g key={i}><path d={`M${x} ${y - 11}v6`} stroke="#e4bb75" /><circle cx={x} cy={y} r="7" fill={fill} /><circle cx={x - 2} cy={y - 2} r="1.5" fill="#fff8e9" opacity=".65" /></g>)}
      <path d="m231 16 5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1Z" fill="#f6d58d" />
      <g>
        <rect x="67" y="230" width="78" height="46" rx="3" fill="#c65049" /><path d="M99 230h12v46H99Z" fill="#f1d59a" /><path d="M67 246h78v8H67Z" fill="#f1d59a" />
        <path d="M105 231c-27-3-24-21-11-16 8 3 11 16 11 16Zm0 0c27-3 24-21 11-16-8 3-11 16-11 16Z" fill="none" stroke="#f1d59a" strokeWidth="4" />
        <rect x="254" y="245" width="70" height="33" rx="3" fill="#d4b37b" /><path d="M281 245h12v33h-12Z" fill="#b84443" /><path d="M254 257h70v6h-70Z" fill="#b84443" />
      </g>
      {[[42, 47, 7], [131, 53, 5], [305, 77, 8], [325, 195, 5], [70, 79, 3]].map(([x, y, size], i) => <path key={i} d={`M${x - size} ${y}h${size * 2}m${-size} ${-size}v${size * 2}`} fill="none" stroke="#f3d59a" strokeWidth="1.5" />)}
      <g fill="#e7bd78" opacity=".9">{[10, 20, 13, 28, 17, 33, 20, 12].map((height, i) => <rect key={i} x={163 + i * 7} y={284 - height / 2} width="3" height={height} rx="1.5" />)}</g>
    </svg>
  );
}
