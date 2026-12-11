import React from "react";

export default function ScoreRing({ score = 0, size = 120 }) {
  const numeric = Number.isFinite(Number(score)) ? Number(score) : 0;
  const clamped = Math.max(0, Math.min(100, Math.round(numeric)));
  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  const color = clamped >= 75 ? "#22c55e" : clamped >= 50 ? "#f97316" : "#ef4444";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="rotate-[-90deg]"
      aria-label={`Match score ${clamped}%`}
    >
      <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1s ease" }}
      />
      <text
        x="50"
        y="54"
        textAnchor="middle"
        fill={color}
        fontSize="20"
        fontWeight="700"
        className="rotate-90 origin-center"
      >
        {clamped}%
      </text>
    </svg>
  );
}
