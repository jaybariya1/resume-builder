import React, { useState, useContext } from "react";
import { Type, Layout, Check, Lock } from "lucide-react";
import Template1 from "./templates/Template1/Template1";
import Template2 from "./templates/Template2/Template2";
import Template3 from "./templates/Template3/Template3";
import Template4 from "./templates/Template4/Template4";
import Template5 from "./templates/Template5/Template5";
import Template6 from "./templates/Template6/Template6";
import Template7 from "./templates/Template7/Template7";
import Template8 from "./templates/Template8/Template8";
import Template9 from "./templates/Template9/Template9";
import { ResumeInfoContext } from "../../context/ResumeInfoContext";
import { PAGE_MARGIN_MAP } from "../../lib/resumeSchema";

// ─── Sample data ──────────────────────────────────────────────────────────────
const SAMPLE = {
  firstName: "Sebastian", lastName: "Bennett",
  email: "hello@reallygreatsite.com", phone: "+123-456-7890",
  city: "Any City", country: "", location: "123 Anywhere St., Any City",
  role: "Professional Accountant",
  summary: "Results-driven accountant with 5+ years of experience in financial reporting, auditing, and compliance. Proven track record of delivering accurate financial statements.",
  linkedin: "", github: "", portfolio: "", website: "",
  experience: [
    { id: "e1", title: "Senior Accountant", company: "Salford & Co.", location: "New York, NY", startDate: "2033", endDate: "2035", current: false, description: "<ul><li>Led month-end close process, reducing cycle time by 20%</li><li>Managed 40+ client accounts with 100% on-time reporting</li></ul>" },
    { id: "e2", title: "Financial Accountant", company: "Salford & Co.", location: "New York, NY", startDate: "2030", endDate: "2033", current: false, description: "<ul><li>Prepared financial statements for quarterly audits</li><li>Streamlined reconciliation, saving 8 hours per month</li></ul>" },
  ],
  education: [
    { id: "ed1", degree: "M.Com Accounting", school: "Borcelle University", location: "", graduationDate: "2030", gpa: "", description: "" },
    { id: "ed2", degree: "B.Com Finance", school: "Borcelle University", location: "", graduationDate: "2026", gpa: "", description: "" },
  ],
  skills: [
    { id: "s1", name: "Financial Accounting", level: 3 }, { id: "s2", name: "Auditing", level: 3 },
    { id: "s3", name: "Financial Reporting", level: 2 }, { id: "s4", name: "Tax Compliance", level: 2 },
    { id: "s5", name: "Microsoft Excel", level: 3 }, { id: "s6", name: "QuickBooks", level: 2 },
  ],
  project: [], hideSkillLevel: false, certifications: [], languages: [], volunteer: [], awards: [],
};

// ─── Templates — supportsColor / supportsPhoto / supportsTwoColumnSkills ──────
const TEMPLATES = [
  { id: "modern",      name: "Classic",     Component: Template1, defaultAccent: "#1e293b", tags: ["ATS"],         supportsColor: false, supportsPhoto: false, supportsTwoColumnSkills: true  },
  { id: "sidebar",     name: "Executive",   Component: Template2, defaultAccent: "#f97316", tags: ["Two column"],  supportsColor: true,  supportsPhoto: true,  supportsTwoColumnSkills: false },
  { id: "elegant",     name: "Elegant",     Component: Template3, defaultAccent: "#7c3aed", tags: [],              supportsColor: true,  supportsPhoto: true,  supportsTwoColumnSkills: true  },
  { id: "minimal",     name: "Fresh",       Component: Template4, defaultAccent: "#16a34a", tags: ["ATS"],         supportsColor: true,  supportsPhoto: false, supportsTwoColumnSkills: true  },
  { id: "traditional", name: "Traditional", Component: Template5, defaultAccent: "#000000", tags: [],              supportsColor: false, supportsPhoto: false, supportsTwoColumnSkills: true  },
  { id: "impact",      name: "Impact",      Component: Template6, defaultAccent: "#d4a017", tags: [],              supportsColor: true,  supportsPhoto: false, supportsTwoColumnSkills: true  },
  { id: "timeline",    name: "Timeline",    Component: Template7, defaultAccent: "#22c55e", tags: [],              supportsColor: true,  supportsPhoto: false, supportsTwoColumnSkills: true  },
  { id: "helsinki",    name: "Helsinki",    Component: Template8, defaultAccent: "#1a1a1a", tags: ["Two column"],  supportsColor: true,  supportsPhoto: true,  supportsTwoColumnSkills: false },
  { id: "academic",    name: "Academic",    Component: Template9, defaultAccent: "#000000", tags: [],              supportsColor: true,  supportsPhoto: false, supportsTwoColumnSkills: true  },
];

