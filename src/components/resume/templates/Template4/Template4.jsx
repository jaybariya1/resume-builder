import React from "react";
import { sanitizeHtml } from "../../../../lib/sanitizeHtml";
import { normalizeResumeData, getSectionTitle, resolveStepOrder, parsePageMargin } from "../../../../lib/resumeSchema";

const Template4 = ({ data, accentColor = "#16a34a", previewId }) => {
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
    stepOrder,
    compactSpacing,
    pageMargin,
    twoColumnSkills,
  } = normalizeResumeData(data);

  const contactItems = [email, phone, location, linkedin, github, portfolio, website].filter(Boolean);
  const orderedIds = resolveStepOrder(stepOrder);
  const margin = parsePageMargin(pageMargin);

  const coreSections = {
    1: summary ? (
      <section key="summary" data-section-id="1">
        <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-2" style={{ color: accentColor }}>
          {getSectionTitle(sectionTitles, "summary", "About")}
        </h2>
        <div
          className="text-gray-700 preview pl-3 border-l-2"
          style={{ borderColor: accentColor + "55" }}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(summary) }}
        />
      </section>
    ) : null,
    2: experience.filter((e) => e.title || e.company).length > 0 ? (
      <section key="experience" data-section-id="2">
        <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-3" style={{ color: accentColor }}>
          {getSectionTitle(sectionTitles, "experience", "Experience")}
        </h2>
        {experience.map((exp) => {
          if (!exp.title && !exp.company) return null;
          return (
            <div
              key={exp.id}
              className={`${compactSpacing ? "mb-2.5" : "mb-4"} pl-3 border-l-2`}
              style={{ borderColor: accentColor + "55" }}
            >
              <div className="flex justify-between items-baseline">
                <p className="font-bold text-[1.0833em] text-gray-900">{exp.title}</p>
                <span className="text-[0.8333em] text-gray-400 whitespace-nowrap ml-4">
                  {exp.startDate}{exp.startDate && " – "}{exp.current ? "Present" : exp.endDate}
                </span>
              </div>
              <p className="text-[0.9583em] font-semibold" style={{ color: accentColor }}>
                {exp.company}{exp.location ? ` · ${exp.location}` : ""}
              </p>
              {exp.description && (
                <div
                  className="preview mt-1.5 text-gray-600 text-[1.0em]"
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
        <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-3" style={{ color: accentColor }}>
          {getSectionTitle(sectionTitles, "education", "Education")}
        </h2>
        {education.map((edu) => {
          if (!edu.degree && !edu.school) return null;
          return (
            <div
              key={edu.id}
              className={`${compactSpacing ? "mb-2" : "mb-3"} pl-3 border-l-2`}
              style={{ borderColor: accentColor + "55" }}
            >
              <div className="flex justify-between items-baseline">
                <p className="font-bold text-[1.0833em] text-gray-900">{edu.degree}</p>
                {edu.graduationDate && (
                  <span className="text-[0.8333em] text-gray-400 ml-4">{edu.graduationDate}</span>
                )}
              </div>
              <p className="text-[0.9583em]" style={{ color: accentColor }}>
                {edu.school}{edu.location ? ` · ${edu.location}` : ""}
              </p>
              {edu.description && (
                <div
                  className="preview mt-1 text-gray-600 text-[1.0em]"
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
        <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-2" style={{ color: accentColor }}>
          {getSectionTitle(sectionTitles, "skills", "Skills")}
        </h2>
        <div
          data-skills-columns={twoColumnSkills ? "2" : "1"}
          className={twoColumnSkills ? "grid grid-cols-2 gap-x-6 gap-y-1.5 pl-3" : "space-y-1.5 pl-3"}
        >
          {skills
            .filter((s) => s.name)
            .map((skill) => {
              const filled = (skill.level ?? 2) + 1;
              const levelLabel = ["Beginner", "Intermediate", "Advanced", "Expert"][skill.level ?? 2];
              return (
                <div key={skill.id}>
                  <div className="flex justify-between items-center">
                    <span className="text-[0.9167em] font-medium" style={{ color: accentColor }}>{skill.name}</span>
                    {!hideSkillLevel && <span className="text-[0.75em]" style={{ color: accentColor }}>{levelLabel}</span>}
                  </div>
                  {!hideSkillLevel && (
                    <div className="flex gap-0.5 mt-0.5">
                      {[0, 1, 2, 3].map(i => (
                        <div key={i} className="flex-1 h-1 rounded-full" style={{ backgroundColor: i < filled ? accentColor : accentColor + "30" }} />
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
        <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-3" style={{ color: accentColor }}>
          {getSectionTitle(sectionTitles, "project", "Projects")}
        </h2>
        {project.map((proj) => {
          if (!proj.title) return null;
          return (
            <div
              key={proj.id}
              className={`${compactSpacing ? "mb-2" : "mb-3"} pl-3 border-l-2`}
              style={{ borderColor: accentColor + "55" }}
            >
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
              {proj.organization && (
                <p className="text-[0.9583em] font-semibold" style={{ color: accentColor }}>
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
      className="w-[794px] min-h-[1123px] mx-auto bg-white text-black text-[1.0417em] leading-relaxed"
      style={{
        fontFamily: fontFamily || "'Helvetica Neue', Arial, sans-serif",
        fontSize: fontSize ? `${fontSize}px` : "12px",
        lineHeight: compactSpacing ? 1.35 : undefined,
      }}
    >
      {/* HEADER BAND */}
      <header
        className="px-10 pt-10 pb-6"
        style={{
          backgroundColor: accentColor + "12",
          ...(margin ? { paddingLeft: `${margin.paddingX}px`, paddingRight: `${margin.paddingX}px`, paddingTop: `${margin.paddingY}px` } : {}),
        }}
      >
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-[2.8333em] font-black leading-none" style={{ color: accentColor }}>
              {firstName}{" "}
              <span style={{ color: accentColor }}>{lastName}</span>
            </h1>
            {role && (
              <p className="mt-1.5 text-[1.0833em] font-semibold" style={{ color: accentColor }}>
                {role}
              </p>
            )}
          </div>
          {contactItems.length > 0 && (
            <div className="text-right text-[0.9167em] text-gray-600 flex flex-col gap-0.5">
              {email && <span>{email}</span>}
              {phone && <span>{phone}</span>}
              {location && <span>{location}</span>}
              {linkedin && <span>{linkedin}</span>}
              {github && <span>{github}</span>}
              {(portfolio || website) && <span>{portfolio || website}</span>}
            </div>
          )}
        </div>
        {/* green rule */}
        <div className="mt-5 h-[3px] rounded-full" style={{ backgroundColor: accentColor }} />
      </header>

      {/* BODY */}
      <div
        className={`px-10 py-6 flex flex-col ${compactSpacing ? "gap-3" : "gap-5"}`}
        style={margin ? { paddingLeft: `${margin.paddingX}px`, paddingRight: `${margin.paddingX}px`, paddingBottom: `${margin.paddingY}px` } : undefined}
      >
        {orderedIds.map((id) => coreSections[id])}

        {/* Certifications */}
        {certifications.filter((c) => c.name).length > 0 && (
          <section>
            <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-2" style={{ color: accentColor }}>
              {getSectionTitle(sectionTitles, "certifications", "Certifications")}
            </h2>
            <div className="space-y-1.5 pl-3 border-l-2" style={{ borderColor: accentColor + "55" }}>
              {certifications.filter((c) => c.name).map((cert) => (
                <div key={cert.id} className="flex justify-between items-baseline">
                  <span className="font-bold text-gray-900">
                    {cert.name}
                    {cert.issuer && <span className="font-normal text-gray-600"> · {cert.issuer}</span>}
                  </span>
                  {cert.date && <span className="text-[0.8333em] text-gray-400">{cert.date}</span>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Languages */}
        {languages.filter((l) => l.name).length > 0 && (
          <section>
            <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-2" style={{ color: accentColor }}>
              {getSectionTitle(sectionTitles, "languages", "Languages")}
            </h2>
            <div className="flex flex-wrap gap-x-6 gap-y-1 pl-3 text-gray-700">
              {languages.filter((l) => l.name).map((lang) => (
                <span key={lang.id}>
                  <span className="font-semibold" style={{ color: accentColor }}>{lang.name}</span>
                  {lang.proficiency && <span className="text-gray-500"> ({lang.proficiency})</span>}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Volunteer */}
        {volunteer.filter((v) => v.role || v.organization).length > 0 && (
          <section>
            <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-2" style={{ color: accentColor }}>
              {getSectionTitle(sectionTitles, "volunteer", "Volunteer")}
            </h2>
            {volunteer.filter((v) => v.role || v.organization).map((vol) => (
              <div key={vol.id} className="mb-3 pl-3 border-l-2" style={{ borderColor: accentColor + "55" }}>
                <div className="flex justify-between items-baseline">
                  <p className="font-bold text-gray-900">{vol.role}</p>
                  <span className="text-[0.8333em] text-gray-400">
                    {[vol.startDate, vol.endDate].filter(Boolean).join(" – ")}
                  </span>
                </div>
                {vol.organization && <p className="text-[0.9583em] font-semibold" style={{ color: accentColor }}>{vol.organization}</p>}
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
            <h2 className="text-[0.8333em] uppercase tracking-[0.18em] font-bold mb-2" style={{ color: accentColor }}>
              {getSectionTitle(sectionTitles, "awards", "Awards")}
            </h2>
            <div className="space-y-1.5 pl-3 border-l-2" style={{ borderColor: accentColor + "55" }}>
              {awards.filter((a) => a.title).map((award) => (
                <div key={award.id}>
                  <div className="flex justify-between items-baseline">
                    <span className="font-bold text-gray-900">
                      {award.title}
                      {award.issuer && <span className="font-normal text-gray-600"> · {award.issuer}</span>}
                    </span>
                    {award.date && <span className="text-[0.8333em] text-gray-400">{award.date}</span>}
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

export default Template4;
