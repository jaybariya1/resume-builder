import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft, RefreshCw, Briefcase, CheckCircle2, XCircle,
  AlertCircle, Sparkles, BookOpen, Code2, Star, Clock,
  ExternalLink, ChevronDown, ChevronUp, BarChart3, Target,
  Map, Lightbulb, Zap, Trash2,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";

// ─── Shared visual components (mirrored from SkillGapAnalyzer) ────────────────

function ScoreRing({ score, size = 120 }) {
  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 75 ? "#22c55e" : score >= 50 ? "#f97316" : "#ef4444";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="rotate-[-90deg]">
      <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
      <circle
        cx="50" cy="50" r={r} fill="none"
        stroke={color} strokeWidth="10"
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1s ease" }}
      />
      <text
        x="50" y="54" textAnchor="middle"
        fill={color} fontSize="20" fontWeight="700"
        className="rotate-90 origin-center"
      >
        {score}%
      </text>
    </svg>
  );
}

function SkillBar({ skill, type, delay = 0 }) {
  const [width, setWidth] = useState(0);
  const colors = {
    matched: "bg-green-500",
    missing_high: "bg-red-500",
    missing_medium: "bg-orange-400",
    missing_low: "bg-yellow-400",
  };
  const icons = {
    matched: <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />,
    missing_high: <XCircle className="h-3.5 w-3.5 text-red-500" />,
    missing_medium: <AlertCircle className="h-3.5 w-3.5 text-orange-400" />,
    missing_low: <AlertCircle className="h-3.5 w-3.5 text-yellow-400" />,
  };

  useEffect(() => {
    const t = setTimeout(
      () => setWidth(type === "matched" ? 100 : type === "missing_high" ? 80 : type === "missing_medium" ? 55 : 35),
      delay
    );
    return () => clearTimeout(t);
  }, [type, delay]);

  const colorKey = type === "matched" ? "matched" : `missing_${skill.priority || "medium"}`;
  return (
    <div className="flex items-center gap-3 py-1.5">
      {icons[colorKey] || icons["missing_medium"]}
      <span className="text-sm text-gray-700 w-32 truncate font-medium">
        {typeof skill === "string" ? skill : skill.skill}
      </span>
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${colors[colorKey] || colors["missing_medium"]}`}
          style={{ width: `${width}%` }}
        />
      </div>
      {type !== "matched" && skill.priority && (
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
          skill.priority === "high" ? "bg-red-50 text-red-600" :
          skill.priority === "medium" ? "bg-orange-50 text-orange-600" : "bg-yellow-50 text-yellow-600"
        }`}>{skill.priority}</span>
      )}
    </div>
  );
}

