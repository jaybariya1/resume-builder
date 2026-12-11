import React from "react";

function computeSkillBreakdown(matchedSkills = [], missingSkills = []) {
  const matched = Array.isArray(matchedSkills) ? matchedSkills.filter(Boolean).length : 0;
  const missingList = Array.isArray(missingSkills) ? missingSkills.filter(Boolean) : [];

  let high = 0;
  let medium = 0;
  let low = 0;
  let unspecified = 0;

  for (const item of missingList) {
    const p =
      item && typeof item === "object" && typeof item.priority === "string"
        ? item.priority.trim().toLowerCase()
        : "";
    if (p === "high") high += 1;
    else if (p === "medium") medium += 1;
    else if (p === "low") low += 1;
    else unspecified += 1;
  }

  const missing = missingList.length;
  const total = matched + missing;

  return { matched, missing, high, medium, low, unspecified, total };
}

export default function SkillBreakdownChart({ matchedSkills = [], missingSkills = [] }) {
  const { matched, missing, high, medium, low, unspecified, total } = computeSkillBreakdown(
    matchedSkills,
    missingSkills
  );

  const hasPriorities = high > 0 || medium > 0 || low > 0;
  const pct = (count) => (total > 0 ? (count / total) * 100 : 0);

  const rows = [
    { key: "matched", label: "Matched", count: matched, dot: "bg-green-500" },
    ...(hasPriorities
      ? [
          { key: "high", label: "High priority gap", count: high, dot: "bg-red-500" },
          { key: "medium", label: "Medium priority gap", count: medium, dot: "bg-orange-400" },
          { key: "low", label: "Low priority gap", count: low, dot: "bg-yellow-400" },
          ...(unspecified > 0
            ? [{ key: "unspecified", label: "Other gaps", count: unspecified, dot: "bg-gray-400" }]
            : []),
        ]
      : [{ key: "missing", label: "Missing skills", count: missing, dot: "bg-red-400" }]),
  ];

  return (
    <div
      data-testid="skill-breakdown-chart"
      className="w-full min-w-[210px] max-w-[240px] bg-white rounded-xl border border-orange-100 p-4 shadow-sm"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-gray-800">Skill Breakdown</span>
        <span className="text-xs font-medium text-gray-500">
          {total > 0 ? `${matched} / ${total}` : "No data"}
        </span>
      </div>

      {/* Honest proportional stacked bar derived strictly from actual skill counts */}
      <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden flex mb-3">
        {total > 0 && (
          <>
            {matched > 0 && (
              <div
                data-segment="matched"
                className="h-full bg-green-500"
                style={{ width: `${pct(matched)}%` }}
              />
            )}
            {high > 0 && (
              <div
                data-segment="high"
                className="h-full bg-red-500"
                style={{ width: `${pct(high)}%` }}
              />
            )}
            {medium > 0 && (
              <div
                data-segment="medium"
                className="h-full bg-orange-400"
                style={{ width: `${pct(medium)}%` }}
              />
            )}
            {low > 0 && (
              <div
                data-segment="low"
                className="h-full bg-yellow-400"
                style={{ width: `${pct(low)}%` }}
              />
            )}
            {unspecified > 0 && (
              <div
                data-segment="unspecified"
                className="h-full bg-red-400"
                style={{ width: `${pct(unspecified)}%` }}
              />
            )}
          </>
        )}
      </div>

      <div className="space-y-1.5">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-gray-600">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${row.dot}`} />
              {row.label}
            </span>
            <span className="font-semibold text-gray-800" data-count-for={row.key}>
              {row.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
