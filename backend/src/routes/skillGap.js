import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { skillGapAnalyzeSchema } from "../schemas/aiSchemas.js";
import { buildSkillGapPrompt } from "../services/aiPrompts.js";
import { normalizeSkillGapResult } from "../services/aiNormalizers.js";

export function createSkillGapRouter({ requireAuth, aiRateLimiter, gemini }) {
  const router = Router();

  router.use(requireAuth, aiRateLimiter);

  router.post("/analyze", validateBody(skillGapAnalyzeSchema), async (req, res) => {
    const raw = await gemini.generateJson(buildSkillGapPrompt(req.body));
    res.status(200).json({ success: true, data: normalizeSkillGapResult(raw) });
  });

  return router;
}