function RadarChart({ matched, total }) {
  const pct = total > 0 ? Math.round((matched / total) * 100) : 0;
  const axes = ["Technical", "Tools", "Soft Skills", "Domain", "Leadership", "Communication"];
  const cx = 120, cy = 120, r = 80;
  const points = axes.map((_, i) => {
    const angle = (i / axes.length) * 2 * Math.PI - Math.PI / 2;
    const val = Math.max(0.2, Math.min(1, pct / 100 + Math.sin(i * 1.7) * 0.2));
    return { x: cx + r * val * Math.cos(angle), y: cy + r * val * Math.sin(angle), label: axes[i] };
  });
  const gridPoly = (scale) =>
    axes.map((_, i) => {
      const angle = (i / axes.length) * 2 * Math.PI - Math.PI / 2;
      return `${cx + r * scale * Math.cos(angle)},${cy + r * scale * Math.sin(angle)}`;
    }).join(" ");
  return (
    <svg viewBox="0 0 240 240" className="w-full max-w-[220px]">
      {[0.25, 0.5, 0.75, 1].map(s => (
        <polygon key={s} points={gridPoly(s)} fill="none" stroke="#e5e7eb" strokeWidth="1" />
      ))}
      {axes.map((_, i) => {
        const angle = (i / axes.length) * 2 * Math.PI - Math.PI / 2;
        return <line key={i} x1={cx} y1={cy} x2={cx + r * Math.cos(angle)} y2={cy + r * Math.sin(angle)} stroke="#e5e7eb" strokeWidth="1" />;
      })}
      <polygon
        points={points.map(p => `${p.x},${p.y}`).join(" ")}
        fill="rgba(249,115,22,0.15)" stroke="#f97316" strokeWidth="2"
      />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3" fill="#f97316" />
          <text
            x={cx + (r + 16) * Math.cos((i / axes.length) * 2 * Math.PI - Math.PI / 2)}
            y={cy + (r + 16) * Math.sin((i / axes.length) * 2 * Math.PI - Math.PI / 2)}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="8" fill="#6b7280" fontFamily="inherit"
          >{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

function RoadmapPhase({ phase, isOpen, onToggle }) {
  const typeIcons = {
    course: <BookOpen className="h-4 w-4 text-blue-500" />,
    project: <Code2 className="h-4 w-4 text-purple-500" />,
    default: <Star className="h-4 w-4 text-orange-500" />,
  };
  const phaseColors = [
    "border-blue-200 bg-blue-50",
    "border-orange-200 bg-orange-50",
    "border-purple-200 bg-purple-50",
  ];
  return (
    <div className={`border-2 rounded-xl overflow-hidden ${phaseColors[phase.phase - 1] || phaseColors[0]}`}>
      <button onClick={onToggle} className="w-full flex items-center justify-between p-4 text-left hover:opacity-80 transition-opacity">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center font-bold text-gray-700 text-sm">
            {phase.phase}
          </div>
          <span className="font-semibold text-gray-800">{phase.title}</span>
          <span className="text-xs text-gray-500 bg-white px-2 py-0.5 rounded-full">{phase.items?.length || 0} tasks</span>
        </div>
        {isOpen ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
            transition={{ duration: 0.25 }} className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-2">
              {(phase.items || []).map((item, i) => (
                <div key={i} className="flex items-start gap-3 bg-white rounded-lg p-3 shadow-sm">
                  <div className="mt-0.5 flex-shrink-0">{typeIcons[item.type] || typeIcons.default}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">{item.action}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-500 flex items-center gap-1"><Clock className="h-3 w-3" />{item.time}</span>
                      {item.resource && (
                        <span className="text-xs text-blue-500 flex items-center gap-1">
                          <ExternalLink className="h-3 w-3" />{item.resource}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Full Results View ────────────────────────────────────────────────────────

function ResultsView({ result }) {
  const [openPhase, setOpenPhase] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");

  const matched = result.matched_skills || [];
  const missing = result.missing_skills || [];
  const total = matched.length + missing.length;

  const tabs = [
    { id: "overview", label: "Overview", icon: <BarChart3 className="h-4 w-4" /> },
    { id: "skills",   label: "Skills",   icon: <Target className="h-4 w-4" /> },
    { id: "roadmap",  label: "Roadmap",  icon: <Map className="h-4 w-4" /> },
    { id: "tips",     label: "AI Tips",  icon: <Lightbulb className="h-4 w-4" /> },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto">

      {/* Score Hero */}
      <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 mb-6 border border-orange-100">
        <div className="flex flex-col sm:flex-row items-center gap-8">
          <div className="flex flex-col items-center">
            <ScoreRing score={result.match_score || 0} size={140} />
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
            {result.strengths?.length > 0 && (
              <div className="flex items-start gap-2">
                <Star className="h-5 w-5 text-orange-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700">{result.strengths[0]}</span>
              </div>
            )}
            <p className="text-sm text-gray-600 bg-white rounded-lg p-3 border border-orange-100">
              {result.overall_assessment}
            </p>
          </div>
          <div className="hidden lg:block">
            <RadarChart matched={matched.length} total={total} />
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6">
        {tabs.map(t => (
          <button
            key={t.id}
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
          <motion.div key="overview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />Your Strengths
              </h3>
              <ul className="space-y-2">
                {(result.strengths || []).map((s, i) => (
                  <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                    <span className="text-green-400 mt-0.5">✓</span>{s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-orange-500" />Areas to Improve
              </h3>
              <ul className="space-y-2">
                {(result.weaknesses || []).map((s, i) => (
                  <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                    <span className="text-orange-400 mt-0.5">→</span>{s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-5 md:col-span-2">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-500" />Required by Employer
              </h3>
              <div className="flex flex-wrap gap-2">
                {(result.jd_required_skills || []).map((s, i) => {
                  const isMatched = matched.some(m => m.toLowerCase() === s.toLowerCase());
                  return (
                    <span key={i} className={`px-3 py-1 rounded-full text-xs font-medium ${
                      isMatched
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-red-50 text-red-600 border border-red-200"
                    }`}>
                      {isMatched ? "✓ " : "✗ "}{s}
                    </span>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "skills" && (
          <motion.div key="skills" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-green-700">
                <CheckCircle2 className="h-5 w-5" />Matched Skills
                <span className="ml-auto text-xs bg-green-50 text-green-600 px-2 py-0.5 rounded-full">{matched.length}</span>
              </h3>
              <div className="space-y-1">
                {matched.map((s, i) => <SkillBar key={i} skill={s} type="matched" delay={i * 80} />)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-red-600">
                <XCircle className="h-5 w-5" />Skills to Learn
                <span className="ml-auto text-xs bg-red-50 text-red-500 px-2 py-0.5 rounded-full">{missing.length}</span>
              </h3>
              <div className="space-y-1">
                {missing.map((s, i) => (
                  <SkillBar key={i} skill={s} type={`missing_${s.priority || "medium"}`} delay={i * 80} />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "roadmap" && (
          <motion.div key="roadmap" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="space-y-3">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 mb-4">
              <Zap className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-800">Personalized Learning Roadmap</p>
                <p className="text-xs text-amber-600 mt-0.5">Follow this plan to bridge your skill gap and become job-ready</p>
              </div>
            </div>
            {(result.roadmap || []).map((phase, i) => (
              <RoadmapPhase
                key={i} phase={phase}
                isOpen={openPhase === i}
                onToggle={() => setOpenPhase(openPhase === i ? -1 : i)}
              />
            ))}
          </motion.div>
        )}

        {activeTab === "tips" && (
          <motion.div key="tips" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h3 className="font-semibold text-gray-900 mb-5 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-orange-500" />SkillSync AI Resume Tips
              </h3>
              <div className="space-y-3">
                {(result.resume_tips || []).map((tip, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-orange-50 rounded-xl border border-orange-100">
                    <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <p className="text-sm text-gray-700">{tip}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Page Shell ───────────────────────────────────────────────────────────────

export default function SkillGapDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    async function fetchAnalysis() {
      const { data, error } = await supabase
        .from("skill_gap_analyses")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        setNotFound(true);
      } else {
        setAnalysis(data);
      }
      setLoading(false);
    }
    fetchAnalysis();
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    const { error } = await supabase
      .from("skill_gap_analyses")
      .delete()
      .eq("id", id);
    if (!error) {
      navigate("/dashboard");
    } else {
      setDeleting(false);
      setConfirmDelete(false);
      alert("Could not delete. Please try again.");
    }
  };

  // ── Loading ──
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8f8f8] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-4 border-orange-100 border-t-orange-500 animate-spin" />
          <p className="text-sm text-gray-500">Loading analysis…</p>
        </div>
      </div>
    );
  }

  // ── Not Found ──
  if (notFound) {
    return (
      <div className="min-h-screen bg-[#f8f8f8] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Target className="h-8 w-8 text-orange-300" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Analysis not found</h2>
          <p className="text-sm text-gray-500 mb-5">It may have been deleted or you don't have access.</p>
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl mx-auto transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const dateLabel = new Date(analysis.created_at).toLocaleDateString("en-US", {
    weekday: "short", day: "numeric", month: "long", year: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#f8f8f8]">

      {/* ── Top Nav ── */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-orange-500 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </button>
          <div className="h-5 w-px bg-gray-200" />
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Target className="h-5 w-5 text-orange-500 flex-shrink-0" />
            <span className="font-semibold text-gray-800 truncate">
              {analysis.job_title || "Skill Gap Analysis"}
            </span>
            <span className="hidden sm:block text-xs text-gray-400 ml-1 flex-shrink-0">· {dateLabel}</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => navigate("/skill-gap")}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-orange-600 border border-orange-200 rounded-lg hover:bg-orange-50 transition-colors font-medium"
            >
              <Sparkles className="h-3.5 w-3.5" />
              New Analysis
            </button>
            {confirmDelete ? (
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors font-medium disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Deleting…" : "Confirm?"}
              </button>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                title="Delete analysis"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-10">

        {/* ── Page title ── */}
        <div className="mb-8 max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-1">
            <Briefcase className="h-5 w-5 text-orange-500" />
            <h1 className="text-2xl font-bold text-gray-900">
              {analysis.job_title || "Untitled Role"}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            {analysis.candidate_role && (
              <span className="text-sm bg-gray-100 text-gray-600 px-3 py-1 rounded-full font-medium">
                {analysis.candidate_role}
              </span>
            )}
            {analysis.candidate_name && (
              <span className="text-sm text-gray-400">{analysis.candidate_name}</span>
            )}
            <span className="text-sm text-gray-400">· {dateLabel}</span>
          </div>
        </div>

        {/* ── Full ResultsView ── */}
        <ResultsView result={analysis} />
      </div>
    </div>
  );
}
