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
