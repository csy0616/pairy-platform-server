import express, { type Express } from "express";
import type { JobStatus } from "./jobs/scheduler";

export type AppDeps = {
  startedAt: Date;
  dbConfigured: boolean;
  notifier: string;
  jobs: () => JobStatus[];
};

/** HTTP 앱. 지금은 상태 확인용이고, 키링 · 앱 전용 API가 생기면 여기에 라우터를 붙입니다. */
export function createApp(deps: AppDeps): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  // 배포 환경(Render · Fly · Docker)의 헬스 체크용
  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/v1/status", (_req, res) => {
    res.json({
      service: "pairy-server",
      uptimeSec: Math.round((Date.now() - deps.startedAt.getTime()) / 1000),
      db: deps.dbConfigured ? "configured" : "not_configured",
      notifier: deps.notifier,
      jobs: deps.jobs(),
    });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "NOT_FOUND" });
  });

  return app;
}
