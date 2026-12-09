import { useId } from "react";

const bulbColors = ["#ffe0a0", "#ff9374", "#bbe2a2", "#ffcb76"];
const keys = Array.from({ length: 37 }, (_, index) => index);

function Garland() {
  const glow = useId();
  return (
    <svg className="garland" viewBox="0 0 1200 70" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id={glow}>
          <stop stopColor="#ffebad" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffc26d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g>{keys.slice(0, 35).map(index => (
        <g key={index} transform={'translate(' + index * 35 + ' 11) rotate(' + (index % 2 ? 18 : -14) + ')'}>
          <path className="leaf" d="M-10-2Q2 9 26 4Q8 17-10-2Z" />
          <path className="leaf alt" d="M0 1Q7 14 22 22Q7 22 0 1Z" />
          <path className="leaf" d="M8 4Q19 2 34 0Q24 11 8 4Z" />
          {index % 3 === 0 && <><circle className="berry" cx="13" cy="8" r="3" /><circle className="berry" cx="18" cy="5" r="2.7" /></>}
        </g>
      ))}</g>
      <path className="wire" d="M0 12Q100 60 200 12Q300 60 400 12Q500 60 600 12Q700 60 800 12Q900 60 1000 12Q1100 60 1200 12" />
      <g>{keys.map(index => {
        const x = 18 + index * 32.3;
        const curve = (x % 200) / 200;
        const y = 25 + 96 * curve * (1 - curve);
        return (
          <g key={index} transform={'translate(' + x + ' ' + y + ')'} style={{ "--tempo": (1.8 + index % 5 * .43) + "s", "--lag": (-index * .19) + "s" }}>
            <path d="M0-13v8" stroke="#3c3124" /><circle className="light-halo" r="15" fill={"url(#" + glow + ")"} />
            <ellipse className="bulb" rx="4.8" ry="6.2" fill={bulbColors[index % bulbColors.length]} />
            <path d="M-2.7-6h5.4" stroke="#483826" strokeWidth="3" /><circle cx="-1.1" cy="-1.7" r="1.15" fill="#fffce4" />
          </g>
        );
      })}</g>
    </svg>
  );
}

export function SeasonalSnow() {
  return <div className="seasonal-snow" aria-hidden="true">{Array.from({ length: 48 }, (_, index) => (
    <span key={index} style={{ "--x": (index * 37 % 101) + "%", "--size": (5 + index % 4 * 2) + "px",
      "--speed": (10 + index % 11) + "s", "--delay": (-index * 1.37) + "s",
      "--sway": (index % 2 ? 44 : -34) + "px", "--frost": .56 + index % 4 * .08 }}>
      {index % 4 === 0 ? "\u2744" : "\u2022"}
    </span>
  ))}</div>;
}

export default function StudioSeasonalDecor({ place = "header" }) {
  return <div className="studio-seasonal-decor" data-place={place} aria-hidden="true"><Garland /></div>;
}