const FILTER_TAGS = ["All", "Two column", "ATS"];

// Preset accent colors per supporting template
const ACCENT_PRESETS = {
  sidebar:  ["#f97316", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6", "#1e293b"],
  elegant:  ["#7c3aed", "#2563eb", "#be185d", "#0f766e", "#b45309", "#1e293b"],
  minimal:  ["#16a34a", "#0891b2", "#7c3aed", "#dc2626", "#d97706", "#1e293b"],
  impact:   ["#d4a017", "#b45309", "#1d4ed8", "#0f766e", "#be123c", "#1e293b"],
  timeline: ["#22c55e", "#0891b2", "#2563eb", "#7c3aed", "#ea580c", "#1e293b"],
  helsinki: ["#1a1a1a", "#1e3a8a", "#0f766e", "#7c2d12", "#4c1d95", "#374151"],
  academic: ["#000000", "#1e293b", "#1e3a8a", "#7f1d1d", "#14532d", "#4c1d95"],
};

const FONTS = [
  { id: "arial",     label: "Arial",           value: "Arial, Helvetica, sans-serif" },
  { id: "georgia",   label: "Georgia",         value: "Georgia, serif" },
  { id: "times",     label: "Times New Roman", value: "'Times New Roman', serif" },
  { id: "trebuchet", label: "Trebuchet MS",    value: "'Trebuchet MS', sans-serif" },
  { id: "verdana",   label: "Verdana",         value: "Verdana, Geneva, sans-serif" },
];
const SIZES = ["10", "11", "12", "13", "14"];

// ─── Thumbnail ────────────────────────────────────────────────────────────────
const THUMB_W = 160;
const THUMB_H = 210;
const SCALE   = THUMB_W / 794;

function LiveThumb({ Component, selected, defaultAccent, accentColor }) {
  const color = accentColor || defaultAccent;
  return (
    <div className="relative overflow-hidden transition-all duration-150" style={{
      width: THUMB_W, height: THUMB_H, borderRadius: 6,
      border: `2px solid ${selected ? "#3b82f6" : "#e5e7eb"}`,
      boxShadow: selected ? "0 0 0 2px #3b82f640" : "0 1px 3px rgba(0,0,0,0.08)",
      backgroundColor: "white", flexShrink: 0,
    }}>
      <div style={{ transformOrigin: "top left", transform: `scale(${SCALE})`, width: 794, pointerEvents: "none", userSelect: "none" }}>
        <Component data={SAMPLE} accentColor={color} />
      </div>
      <div className="absolute bottom-0 left-0 right-0 flex gap-1 px-2 pb-1.5">
        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: "#f97316", color: "white" }}>PDF</span>
        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: "#f97316", color: "white" }}>DOCX</span>
      </div>
      {selected && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: "rgba(59,130,246,0.08)" }}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: "#3b82f6" }}>
            <Check size={16} color="white" strokeWidth={3} />
          </div>
        </div>
      )}
    </div>
  );
}

