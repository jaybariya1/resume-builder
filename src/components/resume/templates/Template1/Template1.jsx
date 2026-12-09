import React from "react";
import { Phone, Mail, MapPin } from "lucide-react";
import { sanitizeHtml } from "../../../../lib/sanitizeHtml";
import { normalizeResumeData, getSectionTitle, resolveStepOrder, parsePageMargin } from "../../../../lib/resumeSchema";

const Template1 = ({ data, previewId }) => {
  const {
    firstName,
    lastName,
    email,
    phone,
    fullLocation,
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
    fontFamily,
    fontSize,
    sectionTitles,
    stepOrder,
    compactSpacing,
    pageMargin,
    twoColumnSkills,
  } = normalizeResumeData(data);

  const hasContact = phone || email || fullLocation || linkedin || github || portfolio || website;
  const hasName = firstName || lastName;
  const orderedIds = resolveStepOrder(stepOrder);
  const margin = parsePageMargin(pageMargin);
  const secMb = compactSpacing ? "mb-3" : "mb-5";
  const itemSpace = compactSpacing ? "space-y-2" : "space-y-4";

  // Deduplicate skills by name
  const uniqueSkills = skills.filter((s, i, arr) =>
    s.name && arr.findIndex(x => x.name === s.name) === i
  );

  const coreSections = {
    1: summary ? (
      <section key="summary" data-section-id="1" className={secMb}>
        <SectionTitle>{getSectionTitle(sectionTitles, "summary", "About Me")}</SectionTitle>
        <div
          className="text-[0.9583em] leading-[1.7] text-black preview"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(summary) }}
        />
      </section>
    ) : null,
    2: experience.filter(e => e.title || e.company).length > 0 ? (
      <section key="experience" data-section-id="2" className={secMb}>
        <SectionTitle>{getSectionTitle(sectionTitles, "experience", "Work Experience")}</SectionTitle>
        <div className={itemSpace}>
          {experience.map((exp) => {
            if (!exp.title && !exp.company) return null;
            const dateRange = [
              exp.startDate,
              exp.startDate && (exp.endDate || exp.current) ? "-" : null,
              exp.current ? "Present" : exp.endDate,
            ].filter(Boolean).join(" ");
            return (
              <div key={exp.id}>
                <p className="text-[0.875em] text-black/60 mb-0.5 tracking-wide">
                  {[exp.company, dateRange].filter(Boolean).join(" | ")}
                </p>
                <p className="text-[1.0em] font-bold text-black">{exp.title}</p>
                {exp.description && (
                  <div
                    className="mt-1 text-[0.9583em] leading-[1.65] text-black preview"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(exp.description) }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>
    ) : null,
    3: education.filter(e => e.degree || e.school).length > 0 ? (
      <section key="education" data-section-id="3" className={secMb}>
        <SectionTitle>{getSectionTitle(sectionTitles, "education", "Education")}</SectionTitle>
        <div className={itemSpace}>
          {education.map((edu) => {
            if (!edu.degree && !edu.school) return null;
            return (
              <div key={edu.id}>
                <p className="text-[0.875em] text-black/60 mb-0.5 tracking-wide">
                  {[edu.school, edu.graduationDate || edu.startDate].filter(Boolean).join(" | ")}
                </p>
                <p className="text-[1.0em] font-bold text-black">{edu.degree}</p>
                {edu.description && (
                  <div
                    className="mt-1 text-[0.9583em] leading-[1.65] text-black preview"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(edu.description) }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>
    ) : null,
    4: uniqueSkills.length > 0 ? (
      <section key="skills" data-section-id="4" className={secMb}>
        <SectionTitle>{getSectionTitle(sectionTitles, "skills", "Skills")}</SectionTitle>
        <div
          data-skills-columns={twoColumnSkills ? "2" : "3"}
          className={`grid ${twoColumnSkills ? "grid-cols-2" : "grid-cols-3"} gap-x-4 gap-y-1.5`}
        >
          {uniqueSkills.map((skill) => (
            <div key={skill.id} className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-black flex-shrink-0" />
              <span className="text-[0.9583em] text-black">{skill.name}</span>
            </div>
          ))}
        </div>
      </section>
    ) : null,
    5: project.filter(p => p.title).length > 0 ? (
      <section key="project" data-section-id="5" className={secMb}>
        <SectionTitle>{getSectionTitle(sectionTitles, "project", "Projects")}</SectionTitle>
        <div className={itemSpace}>
          {project.map((proj) => {
            if (!proj.title) return null;
            const dateRange = [
              proj.startDate,
              proj.startDate && (proj.endDate || proj.current) ? "-" : null,
              proj.current ? "Present" : proj.endDate,
            ].filter(Boolean).join(" ");
            return (
              <div key={proj.id}>
                <p className="text-[0.875em] text-black/60 mb-0.5 tracking-wide">
                  {[proj.organization, dateRange].filter(Boolean).join(" | ")}
                </p>
                <p className="text-[1.0em] font-bold text-black">
                  {proj.title}
                  {proj.tech && (
                    <span className="text-[0.8333em] font-normal italic text-black/60 ml-2">({proj.tech})</span>
                  )}
                  {proj.url && (
                    <span className="text-[0.8333em] font-normal text-black/50 ml-2">{proj.url}</span>
                  )}
                </p>
                {proj.description && (
                  <div
                    className="mt-1 text-[0.9583em] leading-[1.65] text-black preview"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(proj.description) }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>
    ) : null,
  };

  return (
    <main
      id={previewId}
      data-compact={compactSpacing ? "true" : undefined}
      className="w-[794px] min-h-[1123px] mx-auto bg-white text-black flex flex-col"
      style={{
        fontFamily: fontFamily || "'Arial', 'Helvetica Neue', sans-serif",
        fontSize: fontSize ? `${fontSize}px` : "12px",
        lineHeight: compactSpacing ? 1.35 : undefined,
      }}
    >
      {/* ── HEADER ──────────────────────────────────────────── */}
      <header
        className="px-18 pt-12 pb-0 text-center"
        style={margin ? { paddingLeft: `${margin.paddingX}px`, paddingRight: `${margin.paddingX}px`, paddingTop: `${margin.paddingY}px` } : undefined}
      >
        {hasName && (
          <h1 className="text-[3.1667em] font-black tracking-[0.14em] uppercase text-black leading-none mb-1.5">
            {firstName} {lastName}
          </h1>
        )}
        {role && (
          <p className="text-[1.0417em] font-normal tracking-[0.06em] text-black mb-5">
            {role}
          </p>
        )}

        {/* Top divider */}
        <div className="border-t border-black mb-4" />

        {/* Contact row */}
        {hasContact && (
          <div className="flex items-center justify-center gap-8 text-[0.9167em] text-black mb-4">
            {phone && (
              <span className="flex items-center gap-1.5">
                <Phone size={10} strokeWidth={2.5} />
                {phone}
              </span>
            )}
            {email && (
              <span className="flex items-center gap-1.5">
                <Mail size={10} strokeWidth={2.5} />
                {email}
              </span>
            )}
            {fullLocation && (
              <span className="flex items-center gap-1.5">
                <MapPin size={10} strokeWidth={2.5} />
                {fullLocation}
              </span>
            )}
            {linkedin && (
              <span className="flex items-center gap-1.5">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>
                {linkedin}
              </span>
            )}
            {github && (
              <span className="flex items-center gap-1.5">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22"/></svg>
                {github}
              </span>
            )}
            {portfolio && (
              <span className="flex items-center gap-1.5">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/></svg>
                {portfolio}
              </span>
            )}
          </div>
        )}

        {/* Bottom divider */}
        <div className="border-t border-black" />
      </header>

      {/* ── BODY ────────────────────────────────────────────── */}
      <div
        className="px-18 pt-5 flex-1"
        style={margin ? { paddingLeft: `${margin.paddingX}px`, paddingRight: `${margin.paddingX}px`, paddingBottom: `${margin.paddingY}px` } : undefined}
      >
        {orderedIds.map((id) => coreSections[id])}

        {/* ── CERTIFICATIONS ── */}
        {certifications.filter((c) => c.name).length > 0 && (
          <section className={secMb}>
            <SectionTitle>{getSectionTitle(sectionTitles, "certifications", "Certifications")}</SectionTitle>
            <div className="space-y-1.5">
              {certifications.filter((c) => c.name).map((cert) => (
                <div key={cert.id} className="flex justify-between items-baseline text-[0.9583em]">
                  <span className="font-bold text-black">
                    {cert.name}
                    {cert.issuer && <span className="font-normal text-black/70"> — {cert.issuer}</span>}
                  </span>
                  {cert.date && <span className="text-[0.875em] text-black/60">{cert.date}</span>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── LANGUAGES ── */}
        {languages.filter((l) => l.name).length > 0 && (
          <section className="mb-5">
            <SectionTitle>{getSectionTitle(sectionTitles, "languages", "Languages")}</SectionTitle>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-[0.9583em] text-black">
              {languages.filter((l) => l.name).map((lang) => (
                <span key={lang.id}>
                  <span className="font-bold">{lang.name}</span>
                  {lang.proficiency && <span className="text-black/60"> ({lang.proficiency})</span>}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* ── VOLUNTEER ── */}
        {volunteer.filter((v) => v.role || v.organization).length > 0 && (
          <section className="mb-5">
            <SectionTitle>{getSectionTitle(sectionTitles, "volunteer", "Volunteer")}</SectionTitle>
            <div className="space-y-3">
              {volunteer.filter((v) => v.role || v.organization).map((vol) => (
                <div key={vol.id}>
                  <p className="text-[0.875em] text-black/60 mb-0.5 tracking-wide">
                    {[vol.organization, [vol.startDate, vol.endDate].filter(Boolean).join(" - ")].filter(Boolean).join(" | ")}
                  </p>
                  <p className="text-[1.0em] font-bold text-black">{vol.role}</p>
                  {vol.description && (
                    <div
                      className="mt-1 text-[0.9583em] leading-[1.65] text-black preview"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(vol.description) }}
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── AWARDS ── */}
        {awards.filter((a) => a.title).length > 0 && (
          <section className="mb-8">
            <SectionTitle>{getSectionTitle(sectionTitles, "awards", "Awards")}</SectionTitle>
            <div className="space-y-2">
              {awards.filter((a) => a.title).map((award) => (
                <div key={award.id}>
                  <div className="flex justify-between items-baseline">
                    <span className="text-[1.0em] font-bold text-black">
                      {award.title}
                      {award.issuer && <span className="font-normal text-black/70"> — {award.issuer}</span>}
                    </span>
                    {award.date && <span className="text-[0.875em] text-black/60">{award.date}</span>}
                  </div>
                  {award.description && (
                    <div
                      className="mt-0.5 text-[0.9583em] text-black/80 preview"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(award.description) }}
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

      </div>

      {/* ── DARK FOOTER BAR ─────────────────────────────────── */}
      <footer className="h-7 bg-[#1c1c1c] mt-auto" />
    </main>
  );
};

function SectionTitle({ children }) {
  return (
    <div className="mb-3">
      <h2 className="text-[1.0417em] font-black tracking-[0.12em] uppercase text-black mb-1.5">
        {children}
      </h2>
      <div className="border-t border-black" />
    </div>
  );
}

export default Template1;
