import React from "react";
import { sanitizeHtml } from "../../../../lib/sanitizeHtml";
import { normalizeResumeData, getSectionTitle, resolveStepOrder, parsePageMargin } from "../../../../lib/resumeSchema";

const Template2 = ({ data, accentColor = "#f97316", previewId }) => {
  const {
    firstName,
    lastName,
    email,
    phone,
    fullLocation: location,
    summary,
    role,
    linkedin,
    github,
    portfolio,
    website,
    experience,
    education,
    skills,
    project,
    certifications,
    languages,
    volunteer,
    awards,
    hideSkillLevel,
    fontFamily,
    fontSize,
    sectionTitles,
    profilePhoto,
    stepOrder,
    compactSpacing,
    pageMargin,
    showPhoto,
  } = normalizeResumeData(data);

  const sidebarOrder = resolveStepOrder(stepOrder, [4, 3]);
  const mainOrder = resolveStepOrder(stepOrder, [1, 2, 5]);
  const margin = parsePageMargin(pageMargin);

  const sidebarSections = {
    4: skills.filter((s) => s.name).length > 0 ? (
      <div key="skills" data-section-id="4">
        <h2
          className="text-[0.75em] uppercase tracking-widest font-semibold mb-2"
          style={{ color: accentColor }}
        >
          {getSectionTitle(sectionTitles, "skills", "Skills")}
        </h2>
        <div className="space-y-2">
          {skills
            .filter((s) => s.name)
            .map((skill) => {
              const filled = (skill.level ?? 2) + 1;
              const levelLabel = ["Beginner", "Intermediate", "Advanced", "Expert"][skill.level ?? 2];
              return (
                <div key={skill.id}>
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="text-[0.8333em] font-medium" style={{ color: "#e2e8f0" }}>{skill.name}</span>
                    {!hideSkillLevel && <span className="text-[0.6667em]" style={{ color: "#94a3b8" }}>{levelLabel}</span>}
                  </div>
                  {!hideSkillLevel && (
                    <div className="flex gap-0.5">
                      {[0, 1, 2, 3].map(i => (
                        <div
                          key={i}
                          className="flex-1 h-1 rounded-full"
                          style={{ backgroundColor: i < filled ? accentColor : "#475569" }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    ) : null,
    3: education.filter((e) => e.degree || e.school).length > 0 ? (
      <div key="education" data-section-id="3">
        <h2
          className="text-[0.75em] uppercase tracking-widest font-semibold mb-2"
          style={{ color: accentColor }}
        >
          {getSectionTitle(sectionTitles, "education", "Education")}
        </h2>
        {education.map((edu) => {
          if (!edu.degree && !edu.school) return null;
          return (
            <div key={edu.id} className="mb-3">
              <p className="font-semibold text-[0.9167em] text-white">{edu.degree}</p>
              <p className="text-[0.8333em]" style={{ color: "#94a3b8" }}>
                {edu.school}
              </p>
              {edu.graduationDate && (
                <p className="text-[0.8333em]" style={{ color: "#64748b" }}>
                  {edu.graduationDate}
                </p>
              )}
            </div>
          );
        })}
      </div>
    ) : null,
  };

  const mainSections = {
    1: summary ? (
      <section key="summary" data-section-id="1">
        <h2
          className="text-[0.8333em] uppercase tracking-widest font-bold mb-2 pb-1 border-b"
          style={{ color: accentColor, borderColor: accentColor + "44" }}
        >
          {getSectionTitle(sectionTitles, "summary", "Profile")}
        </h2>
        <div
          className="text-gray-700 preview leading-relaxed"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(summary) }}
        />
      </section>
    ) : null,
    2: experience.filter((e) => e.title || e.company).length > 0 ? (
      <section key="experience" data-section-id="2">
        <h2
          className="text-[0.8333em] uppercase tracking-widest font-bold mb-3 pb-1 border-b"
          style={{ color: accentColor, borderColor: accentColor + "44" }}
        >
          {getSectionTitle(sectionTitles, "experience", "Experience")}
        </h2>
        {experience.map((exp) => {
          if (!exp.title && !exp.company) return null;
          return (
            <div key={exp.id} className={compactSpacing ? "mb-2.5" : "mb-4"}>
              <div className="flex justify-between items-baseline">
                <p className="font-bold text-[1.0833em] text-gray-900">{exp.title}</p>
                <span className="text-[0.8333em] text-gray-500">
                  {exp.startDate} {exp.startDate && "–"} {exp.current ? "Present" : exp.endDate}
                </span>
              </div>
              <p className="text-[0.9167em] font-medium" style={{ color: accentColor }}>
                {exp.company}
                {exp.location ? ` · ${exp.location}` : ""}
              </p>
              {exp.description && (
                <div
                  className="preview mt-1 text-gray-600 text-[1.0em]"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(exp.description) }}
                />
              )}
            </div>
          );
        })}
      </section>
    ) : null,
    5: project.filter((p) => p.title).length > 0 ? (
      <section key="project" data-section-id="5">
        <h2
          className="text-[0.8333em] uppercase tracking-widest font-bold mb-3 pb-1 border-b"
          style={{ color: accentColor, borderColor: accentColor + "44" }}
        >
          {getSectionTitle(sectionTitles, "project", "Projects")}
        </h2>
        {project.map((proj) => {
          if (!proj.title) return null;
          return (
            <div key={proj.id} className={compactSpacing ? "mb-2" : "mb-3"}>
              <div className="flex justify-between items-baseline">
                <p className="font-bold text-[1.0833em] text-gray-900">
                  {proj.title}
                  {proj.tech && (
                    <span className="text-[0.8333em] font-normal italic text-gray-500 ml-2">({proj.tech})</span>
                  )}
                  {proj.url && (
                    <span className="text-[0.8333em] font-normal ml-2" style={{ color: accentColor }}>
                      {proj.url}
                    </span>
                  )}
                </p>
              </div>
              {proj.organization && (
                <p className="text-[0.9167em] font-medium" style={{ color: accentColor }}>
                  {proj.organization}
                </p>
              )}
              {proj.description && (
                <div
                  className="preview mt-1 text-gray-600 text-[1.0em]"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(proj.description) }}
                />
              )}
            </div>
          );
        })}
      </section>
    ) : null,
  };

  return (
    <main
      id={previewId}
      data-compact={compactSpacing ? "true" : undefined}
      className="w-[794px] min-h-[1123px] mx-auto bg-white text-black flex text-[1.0417em] leading-relaxed"
      style={{
        fontFamily: fontFamily || "'Inter', sans-serif",
        fontSize: fontSize ? `${fontSize}px` : "12px",
        lineHeight: compactSpacing ? 1.35 : undefined,
      }}
    >
      {/* LEFT SIDEBAR */}
      <aside
        className={`w-[240px] min-h-full flex-shrink-0 text-white p-7 flex flex-col ${compactSpacing ? "gap-3.5" : "gap-6"}`}
        style={{
          backgroundColor: "#1e293b",
          ...(margin ? { padding: `${Math.round(margin.paddingY * 0.6)}px ${Math.round(margin.paddingX * 0.45)}px` } : {}),
        }}
      >
        {/* Profile Photo */}
        {showPhoto && (
          profilePhoto ? (
            <div className="flex justify-center">
              <img
                src={profilePhoto}
                alt="Profile"
                style={{
                  width: "96px",
                  height: "96px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: `3px solid ${accentColor}`,
                  display: "block",
                }}
              />
            </div>
          ) : (
            <div className="flex justify-center">
              <div
                data-testid="photo-placeholder"
                className="flex items-center justify-center text-[0.75em] uppercase tracking-wider text-slate-300"
                style={{
                  width: "96px",
                  height: "96px",
                  borderRadius: "50%",
                  border: `2px dashed ${accentColor}`,
                  backgroundColor: "rgba(255,255,255,0.06)",
                }}
              >
                Photo
              </div>
            </div>
          )
        )}

        {/* Name + Role */}
        <div>
          <h1 className="text-[1.8333em] font-bold leading-tight text-white">
            {firstName} {lastName}
          </h1>
          {role && (
            <p className="text-[1.0em] mt-1" style={{ color: "#94a3b8" }}>
              {role}
            </p>
          )}
        </div>

        {/* Contact */}
        {(email || phone || location || linkedin || github || portfolio || website) && (
          <div>
            <h2
              className="text-[0.75em] uppercase tracking-widest font-semibold mb-2"
              style={{ color: accentColor }}
            >
              Contact
            </h2>
            <div className="flex flex-col gap-1.5" style={{ color: "#cbd5e1" }}>
              {email && <span className="text-[0.9167em] break-all">{email}</span>}
              {phone && <span className="text-[0.9167em]">{phone}</span>}
              {location && <span className="text-[0.9167em]">{location}</span>}
              {linkedin && <span className="text-[0.9167em] break-all">{linkedin}</span>}
              {github && <span className="text-[0.9167em] break-all">{github}</span>}
              {portfolio && <span className="text-[0.9167em] break-all">{portfolio}</span>}
              {website && <span className="text-[0.9167em] break-all">{website}</span>}
            </div>
          </div>
        )}

        {/* Ordered sidebar sections (Skills & Education) */}
        {sidebarOrder.map((id) => sidebarSections[id])}

        {/* Languages */}
        {languages.filter((l) => l.name).length > 0 && (
          <div>
            <h2
              className="text-[0.75em] uppercase tracking-widest font-semibold mb-2"
              style={{ color: accentColor }}
            >
              {getSectionTitle(sectionTitles, "languages", "Languages")}
            </h2>
            <div className="space-y-1">
              {languages.filter((l) => l.name).map((lang) => (
                <div key={lang.id} className="flex justify-between text-[0.8333em]">
                  <span style={{ color: "#e2e8f0" }}>{lang.name}</span>
                  {lang.proficiency && <span style={{ color: "#94a3b8" }}>{lang.proficiency}</span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* RIGHT MAIN */}
      <div
        className={`flex-1 p-8 flex flex-col ${compactSpacing ? "gap-3.5" : "gap-6"}`}
        style={margin ? { padding: margin.css } : undefined}
      >
        {mainOrder.map((id) => mainSections[id])}

        {/* Certifications */}
        {certifications.filter((c) => c.name).length > 0 && (
          <section>
            <h2
              className="text-[0.8333em] uppercase tracking-widest font-bold mb-2 pb-1 border-b"
              style={{ color: accentColor, borderColor: accentColor + "44" }}
            >
              {getSectionTitle(sectionTitles, "certifications", "Certifications")}
            </h2>
            <div className="space-y-1.5">
              {certifications.filter((c) => c.name).map((cert) => (
                <div key={cert.id} className="flex justify-between items-baseline text-[0.9583em]">
                  <span className="font-semibold text-gray-900">
                    {cert.name}
                    {cert.issuer && <span className="font-normal text-gray-600"> · {cert.issuer}</span>}
                  </span>
                  {cert.date && <span className="text-[0.8333em] text-gray-500">{cert.date}</span>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Volunteer */}
        {volunteer.filter((v) => v.role || v.organization).length > 0 && (
          <section>
            <h2
              className="text-[0.8333em] uppercase tracking-widest font-bold mb-2 pb-1 border-b"
              style={{ color: accentColor, borderColor: accentColor + "44" }}
            >
              {getSectionTitle(sectionTitles, "volunteer", "Volunteer")}
            </h2>
            {volunteer.filter((v) => v.role || v.organization).map((vol) => (
              <div key={vol.id} className="mb-3">
                <div className="flex justify-between items-baseline">
                  <p className="font-bold text-[1.0em] text-gray-900">{vol.role}</p>
                  <span className="text-[0.8333em] text-gray-500">
                    {[vol.startDate, vol.endDate].filter(Boolean).join(" – ")}
                  </span>
                </div>
                {vol.organization && (
                  <p className="text-[0.9167em] font-medium" style={{ color: accentColor }}>{vol.organization}</p>
                )}
                {vol.description && (
                  <div
                    className="preview mt-1 text-gray-600 text-[0.9583em]"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(vol.description) }}
                  />
                )}
              </div>
            ))}
          </section>
        )}

        {/* Awards */}
        {awards.filter((a) => a.title).length > 0 && (
          <section>
            <h2
              className="text-[0.8333em] uppercase tracking-widest font-bold mb-2 pb-1 border-b"
              style={{ color: accentColor, borderColor: accentColor + "44" }}
            >
              {getSectionTitle(sectionTitles, "awards", "Awards")}
            </h2>
            <div className="space-y-1.5">
              {awards.filter((a) => a.title).map((award) => (
                <div key={award.id}>
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold text-gray-900">
                      {award.title}
                      {award.issuer && <span className="font-normal text-gray-600"> · {award.issuer}</span>}
                    </span>
                    {award.date && <span className="text-[0.8333em] text-gray-500">{award.date}</span>}
                  </div>
                  {award.description && (
                    <div
                      className="preview mt-0.5 text-gray-600 text-[0.9167em]"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(award.description) }}
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};

export default Template2;