function TabBtn({ active, onClick, label }) {
  return (
    <button onClick={onClick} className="flex-1 py-3 text-sm font-semibold transition-all border-b-2"
      style={{ color: active ? "#f97316" : "#9ca3af", borderBottomColor: active ? "#f97316" : "transparent", background: "none" }}>
      {label}
    </button>
  );
}

function Toggle({ on, onClick, disabled = false }) {
  return (
    <button onClick={disabled ? undefined : onClick} disabled={disabled} className="relative flex-shrink-0 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ width: 40, height: 24, borderRadius: 99, backgroundColor: on && !disabled ? "#f97316" : "#d1d5db", border: "none", cursor: disabled ? "not-allowed" : "pointer" }}>
      <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all duration-200" style={{ left: on && !disabled ? 18 : 2 }} />
    </button>
  );
}

function marginLabelFromValue(pageMargin) {
  const entry = Object.entries(PAGE_MARGIN_MAP).find(([, val]) => val === pageMargin);
  return entry ? entry[0] : "Normal";
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CustomizePanel({ selectedId, onSelectTemplate, accentColor, onAccentChange }) {
  const { resumeData, setResumeData } = useContext(ResumeInfoContext);
  const [tab, setTab]             = useState("templates");
  const [filter, setFilter]       = useState("All");

  // Derive customization state directly from resumeData so panel always stays in sync
  const selectedFont = FONTS.find(f => f.value === resumeData?.fontFamily)?.id || "arial";
  const selectedSize = String(resumeData?.fontSize || "12");
  const margin       = marginLabelFromValue(resumeData?.pageMargin);
  const resolvedShowPhoto =
    resumeData?.showPhoto !== undefined
      ? Boolean(resumeData.showPhoto)
      : Boolean(resumeData?.profilePhoto);
  const layout = {
    hideSkillLevel: Boolean(resumeData?.hideSkillLevel),
    compactSpacing: Boolean(resumeData?.compactSpacing),
    showPhoto: resolvedShowPhoto,
    twoColumn: Boolean(resumeData?.twoColumnSkills),
  };

  const currentTemplate         = TEMPLATES.find(t => t.id === selectedId);
  const supportsColor           = currentTemplate?.supportsColor ?? false;
  const supportsPhoto           = currentTemplate?.supportsPhoto ?? false;
  const supportsTwoColumnSkills = currentTemplate?.supportsTwoColumnSkills ?? true;
  const presets                 = ACCENT_PRESETS[selectedId] || [];
  const effectiveAccent         = accentColor || currentTemplate?.defaultAccent;

  const handleSelectTemplate = (id) => {
    const tpl = TEMPLATES.find(t => t.id === id);
    const nextAccent = tpl?.supportsColor ? tpl.defaultAccent : null;
    setResumeData(prev => ({
      ...prev,
      templateId: id,
      accentColor: nextAccent,
    }));
    onSelectTemplate(id);
    onAccentChange(nextAccent);
  };

  const toggleLayout = (key) => {
    const next = { ...layout, [key]: !layout[key] };
    // Persist ALL layout flags to resumeData so templates can read them
    setResumeData(prev => ({
      ...prev,
      hideSkillLevel: next.hideSkillLevel,
      compactSpacing: next.compactSpacing,
      showPhoto: next.showPhoto,
      twoColumnSkills: next.twoColumn,
    }));
  };

  const applyFont = (fontId) => {
    setResumeData(prev => ({ ...prev, fontFamily: FONTS.find(f => f.id === fontId)?.value }));
  };

  const applySize = (size) => {
    setResumeData(prev => ({ ...prev, fontSize: size }));
  };

  const handleMarginChange = (m) => {
    setResumeData(prev => ({ ...prev, pageMargin: PAGE_MARGIN_MAP[m] }));
  };

  const visibleTemplates = filter === "All" ? TEMPLATES : TEMPLATES.filter(t => t.tags.includes(filter));

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Tab bar */}
      <div className="flex border-b border-[#fde3c8] flex-shrink-0">
        <TabBtn active={tab === "templates"} onClick={() => setTab("templates")} label="Template & Colors" />
        <TabBtn active={tab === "text"}      onClick={() => setTab("text")}      label="Text" />
        <TabBtn active={tab === "layout"}    onClick={() => setTab("layout")}    label="Layout" />
      </div>

      <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>

        {/* ══ TEMPLATES & COLORS ══ */}
        {tab === "templates" && (
          <div>
            {/* Accent color row — only shown for templates that support it */}
            <div className="flex items-start gap-3 px-5 py-4 border-b border-[#fde3c8]">
              <span className="text-sm font-medium text-stone-600 flex-shrink-0 pt-1">Main color</span>
              <div className="flex-1">
                {supportsColor ? (
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Preset swatches */}
                    {presets.map((c) => (
                      <button key={c} onClick={() => onAccentChange(c)}
                        className="relative flex items-center justify-center transition-all hover:scale-110"
                        style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: c, border: "none", cursor: "pointer", flexShrink: 0,
                          boxShadow: effectiveAccent === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : "none" }}>
                        {effectiveAccent === c && <Check size={12} color="white" strokeWidth={3} />}
                      </button>
                    ))}
                    {/* Custom color picker */}
                    <label className="flex items-center justify-center cursor-pointer transition-all hover:scale-110"
                      style={{ width: 28, height: 28, borderRadius: "50%", border: "2px dashed #d1d5db", backgroundColor: "white", position: "relative", flexShrink: 0 }}>
                      <input type="color" value={effectiveAccent} onChange={e => onAccentChange(e.target.value)}
                        style={{ opacity: 0, position: "absolute", width: 0, height: 0 }} />
                      <div style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: effectiveAccent }} />
                    </label>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: currentTemplate?.defaultAccent, flexShrink: 0 }} />
                    <div className="flex items-center gap-1.5 text-xs text-stone-400">
                      <Lock size={11} />
                      <span>This template uses a fixed color scheme</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-2 px-5 py-3 flex-wrap border-b border-[#fde3c8]">
              {FILTER_TAGS.map(tag => (
                <button key={tag} onClick={() => setFilter(tag)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all"
                  style={{ border: `1.5px solid ${filter === tag ? "#3b82f6" : "#e5e7eb"}`,
                    backgroundColor: filter === tag ? "#eff6ff" : "white",
                    color: filter === tag ? "#1d4ed8" : "#374151" }}>
                  {tag}
                </button>
              ))}
            </div>

            {/* Template grid */}
            <div className="p-5">
              <div className="grid grid-cols-2 gap-x-5 gap-y-6">
                {visibleTemplates.map(({ id, name, Component, defaultAccent, supportsColor: sc }) => {
                  const thumbAccent = selectedId === id ? (accentColor || defaultAccent) : defaultAccent;
                  return (
                    <div key={id} className="flex flex-col items-start gap-2 cursor-pointer" onClick={() => handleSelectTemplate(id)}>
                      <div className="flex items-center justify-between w-full">
                        <p className="text-sm font-semibold text-stone-700">{name}</p>
                        {!sc && <span className="text-[10px] text-stone-400 flex items-center gap-0.5"><Lock size={9} /> Fixed</span>}
                      </div>
                      <LiveThumb Component={Component} selected={selectedId === id} defaultAccent={defaultAccent} accentColor={selectedId === id ? accentColor : null} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ══ TEXT ══ */}
        {tab === "text" && (
          <div className="p-5 space-y-6">
            <div>
              <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Font Family</p>
              <div className="space-y-2">
                {FONTS.map(({ id, label, value }) => (
                  <button key={id} onClick={() => applyFont(id)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-lg border-2 transition-all text-left"
                    style={{ borderColor: selectedFont === id ? "#f97316" : "#f3f4f6", backgroundColor: selectedFont === id ? "#fff7ed" : "white", fontFamily: value }}>
                    <span className="text-sm font-medium text-stone-800">{label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-stone-400" style={{ fontFamily: value }}>Aa Bb</span>
                      {selectedFont === id && <Check size={14} className="text-orange-500" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Font Size</p>
              <div className="flex gap-2">
                {SIZES.map(s => (
                  <button key={s} onClick={() => applySize(s)}
                    className="flex-1 py-2 rounded-lg border-1 text-sm font-bold transition-all"
                    style={{ borderColor: selectedSize === s ? "#f97316" : "#f3f4f6",
                      backgroundColor: selectedSize === s ? "white" : "white",
                      color: selectedSize === s ? "#f97316" : "#374151" }}>
                    {s}
                  </button>
                ))}
              </div>
              <p className="text-xs text-stone-400 mt-2">Base font size in points — applies to resume content</p>
            </div>

            {/* Live preview */}
            <div>
              <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Preview</p>
              <div className="rounded-lg border border-[#fde3c8] p-4 bg-[#fff7ed]">
                <p className="font-bold text-stone-800 mb-0.5"
                  style={{ fontFamily: FONTS.find(f => f.id === selectedFont)?.value, fontSize: `${selectedSize}px` }}>
                  {resumeData?.firstName || "Your"} {resumeData?.lastName || "Name"}
                </p>
                <p className="text-stone-500"
                  style={{ fontFamily: FONTS.find(f => f.id === selectedFont)?.value, fontSize: `${parseInt(selectedSize) - 1}px` }}>
                  {resumeData?.role || "Your Role"} · {resumeData?.email || "email@example.com"}
                </p>
                <p className="text-stone-600 mt-1 line-clamp-2"
                  style={{ fontFamily: FONTS.find(f => f.id === selectedFont)?.value, fontSize: `${parseInt(selectedSize) - 1}px` }}>
                  {resumeData?.summary ? resumeData.summary.replace(/<[^>]+>/g, "").slice(0, 120) + "…" : "Your professional summary will appear here."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ══ LAYOUT ══ */}
        {tab === "layout" && (
          <div className="p-5 space-y-6">
            <div>
              <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Section Options</p>
              <div className="space-y-2">
                {[
                  { key: "hideSkillLevel", label: "Hide skill level bars",     desc: "Show only skill names without bars", supported: true },
                  { key: "compactSpacing", label: "Compact spacing",           desc: "Reduce gaps between sections",       supported: true },
                  { key: "showPhoto",      label: "Include photo placeholder", desc: supportsPhoto ? "Add a photo area to the header" : "Not supported by this template", supported: supportsPhoto },
                  { key: "twoColumn",      label: "Two-column skills",         desc: supportsTwoColumnSkills ? "Display skills in 2 columns" : "Not supported by sidebar templates", supported: supportsTwoColumnSkills },
                ].map(({ key, label, desc, supported }) => (
                  <div key={key} className="flex items-center justify-between px-4 py-3 rounded-lg border-2 transition-all"
                    style={{ borderColor: supported && layout[key] ? "#f97316" : "#f3f4f6", backgroundColor: supported && layout[key] ? "#fff7ed" : "white", opacity: supported ? 1 : 0.6 }}>
                    <div>
                      <p className="text-sm font-semibold text-stone-800">{label}</p>
                      <p className="text-xs text-stone-400">{desc}</p>
                    </div>
                    <Toggle on={layout[key]} disabled={!supported} onClick={() => toggleLayout(key)} />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Page Margins</p>
              <div className="grid grid-cols-3 gap-2">
                {["Narrow", "Normal", "Wide"].map(m => (
                  <button key={m} onClick={() => handleMarginChange(m)}
                    className="py-2.5 rounded-lg border-2 text-xs font-semibold transition-all"
                    style={{ borderColor: margin === m ? "#f97316" : "#e5e7eb",
                      backgroundColor: margin === m ? "#fff7ed" : "white",
                      color: margin === m ? "#f97316" : "#374151" }}>
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
