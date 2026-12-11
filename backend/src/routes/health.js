import { Router } from "express";

export function createHealthRouter({ requireAuth }) {
  const router = Router();

  // Public health check endpoint
  router.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "skillsync-ai-backend",
      timestamp: new Date().toISOString(),
    });
  });

  // Protected endpoint to verify Supabase JWT authentication middleware
  router.get("/auth/me", requireAuth, (req, res) => {
    res.status(200).json({
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
      },
    });
  });

  return router;
}
