import React, { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Upload, FileText, Target, TrendingUp, ChevronRight,
  CheckCircle2, XCircle, AlertCircle, Sparkles, BookOpen,
  Code2, Briefcase, GraduationCap, ArrowLeft, RefreshCw,
  Zap, Star, Clock, ExternalLink, ChevronDown, ChevronUp,
  BarChart3, Radar, Award, Map, Lightbulb, Plus
} from "lucide-react";
import {
  parseResumeWithAI,
  analyzeSkillGap,
  extractTextFromPDF,
  loadUserResumes,
  saveSkillGapAnalysis,
} from "../services/skillGapAnalyzer";
import { useAuth } from "../context/AuthContext";

// ─── Helpers ──────────────────────────────────────────────────────────────────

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
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1s ease" }}
      />
      <text
        x="50" y="54" textAnchor="middle"
        fill={color} fontSize="20" fontWeight="700"
        // style={{ transform: "rotate(90deg)", transformOrigin: "50px 50px", fontFamily: "inherit" }}
        className="rotate-90 origin-center"
      >
        {score}%
      </text>
    </svg>
  );
}

function SkillBar({ skill, type, delay = 0 }) {
  const [width, setWidth] = useState(0);
  const colors = { matched: "bg-green-500", missing_high: "bg-red-500", missing_medium: "bg-orange-400", missing_low: "bg-yellow-400" };
  const icons = { matched: <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />, missing_high: <XCircle className="h-3.5 w-3.5 text-red-500" />, missing_medium: <AlertCircle className="h-3.5 w-3.5 text-orange-400" />, missing_low: <AlertCircle className="h-3.5 w-3.5 text-yellow-400" /> };

  useEffect(() => {
    const t = setTimeout(() => setWidth(type === "matched" ? 100 : type === "missing_high" ? 80 : type === "missing_medium" ? 55 : 35), delay);
    return () => clearTimeout(t);
  }, [type, delay]);

  const colorKey = type === "matched" ? "matched" : `missing_${skill.priority || "medium"}`;
  return (
    <div className="flex items-center gap-3 py-1.5">
      {icons[colorKey] || icons["missing_medium"]}
      <span className="text-sm text-gray-700 w-32 truncate font-medium">{typeof skill === "string" ? skill : skill.skill}</span>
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
    const val = Math.max(0.2, Math.min(1, (pct / 100) + (Math.sin(i * 1.7) * 0.2)));
    return { x: cx + r * val * Math.cos(angle), y: cy + r * val * Math.sin(angle), label: axes[i] };
  });

  const gridPoly = (scale) => axes.map((_, i) => {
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
          <text x={cx + (r + 16) * Math.cos((i / axes.length) * 2 * Math.PI - Math.PI / 2)}
            y={cy + (r + 16) * Math.sin((i / axes.length) * 2 * Math.PI - Math.PI / 2)}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="8" fill="#6b7280" fontFamily="inherit">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

function RoadmapPhase({ phase, isOpen, onToggle }) {
  const typeIcons = { course: <BookOpen className="h-4 w-4 text-blue-500" />, project: <Code2 className="h-4 w-4 text-purple-500" />, default: <Star className="h-4 w-4 text-orange-500" /> };
  const phaseColors = ["border-blue-200 bg-blue-50", "border-orange-200 bg-orange-50", "border-purple-200 bg-purple-50"];

  return (
    <div className={`border-2 rounded-xl overflow-hidden ${phaseColors[phase.phase - 1] || phaseColors[0]}`}>
      <button onClick={onToggle} className="w-full flex items-center justify-between p-4 text-left hover:opacity-80 transition-opacity">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center font-bold text-gray-700 text-sm">{phase.phase}</div>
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
                      {item.resource && <span className="text-xs text-blue-500 flex items-center gap-1"><ExternalLink className="h-3 w-3" />{item.resource}</span>}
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

// ─── Step 1: Resume Source ─────────────────────────────────────────────────────

function ResumeSourceStep({ onNext }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("upload"); // "upload" | "saved"
  const [savedResumes, setSavedResumes] = useState([]);
  const [loadingResumes, setLoadingResumes] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedSaved, setSelectedSaved] = useState(null);
  const fileRef = useRef();

  useEffect(() => {
    if (tab === "saved") {
      setLoadingResumes(true);
      loadUserResumes().then(r => { setSavedResumes(r); setLoadingResumes(false); });
    }
  }, [tab]);

  const handleFile = (file) => {
    if (file && file.type === "application/pdf") setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleNext = async () => {
    if (tab === "upload" && selectedFile) {
      onNext({ type: "pdf", file: selectedFile });
    } else if (tab === "saved" && selectedSaved) {
      onNext({ type: "saved", resume: selectedSaved });
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 bg-orange-50 text-orange-600 px-4 py-1.5 rounded-full text-sm font-medium mb-4">
          <Sparkles className="h-4 w-4" /> Step 1 of 2
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Resume</h2>
        <p className="text-gray-500">Upload a PDF or use a resume you've already built here</p>
      </div>

      {/* Tab Switcher */}
      <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
        <button onClick={() => setTab("upload")} className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${tab === "upload" ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}>
          <Upload className="h-4 w-4 inline mr-2" />Upload PDF
        </button>
        <button onClick={() => setTab("saved")} className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${tab === "saved" ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}>
          <FileText className="h-4 w-4 inline mr-2" />My Resumes
        </button>
      </div>

      <AnimatePresence mode="wait">
        {tab === "upload" && (
          <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div
              onClick={() => fileRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all ${
                dragOver ? "border-orange-400 bg-orange-50" :
                selectedFile ? "border-green-400 bg-green-50" :
                "border-gray-200 hover:border-orange-300 hover:bg-orange-50/50"
              }`}
            >
              <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={e => handleFile(e.target.files[0])} />
              {selectedFile ? (
                <>
                  <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="h-7 w-7 text-green-500" />
                  </div>
                  <p className="font-semibold text-gray-900">{selectedFile.name}</p>
                  <p className="text-sm text-gray-400 mt-1">{(selectedFile.size / 1024).toFixed(0)} KB · Click to change</p>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Upload className="h-7 w-7 text-orange-500" />
                  </div>
                  <p className="font-semibold text-gray-700">Drop your PDF here</p>
                  <p className="text-sm text-gray-400 mt-1">or click to browse files</p>
                  <p className="text-xs text-gray-300 mt-3">PDF files only · Max 10MB</p>
                </>
              )}
            </div>
          </motion.div>
        )}

        {tab === "saved" && (
          <motion.div key="saved" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {loadingResumes ? (
              <div className="text-center py-12 text-gray-400">
                <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-3" />
                <p>Loading your resumes...</p>
              </div>
            ) : savedResumes.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-2xl">
                <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-7 w-7 text-gray-400" />
                </div>
                <p className="font-semibold text-gray-700 mb-1">No resumes found</p>
                <p className="text-sm text-gray-400 mb-4">Build your resume first to use it here</p>
                <button onClick={() => navigate("/resume/new")} className="inline-flex items-center gap-2 bg-orange-500 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-orange-600 transition-colors">
                  <Plus className="h-4 w-4" /> Build My Resume
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {savedResumes.map(r => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedSaved(r)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                      selectedSaved?.id === r.id ? "border-orange-400 bg-orange-50" : "border-gray-200 hover:border-orange-200"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <FileText className="h-5 w-5 text-orange-500" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{r.title || "Untitled Resume"}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{r.full_name || ""}{r.role ? ` · ${r.role}` : ""}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Updated {new Date(r.updated_at).toLocaleDateString()}
                        </p>
                      </div>
                      {selectedSaved?.id === r.id && <CheckCircle2 className="h-5 w-5 text-orange-500 ml-auto" />}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={handleNext}
        disabled={tab === "upload" ? !selectedFile : !selectedSaved}
        className="w-full mt-6 py-3.5 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
      >
        Continue <ChevronRight className="h-5 w-5" />
      </button>
    </motion.div>
  );
}

// ─── Step 2: Job Description ───────────────────────────────────────────────────

function JobDescriptionStep({ onBack, onAnalyze, loading }) {
  const [jd, setJd] = useState("");

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 bg-orange-50 text-orange-600 px-4 py-1.5 rounded-full text-sm font-medium mb-4">
          <Target className="h-4 w-4" /> Step 2 of 2
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Paste the Job Description</h2>
        <p className="text-gray-500">We'll extract required skills and compare them with your resume</p>
      </div>

      <div className="relative">
        <textarea
          value={jd}
          onChange={e => setJd(e.target.value)}
          placeholder="Paste the full job description here...&#10;&#10;Include job title, requirements, responsibilities, and any technical skills mentioned."
          className="w-full h-72 p-4 border-2 border-gray-200 focus:border-orange-400 rounded-2xl resize-none text-sm text-gray-700 placeholder-gray-300 outline-none transition-colors"
        />
        <div className="absolute bottom-3 right-4 text-xs text-gray-300">{jd.length} chars</div>
      </div>

      <div className="flex gap-3 mt-4">
        <button onClick={onBack} className="flex items-center gap-2 px-5 py-3 border-2 border-gray-200 rounded-xl text-gray-600 font-medium hover:border-gray-300 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <button
          onClick={() => onAnalyze(jd)}
          disabled={jd.length < 50 || loading}
          className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <><RefreshCw className="h-5 w-5 animate-spin" /> Analyzing...</>
          ) : (
            <><Sparkles className="h-5 w-5" /> Analyze Skill Gap</>
          )}
        </button>
      </div>
    </motion.div>
  );
}

// ─── Results View ──────────────────────────────────────────────────────────────

function ResultsView({ result, resumeData, onReset }) {
  const [openPhase, setOpenPhase] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");

  const matched = result.matched_skills || [];
  const missing = result.missing_skills || [];
  const total = matched.length + missing.length;

  const tabs = [
    { id: "overview", label: "Overview", icon: <BarChart3 className="h-4 w-4" /> },
    { id: "skills", label: "Skills", icon: <Target className="h-4 w-4" /> },
    { id: "roadmap", label: "Roadmap", icon: <Map className="h-4 w-4" /> },
    { id: "tips", label: "AI Tips", icon: <Lightbulb className="h-4 w-4" /> },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analysis Results</h2>
          <p className="text-gray-500 mt-1">
            {result.job_title && <><Briefcase className="h-4 w-4 inline mr-1.5 text-orange-500" />{result.job_title}</>}
          </p>
        </div>
        <button onClick={onReset} className="flex items-center gap-2 text-sm text-gray-500 hover:text-orange-500 transition-colors border border-gray-200 rounded-lg px-3 py-2">
          <RefreshCw className="h-4 w-4" /> New Analysis
        </button>
      </div>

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
              <span className="text-sm text-gray-700"><strong className="text-green-600">{matched.length} skills</strong> matched with job requirements</span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-400" />
              <span className="text-sm text-gray-700"><strong className="text-red-500">{missing.length} skills</strong> need to be developed</span>
            </div>
            {result.strengths?.length > 0 && (
              <div className="flex items-start gap-2">
                <Star className="h-5 w-5 text-orange-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700">{result.strengths[0]}</span>
              </div>
            )}
            <p className="text-sm text-gray-600 bg-white rounded-lg p-3 border border-orange-100 mt-2">{result.overall_assessment}</p>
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
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-green-500" />Your Strengths</h3>
              <ul className="space-y-2">
                {(result.strengths || []).map((s, i) => <li key={i} className="text-sm text-gray-700 flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span>{s}</li>)}
              </ul>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><AlertCircle className="h-5 w-5 text-orange-500" />Areas to Improve</h3>
              <ul className="space-y-2">
                {(result.weaknesses || []).map((s, i) => <li key={i} className="text-sm text-gray-700 flex items-start gap-2"><span className="text-orange-400 mt-0.5">→</span>{s}</li>)}
              </ul>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-5 md:col-span-2">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Target className="h-5 w-5 text-blue-500" />Required by Employer</h3>
              <div className="flex flex-wrap gap-2">
                {(result.jd_required_skills || []).map((s, i) => {
                  const isMatched = matched.some(m => m.toLowerCase() === s.toLowerCase());
                  return (
                    <span key={i} className={`px-3 py-1 rounded-full text-xs font-medium ${isMatched ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-600 border border-red-200"}`}>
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
                {missing.map((s, i) => <SkillBar key={i} skill={s} type={`missing_${s.priority || "medium"}`} delay={i * 80} />)}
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
              <RoadmapPhase key={i} phase={phase} isOpen={openPhase === i} onToggle={() => setOpenPhase(openPhase === i ? -1 : i)} />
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
                    <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</div>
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

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function SkillGapAnalyzer() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1=resume, 2=jd, 3=results
  const [resumeSource, setResumeSource] = useState(null);
  const [parsedResume, setParsedResume] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState(null);
  const [saveError, setSaveError] = useState("");

  const handleResumeNext = async (source) => {
    setResumeSource(source);
    setLoading(true);
    setError("");
    try {
      let parsed;
      if (source.type === "pdf") {
        const text = await extractTextFromPDF(source.file);
        parsed = await parseResumeWithAI(text);
      } else {
        // saved resume — top-level columns + content blob
        const c = source.resume.content || {};
        const r = source.resume;
        parsed = {
          name:             r.full_name || `${c.firstName || ""} ${c.lastName || ""}`.trim(),
          role:             r.role || c.role || "",
          skills:           (c.skills || []).map(s => typeof s === "string" ? s : s.name).filter(Boolean),
          experience_years: (c.experience || []).length,
          experience:       (c.experience || []).map(e => ({ title: e.title, company: e.company, duration: "" })),
          education:        (c.education  || []).map(e => ({ degree: e.degree, institution: e.school })),
          summary:          c.summary ? c.summary.replace(/<[^>]*>/g, "") : "",
        };
      }
      setParsedResume(parsed);
      setStep(2);
    } catch (e) {
      setError(e?.message || "Failed to parse resume. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async (jd) => {
    setLoading(true);
    setError("");
    setSaveError("");
    setSavedId(null);
    try {
      const res = await analyzeSkillGap(parsedResume, jd);
      setResult(res);
      setStep(3);
      // Persist to Supabase after showing results
      try {
        const saved = await saveSkillGapAnalysis({
          resumeData: parsedResume,
          jobDescription: jd,
          result: res,
        });
        setSavedId(saved.id);
      } catch (saveErr) {
        console.error("[SkillGap] Save failed:", saveErr);
        setSaveError("Analysis complete, but couldn't save to history.");
      }
    } catch (e) {
      setError(e.message || "Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setResumeSource(null);
    setParsedResume(null);
    setResult(null);
    setError("");
    setSavedId(null);
    setSaveError("");
  };

  return (
    <div className="min-h-screen bg-[#f8f8f8]">
      {/* Top Nav */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
          <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 text-sm text-gray-500 hover:text-orange-500 transition-colors">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </button>
          <div className="h-5 w-px bg-gray-200" />
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-orange-500" />
            <span className="font-semibold text-gray-800">Skill Gap Analyzer</span>
          </div>
          {/* Progress Steps */}
          <div className="ml-auto flex items-center gap-2 text-xs">
            {[1, 2, 3].map(s => (
              <React.Fragment key={s}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold transition-all ${
                  step > s ? "bg-green-500 text-white" : step === s ? "bg-orange-500 text-white" : "bg-gray-200 text-gray-400"
                }`}>
                  {step > s ? "✓" : s}
                </div>
                {s < 3 && <div className={`w-8 h-0.5 ${step > s ? "bg-green-400" : "bg-gray-200"}`} />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-10">
        {error && (
          <div className="max-w-2xl mx-auto mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
        {savedId && (
          <div className="max-w-2xl mx-auto mb-4 bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
            <p className="text-sm text-green-700">Analysis saved to your history (ID: {savedId})</p>
          </div>
        )}
        {saveError && (
          <div className="max-w-2xl mx-auto mb-4 bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-yellow-500 flex-shrink-0" />
            <p className="text-sm text-yellow-700">{saveError}</p>
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === 1 && !loading && <ResumeSourceStep key="step1" onNext={handleResumeNext} />}
          {step === 1 && loading && (
            <motion.div key="loading1" className="text-center py-20">
              <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
                <Sparkles className="h-8 w-8 text-orange-500" />
              </div>
              <p className="font-semibold text-gray-700">Parsing your resume with AI...</p>
              <p className="text-sm text-gray-400 mt-1">Extracting skills, experience & education</p>
            </motion.div>
          )}
          {step === 2 && <JobDescriptionStep key="step2" onBack={() => setStep(1)} onAnalyze={handleAnalyze} loading={loading} />}
          {step === 3 && result && <ResultsView key="step3" result={result} resumeData={parsedResume} onReset={handleReset} />}
        </AnimatePresence>
      </div>
    </div>
  );
}
