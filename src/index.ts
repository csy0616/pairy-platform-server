import { createApp } from "./app";
import { createSupabaseAlertsRepo } from "./db/alertsRepo";
import { createServiceClient } from "./db/supabase";
import { loadEnv } from "./env";
import { dispatchPendingPushes } from "./jobs/dispatchPush";
import { Scheduler } from "./jobs/scheduler";
import { createNotifier } from "./notify/notifier";

// apps/server/.env 가 있으면 읽기 (Node 20.12+ 기본 기능, 파일이 없으면 무시)
try {
  process.loadEnvFile(".env");
} catch {
  /* .env 없음: 배포 환경 변수 사용 */
}

const env = loadEnv();
const notifier = createNotifier(env.NOTIFIER);
const scheduler = new Scheduler();

if (env.dbConfigured) {
  const repo = createSupabaseAlertsRepo(createServiceClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!));

  // 1) 앱 · 키링이 꺼져서 끝나지 못한 카운트다운을 자동 전송 (pg_cron 백업)
  scheduler.every("flush-countdowns", env.FLUSH_INTERVAL_MS, async () => {
    const n = await repo.flushExpiredCountdowns();
    if (n > 0) console.log(`[flush] 자동 전송 ${n}건`);
  });

  // 2) 전송된 SOS를 받는 사람들에게 푸시
  scheduler.every("dispatch-push", env.PUSH_INTERVAL_MS, async () => {
    const r = await dispatchPendingPushes(repo, notifier);
    if (r.sent || r.failed) console.log(`[push] 보냄 ${r.sent} · 실패 ${r.failed}`);
  });
} else {
  console.warn("[server] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 없어 작업(job) 없이 실행합니다. (.env.example 참고)");
}

const app = createApp({
  startedAt: new Date(),
  dbConfigured: env.dbConfigured,
  notifier: notifier.name,
  jobs: () => scheduler.status(),
});

const server = app.listen(env.PORT, () => {
  console.log(`[server] http://localhost:${env.PORT}  (notifier=${notifier.name})`);
  scheduler.start();
});

function shutdown(signal: string) {
  console.log(`[server] ${signal} 받음, 종료합니다`);
  scheduler.stop();
  server.close(() => process.exit(0));
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
