import React from "react";
import { sanitizeHtml } from "../../../../lib/sanitizeHtml";
import { normalizeResumeData, getSectionTitle, resolveStepOrder, parsePageMargin } from "../../../../lib/resumeSchema";

const Template3 = ({ data, accentColor = "#7c3aed", previewId }) => {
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
    twoColumnSkills,
  } = normalizeResumeData(data);

  const orderedIds = resolveStepOrder(stepOrder);
  const margin = parsePageMargin(pageMargin);

  const SectionTitle = ({ children }) => (
    <h2
      className={`text-[0.9167em] uppercase tracking-[0.2em] font-semibold ${compactSpacing ? "mt-3.5 mb-2" : "mt-6 mb-3"}`}
      style={{ color: accentColor }}
    >
      {children}
      <div className="mt-1 h-[1.5px]" style={{ backgroundColor: accentColor, opacity: 0.3 }} />
    </h2>
  );

  const contactItems = [email, phone, location, linkedin, github, portfolio, website].filter(Boolean);

  const coreSections = {
    1: summary ? (
      <section key="summary" data-section-id="1">
        <SectionTitle><div className="text-[1.25em]">{getSectionTitle(sectionTitles, "summary", "Profile")}</div></SectionTitle>
        <div
          className="text-gray-700 preview leading-relaxed"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(summary) }}
        />
      </section>
    ) : null,
    2: experience.filter((e) => e.title || e.company).length > 0 ? (
      <section key="experience" data-section-id="2">
        <SectionTitle><div className="text-[1.25em] font-bold" style={{ color: accentColor }}>{getSectionTitle(sectionTitles, "experience", "Experience")}</div></SectionTitle>
        {experience.map((exp) => {
          if (!exp.title && !exp.company) return null;
          return (
            <div key={exp.id} className={compactSpacing ? "mb-3" : "mb-5"}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-[1.125em]" style={{ color: "#1e1b4b" }}>
                    {exp.title}
                  </p>
                  <p className="text-[1.0em] italic text-gray-600">
                    {exp.company}
                    {exp.location ? `, ${exp.location}` : ""}
                  </p>
                </div>
                <span className="text-[0.875em] text-gray-400 whitespace-nowrap ml-4 mt-0.5">
                  {exp.startDate}{exp.startDate && " — "}{exp.current ? "Present" : exp.endDate}
                </span>
              </div>
              {exp.description && (
                <div
                  className="preview mt-2 text-gray-700 text-[1.0em]"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(exp.description) }}
                />
              )}
            </div>
          );
        })}
      </section>
    ) : null,
    3: education.filter((e) => e.degree || e.school).length > 0 ? (
      <section key="education" data-section-id="3">
        <SectionTitle><div className="text-[1.25em]">{getSectionTitle(sectionTitles, "education", "Education")}</div></SectionTitle>
        {education.map((edu) => {
          if (!edu.degree && !edu.school) return null;
          return (
            <div key={edu.id} className={compactSpacing ? "mb-2.5" : "mb-4"}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-[1.0833em]" style={{ color: "#1e1b4b" }}>
                    {edu.degree}
                  </p>
                  <p className="text-[1.0em] italic text-gray-600">
                    {edu.school}
                    {edu.location ? `, ${edu.location}` : ""}
                  </p>
                </div>
                {edu.graduationDate && (
                  <span className="text-[0.875em] text-gray-400 ml-4 mt-0.5">
                    {edu.graduationDate}
                  </span>
                )}
              </div>
              {edu.description && (
                <div
                  className="preview mt-1 text-gray-700 text-[1.0em]"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(edu.description) }}
                />
              )}
            </div>
          );
        })}
      </section>
    ) : null,
    4: skills.filter((s) => s.name).length > 0 ? (
      <section key="skills" data-section-id="4">
        <SectionTitle><div className="text-[1.25em]">{getSectionTitle(sectionTitles, "skills", "Skills")}</div></SectionTitle>
        <div
          data-skills-columns={twoColumnSkills ? "2" : "2"}
          className="grid grid-cols-2 gap-x-6 gap-y-1.5"
        >
          {skills.filter((s) => s.name).map((skill) => {
            const filled = (skill.level ?? 2) + 1;
            const levelLabel = ["Beginner", "Intermediate", "Advanced", "Expert"][skill.level ?? 2];
            return (
              <div key={skill.id}>
                <div className="flex justify-between items-center">
                  <span className="text-[0.9167em] font-medium text-gray-800">{skill.name}</span>
                  {!hideSkillLevel && <span className="text-[0.75em] text-gray-500">{levelLabel}</span>}
                </div>
                {!hideSkillLevel && (
                  <div className="flex gap-0.5 mt-0.5">
                    {[0, 1, 2, 3].map(i => (
                      <div key={i} className="flex-1 h-1 rounded-full" style={{ backgroundColor: i < filled ? accentColor : accentColor + "33" }} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    ) : null,
    5: project.filter((p) => p.title).length > 0 ? (
      <section key="project" data-section-id="5">
        <SectionTitle><div className="text-[1.25em]">{getSectionTitle(sectionTitles, "project", "Projects")}</div></SectionTitle>
        {project.map((proj) => {
          if (!proj.title) return null;
          return (
            <div key={proj.id} className={compactSpacing ? "mb-2.5" : "mb-4"}>
              <p className="font-bold text-[1.0833em]" style={{ color: "#1e1b4b" }}>
                {proj.title}
                {proj.tech && (
                  <span className="text-[0.8333em] font-normal italic ml-2 text-gray-500">({proj.tech})</span>
                )}
                {proj.url && (
                  <span className="text-[0.8333em] font-normal italic ml-2 text-gray-500">
                    {proj.url}
                  </span>
                )}
              </p>
              {proj.organization && (
                <p className="text-[0.9583em] italic text-gray-600">{proj.organization}</p>
              )}
              {proj.description && (
                <div
                  className="preview mt-1 text-gray-700 text-[1.0em]"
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
      className="w-[794px] min-h-[1123px] mx-auto bg-white text-black p-14 text-[1.0417em] leading-relaxed"
      style={{
        fontFamily: fontFamily || "Georgia, serif",
        fontSize: fontSize ? `${fontSize}px` : "12px",
        padding: margin ? margin.css : undefined,
        lineHeight: compactSpacing ? 1.35 : undefined,
      }}
    >
      {/* TOP ACCENT BAR */}
      <div className="h-1.5 w-full mb-8 rounded-full" style={{ backgroundColor: accentColor }} />

      {/* HEADER */}
      <header className="mb-2">
        <div className="flex items-start justify-between gap-6">
          <div className="flex-1">
            <h1
              className="text-[2.6667em] font-bold leading-tight"
              style={{ color: "#1e1b4b", letterSpacing: "-0.5px" }}
            >
              {firstName} {lastName}
            </h1>
            {role && (
              <p className="text-[1.1667em] mt-1  italic font-bold" style={{ color: accentColor }}>
                {role}
              </p>
            )}
            {contactItems.length > 0 && (
              <p className="mt-2 text-[0.9167em] text-gray-500">
                {contactItems.join("  ·  ")}
              </p>
            )}
          </div>
          {showPhoto && (
            profilePhoto ? (
              <img
                src={profilePhoto}
                alt="Profile"
                style={{
                  width: "90px",
                  height: "90px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: `3px solid ${accentColor}`,
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                data-testid="photo-placeholder"
                className="flex items-center justify-center text-[0.75em] uppercase tracking-wider text-gray-400"
                style={{
                  width: "90px",
                  height: "90px",
                  borderRadius: "50%",
                  border: `2px dashed ${accentColor}`,
                  flexShrink: 0,
                }}
              >
                Photo
              </div>
            )
          )}
        </div>
      </header>

      {/* ORDERED CORE SECTIONS */}
      {orderedIds.map((id) => coreSections[id])}

      {/* CERTIFICATIONS */}
      {certifications.filter((c) => c.name).length > 0 && (
        <>
          <SectionTitle><div className="text-[1.25em]">{getSectionTitle(sectionTitles, "certifications", "Certifications")}</div></SectionTitle>
          <div className="space-y-1.5">
            {certifications.filter((c) => c.name).map((cert) => (
              <div key={cert.id} className="flex justify-between items-baseline">
                <span className="font-bold text-[1.0em]" style={{ color: "#1e1b4b" }}>
                  {cert.name}
                  {cert.issuer && <span className="font-normal italic text-gray-600"> — {cert.issuer}</span>}
                </span>
                {cert.date && <span className="text-[0.875em] text-gray-400">{cert.date}</span>}
              </div>
            ))}
          </div>
        </>
      )}

      {/* LANGUAGES */}
      {languages.filter((l) => l.name).length > 0 && (
        <>
          <SectionTitle><div className="text-[1.25em]">{getSectionTitle(sectionTitles, "languages", "Languages")}</div></SectionTitle>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-gray-700">
            {languages.filter((l) => l.name).map((lang) => (
              <span key={lang.id}>
                <span className="font-bold" style={{ color: "#1e1b4b" }}>{lang.name}</span>
                {lang.proficiency && <span className="italic text-gray-500"> ({lang.proficiency})</span>}
              </span>
            ))}
          </div>
        </>
      )}

      {/* VOLUNTEER */}
      {volunteer.filter((v) => v.role || v.organization).length > 0 && (
        <>
          <SectionTitle><div className="text-[1.25em]">{getSectionTitle(sectionTitles, "volunteer", "Volunteer")}</div></SectionTitle>
          {volunteer.filter((v) => v.role || v.organization).map((vol) => (
            <div key={vol.id} className="mb-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-[1.05em]" style={{ color: "#1e1b4b" }}>{vol.role}</p>
                  {vol.organization && <p className="italic text-gray-600">{vol.organization}</p>}
                </div>
                <span className="text-[0.875em] text-gray-400">
                  {[vol.startDate, vol.endDate].filter(Boolean).join(" — ")}
                </span>
              </div>
              {vol.description && (
                <div
                  className="preview mt-1 text-gray-700 text-[0.9583em]"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(vol.description) }}
                />
              )}
            </div>
          ))}
        </>
      )}

      {/* AWARDS */}
      {awards.filter((a) => a.title).length > 0 && (
        <>
          <SectionTitle><div className="text-[1.25em]">{getSectionTitle(sectionTitles, "awards", "Awards")}</div></SectionTitle>
          <div className="space-y-2">
            {awards.filter((a) => a.title).map((award) => (
              <div key={award.id}>
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-[1.0em]" style={{ color: "#1e1b4b" }}>
                    {award.title}
                    {award.issuer && <span className="font-normal italic text-gray-600"> — {award.issuer}</span>}
                  </span>
                  {award.date && <span className="text-[0.875em] text-gray-400">{award.date}</span>}
                </div>
                {award.description && (
                  <div
                    className="preview mt-0.5 text-gray-700 text-[0.9583em]"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(award.description) }}
                  />
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
};

export default Template3;
  