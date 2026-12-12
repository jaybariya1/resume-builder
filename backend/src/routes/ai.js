import { Router } from "express";
import multer from "multer";
import { HttpError } from "../middleware/errorHandler.js";
import { validateBody } from "../middleware/validate.js";
import {
  summarySchema,
  experienceSchema,
  improveExperienceSchema,
  projectSchema,
  skillsSchema,
  jobTitleSchema,
  parseResumeJsonSchema,
  parseLinkedinSchema,
  parseLinkedinProfileUrl,
} from "../schemas/aiSchemas.js";
import {
  buildSummaryPrompt,
  buildExperiencePrompt,
  buildImproveExperiencePrompt,
  buildProjectPrompt,
  buildSkillsPrompt,
  buildJobTitlePrompt,
  buildParseResumePrompt,
  buildParseLinkedinPrompt,
  formatSkillList,
} from "../services/aiPrompts.js";
import {
  normalizePlainText,
  normalizeHtmlBullets,
  normalizeStringList,
  normalizeEditorResume,
  normalizeSkillGapResume,
} from "../services/aiNormalizers.js";
import { extractTextFromPdfBuffer, MAX_PDF_BYTES } from "../services/pdfParser.js";

const ok = (res, data) => res.status(200).json({ success: true, data });

/**
 * Default LinkedIn fetcher. LinkedIn blocks unauthenticated automated access, and we must not
 * bypass its authentication or anti-bot protections, so no network request is ever made.
 * A real implementation (e.g. user-supplied profile text or an official API) can be injected.
 */
export async function unavailableLinkedinFetcher() {
  throw new HttpError(
    422,
    "LinkedIn profiles cannot be imported automatically because LinkedIn restricts automated access. " +
      "Please download your profile as a PDF (LinkedIn > Resources > Save to PDF) and use the PDF upload instead.",
    "LINKEDIN_UNAVAILABLE"
  );
}

function createUploadMiddleware() {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PDF_BYTES, files: 1, fields: 5, parts: 8 },
    fileFilter(_req, file, cb) {
      const type = (file.mimetype || "").toLowerCase();
      const name = (file.originalname || "").toLowerCase();
      const looksPdf = type === "application/pdf" || (type === "application/octet-stream" && name.endsWith(".pdf"));
      if (!looksPdf) {
        return cb(new HttpError(415, "Only PDF files are supported.", "PDF_INVALID_TYPE"));
      }
      return cb(null, true);
    },
  });
  return upload.single("file");
}

function mapUploadError(err) {
  if (err instanceof HttpError) return err;
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return new HttpError(413, "PDF file exceeds the 10 MB size limit.", "PDF_TOO_LARGE");
    }
    return new HttpError(400, "Invalid file upload.", "INVALID_UPLOAD");
  }
  return err;
}

export function createAiRouter({ requireAuth, aiRateLimiter, gemini, linkedinFetcher = unavailableLinkedinFetcher }) {
  const router = Router();
  const runUpload = createUploadMiddleware();

  router.use(requireAuth, aiRateLimiter);

  router.post("/summary", validateBody(summarySchema), async (req, res) => {
    const text = await gemini.generateText(buildSummaryPrompt(req.body));
    ok(res, normalizePlainText(text));
  });

  router.post("/experience", validateBody(experienceSchema), async (req, res) => {
    const text = await gemini.generateText(buildExperiencePrompt(req.body));
    ok(res, normalizeHtmlBullets(text));
  });

  router.post("/improve-experience", validateBody(improveExperienceSchema), async (req, res) => {
    const text = await gemini.generateText(buildImproveExperiencePrompt(req.body));
    ok(res, normalizeHtmlBullets(text));
  });

  router.post("/project", validateBody(projectSchema), async (req, res) => {
    const text = await gemini.generateText(buildProjectPrompt(req.body));
    ok(res, normalizeHtmlBullets(text));
  });

  router.post("/skills", validateBody(skillsSchema), async (req, res) => {
    const raw = await gemini.generateJson(buildSkillsPrompt(req.body));
    const existing = new Set(
      formatSkillList(req.body.skills, 100)
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    );
    const list = normalizeStringList(raw, { max: 15 }).filter((s) => !existing.has(s.toLowerCase()));
    ok(res, list);
  });

  router.post("/job-title", validateBody(jobTitleSchema), async (req, res) => {
    const raw = await gemini.generateJson(buildJobTitlePrompt(req.body));
    ok(res, normalizeStringList(raw, { max: 10, maxLen: 100 }));
  });

  // Accepts multipart/form-data (field "file" = PDF, optional "format") OR JSON { resumeText, format }.
  router.post(
    "/parse-resume",
    (req, res, next) => {
      if (req.is("multipart/form-data")) {
        return runUpload(req, res, (err) => next(err ? mapUploadError(err) : undefined));
      }
      return validateBody(parseResumeJsonSchema)(req, res, next);
    },
    async (req, res) => {
      let resumeText;
      let format;

      if (req.file) {
        const parsedFormat = parseResumeJsonSchema.shape.format.safeParse(req.body?.format);
        if (!parsedFormat.success) {
          throw new HttpError(400, "format must be 'editor' or 'skill_gap'", "VALIDATION_ERROR");
        }
        format = parsedFormat.data;
        resumeText = (await extractTextFromPdfBuffer(req.file.buffer)).text;
      } else if (req.is("multipart/form-data")) {
        throw new HttpError(400, "A PDF file is required in the 'file' field.", "PDF_MISSING");
      } else {
        ({ resumeText, format } = req.body);
      }

      const raw = await gemini.generateJson(buildParseResumePrompt({ resumeText, format }));
      ok(res, format === "skill_gap" ? normalizeSkillGapResume(raw) : normalizeEditorResume(raw));
    }
  );

  router.post("/parse-linkedin", validateBody(parseLinkedinSchema), async (req, res) => {
    const profileUrl = parseLinkedinProfileUrl(req.body.linkedinUrl);
    if (!profileUrl) {
      throw new HttpError(
        400,
        "linkedinUrl must be a public LinkedIn profile URL like https://www.linkedin.com/in/your-name",
        "VALIDATION_ERROR"
      );
    }

    const profileText = await linkedinFetcher(profileUrl);
    if (typeof profileText !== "string" || profileText.trim().length < 50) {
      throw new HttpError(
        422,
        "The LinkedIn profile could not be read. Please upload your profile as a PDF instead.",
        "LINKEDIN_UNAVAILABLE"
      );
    }

    const raw = await gemini.generateJson(buildParseLinkedinPrompt({ profileText }));
    ok(res, normalizeEditorResume(raw));
  });

  return router;
}
