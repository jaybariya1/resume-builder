import React, { useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from "motion/react";
import {
  Briefcase, RefreshCw, CheckCircle2, XCircle, AlertCircle,
  Sparkles, Star, BarChart3, Target, Map, Lightbulb, Zap,
} from "lucide-react";
import ScoreRing from "./ScoreRing";
import SkillBar from "./SkillBar";
import SkillBreakdownChart from "./SkillBreakdownChart";
import RoadmapPhase from "./RoadmapPhase";

function skillText(item) {
  if (typeof item === "string") return item;
  if (item && typeof item === "object" && typeof item.skill === "string") return item.skill;
  return "";
}

export default function ResultsView({ result = {}, showHeader = false, onReset }) {
  const [openPhase, setOpenPhase] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");

  const safeResult = result && typeof result === "object" ? result : {};
  const matched = Array.isArray(safeResult.matched_skills) ? safeResult.matched_skills : [];
  const missing = Array.isArray(safeResult.missing_skills) ? safeResult.missing_skills : [];
  const strengths = Array.isArray(safeResult.strengths) ? safeResult.strengths : [];
  const weaknesses = Array.isArray(safeResult.weaknesses) ? safeResult.weaknesses : [];
  const requiredSkills = Array.isArray(safeResult.jd_required_skills) ? safeResult.jd_required_skills : [];
  const roadmap = Array.isArray(safeResult.roadmap) ? safeResult.roadmap : [];
  const resumeTips = Array.isArray(safeResult.resume_tips) ? safeResult.resume_tips : [];

  const matchedLower = new Set(matched.map((m) => skillText(m).toLowerCase()).filter(Boolean));

  const tabs = [
    { id: "overview", label: "Overview", icon: <BarChart3 className="h-4 w-4" /> },
    { id: "skills", label: "Skills", icon: <Target className="h-4 w-4" /> },
    { id: "roadmap", label: "Roadmap", icon: <Map className="h-4 w-4" /> },
    { id: "tips", label: "AI Tips", icon: <Lightbulb className="h-4 w-4" /> },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto">
      {showHeader && (
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Analysis Results</h2>
            {safeResult.job_title && (
              <p className="text-gray-500 mt-1">
                <Briefcase className="h-4 w-4 inline mr-1.5 text-orange-500" />
                {safeResult.job_title}
              </p>
            )}
          </div>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-orange-500 transition-colors border border-gray-200 rounded-lg px-3 py-2"
            >
              <RefreshCw className="h-4 w-4" /> New Analysis
            </button>
          )}
        </div>
      )}

      {/* Score Hero */}
      <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 mb-6 border border-orange-100">
        <div className="flex flex-col sm:flex-row items-center gap-8">
          <div className="flex flex-col items-center">
            <ScoreRing score={safeResult.match_score || 0} size={140} />
            <p className="text-sm font-medium text-gray-600 mt-2">Match Score</p>
          </div>
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <span className="text-sm text-gray-700">
                <strong className="text-green-600">{matched.length} skills</strong> matched with job requirements
              </span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-400" />
              <span className="text-sm text-gray-700">
                <strong className="text-red-500">{missing.length} skills</strong> need to be developed
              </span>
            </div>
            {strengths.length > 0 && (
              <div className="flex items-start gap-2">
                <Star className="h-5 w-5 text-orange-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700">{strengths[0]}</span>
              </div>
            )}
            {safeResult.overall_assessment && (
              <p className="text-sm text-gray-600 bg-white rounded-lg p-3 border border-orange-100">
                {safeResult.overall_assessment}
              </p>
            )}
          </div>
          <div className="w-full sm:w-auto flex justify-center">
            <SkillBreakdownChart matchedSkills={matched} missingSkills={missing} />
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === t.id ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t.icon} <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === "overview" && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                Your Strengths
              </h3>
              {strengths.length === 0 ? (
                <p className="text-sm text-gray-400">No strengths recorded for this analysis.</p>
              ) : (
                <ul className="space-y-2">
                  {strengths.map((s, i) => (
                    <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-orange-500" />
                Areas to Improve
              </h3>
              {weaknesses.length === 0 ? (
                <p className="text-sm text-gray-400">No improvement areas recorded.</p>
              ) : (
                <ul className="space-y-2">
                  {weaknesses.map((s, i) => (
                    <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                      <span className="text-orange-400 mt-0.5">→</span>
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5 md:col-span-2">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-500" />
                Required by Employer
              </h3>
              {requiredSkills.length === 0 ? (
                <p className="text-sm text-gray-400">No employer requirements extracted.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {requiredSkills.map((s, i) => {
                    const label = skillText(s);
                    const isMatched = matchedLower.has(label.toLowerCase());
                    return (
                      <span
                        key={i}
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          isMatched
                            ? "bg-green-50 text-green-700 border border-green-200"
                            : "bg-red-50 text-red-600 border border-red-200"
                        }`}
                      >
                        {isMatched ? "✓ " : "✗ "}
                        {label}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === "skills" && (
          <motion.div
            key="skills"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-green-700">
                <CheckCircle2 className="h-5 w-5" />
                Matched Skills
                <span className="ml-auto text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded-full">
                  {matched.length}
                </span>
              </h3>
              {matched.length === 0 ? (
                <p className="text-sm text-gray-400">No matched skills found.</p>
              ) : (
                <div className="space-y-1">
                  {matched.map((s, i) => (
                    <SkillBar key={i} skill={s} type="matched" delay={i * 80} />
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-red-600">
                <XCircle className="h-5 w-5" />
                Skills to Learn
                <span className="ml-auto text-xs bg-red-50 text-red-500 px-2 py-0.5 rounded-full">
                  {missing.length}
                </span>
              </h3>
              {missing.length === 0 ? (
                <p className="text-sm text-gray-400">No missing skills identified.</p>
              ) : (
                <div className="space-y-1">
                  {missing.map((s, i) => (
                    <SkillBar
                      key={i}
                      skill={s}
                      type={`missing_${(typeof s === "object" && s?.priority) || "medium"}`}
                      delay={i * 80}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === "roadmap" && (
          <motion.div
            key="roadmap"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 mb-4">
              <Zap className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-800">Personalized Learning Roadmap</p>
                <p className="text-xs text-amber-600 mt-0.5">
                  Follow this plan to bridge your skill gap and become job-ready
                </p>
              </div>
            </div>
            {roadmap.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center text-sm text-gray-400">
                No roadmap phases available for this analysis.
              </div>
            ) : (
              roadmap.map((phase, i) => (
                <RoadmapPhase
                  key={i}
                  phase={phase}
                  isOpen={openPhase === i}
                  onToggle={() => setOpenPhase(openPhase === i ? -1 : i)}
                />
              ))
            )}
          </motion.div>
        )}

        {activeTab === "tips" && (
          <motion.div key="tips" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h3 className="font-semibold text-gray-900 mb-5 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-orange-500" />
                SkillSync AI Resume Tips
              </h3>
              {resumeTips.length === 0 ? (
                <p className="text-sm text-gray-400">No resume tips available for this analysis.</p>
              ) : (
                <div className="space-y-3">
                  {resumeTips.map((tip, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-orange-50 rounded-xl border border-orange-100">
                      <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <p className="text-sm text-gray-700">{tip}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
