import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, AlertCircle } from "lucide-react";

const COLORS = {
  matched: "bg-green-500",
  missing_high: "bg-red-500",
  missing_medium: "bg-orange-400",
  missing_low: "bg-yellow-400",
};

function normalizePriority(skill) {
  if (!skill || typeof skill !== "object" || typeof skill.priority !== "string") return "";
  const p = skill.priority.trim().toLowerCase();
  return p === "high" || p === "medium" || p === "low" ? p : "";
}

export default function SkillBar({ skill, type = "matched", delay = 0 }) {
  const [width, setWidth] = useState(0);
  const label = typeof skill === "string" ? skill : (skill?.skill || "");
  const priority = type === "matched" ? "" : normalizePriority(skill);
  const effectiveType = type === "matched" ? "matched" : `missing_${priority || "medium"}`;

  useEffect(() => {
    const target =
      effectiveType === "matched"
        ? 100
        : effectiveType === "missing_high"
          ? 80
          : effectiveType === "missing_medium"
            ? 55
            : 35;
    const t = setTimeout(() => setWidth(target), delay);
    return () => clearTimeout(t);
  }, [effectiveType, delay]);

  const icon =
    effectiveType === "matched" ? (
      <CheckCircle2 className="h-3.5 w-3.5 text-green-500 flex-shrink-0" />
    ) : effectiveType === "missing_high" ? (
      <XCircle className="h-3.5 w-3.5 text-red-500 flex-shrink-0" />
    ) : effectiveType === "missing_low" ? (
      <AlertCircle className="h-3.5 w-3.5 text-yellow-400 flex-shrink-0" />
    ) : (
      <AlertCircle className="h-3.5 w-3.5 text-orange-400 flex-shrink-0" />
    );

  return (
    <div className="flex items-center gap-3 py-1.5">
      {icon}
      <span className="text-sm text-gray-700 w-32 truncate font-medium">{label}</span>
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${COLORS[effectiveType] || COLORS.missing_medium}`}
          style={{ width: `${width}%` }}
        />
      </div>
      {type !== "matched" && priority && (
        <span
          className={`text-xs px-2 py-0.5 rounded-full font-medium ${
            priority === "high"
              ? "bg-red-50 text-red-600"
              : priority === "medium"
                ? "bg-orange-50 text-orange-600"
                : "bg-yellow-50 text-yellow-600"
          }`}
        >
          {priority}
        </span>
      )}
    </div>
  );
}
