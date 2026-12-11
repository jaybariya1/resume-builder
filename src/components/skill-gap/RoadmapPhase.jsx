import React from "react";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from "motion/react";
import { BookOpen, Code2, Star, Clock, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";

const TYPE_ICONS = {
  course: <BookOpen className="h-4 w-4 text-blue-500" />,
  project: <Code2 className="h-4 w-4 text-purple-500" />,
  default: <Star className="h-4 w-4 text-orange-500" />,
};

const PHASE_COLORS = [
  "border-blue-200 bg-blue-50",
  "border-orange-200 bg-orange-50",
  "border-purple-200 bg-purple-50",
];

export default function RoadmapPhase({ phase = {}, isOpen = false, onToggle }) {
  const phaseNum = phase.phase ?? 1;
  const items = Array.isArray(phase.items) ? phase.items : [];

  return (
    <div className={`border-2 rounded-xl overflow-hidden ${PHASE_COLORS[phaseNum - 1] || PHASE_COLORS[0]}`}>
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 text-left hover:opacity-80 transition-opacity"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center font-bold text-gray-700 text-sm">
            {phaseNum}
          </div>
          <span className="font-semibold text-gray-800">{phase.title || `Phase ${phaseNum}`}</span>
          <span className="text-xs text-gray-500 bg-white px-2 py-0.5 rounded-full">
            {items.length} {items.length === 1 ? "task" : "tasks"}
          </span>
        </div>
        {isOpen ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-2">
              {items.length === 0 ? (
                <p className="text-xs text-gray-500 bg-white rounded-lg p-3">No tasks listed for this phase.</p>
              ) : (
                items.map((item, i) => (
                  <div key={i} className="flex items-start gap-3 bg-white rounded-lg p-3 shadow-sm">
                    <div className="mt-0.5 flex-shrink-0">{TYPE_ICONS[item?.type] || TYPE_ICONS.default}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800">{item?.action || ""}</p>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        {item?.time && (
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {item.time}
                          </span>
                        )}
                        {item?.resource && (
                          <span className="text-xs text-blue-500 flex items-center gap-1">
                            <ExternalLink className="h-3 w-3" />
                            {item.resource}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
