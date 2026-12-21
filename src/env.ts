import { z } from "zod";

// 서버 전용 환경 변수. service_role 키는 RLS를 무시하는 관리자 키라 웹(NEXT_PUBLIC_)에 절대 넣지 않습니다.
const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  SUPABASE_URL: z.string().trim().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().optional(),
  /** 앱이 꺼져 끝나지 못한 카운트다운을 확인하는 주기 (pg_cron을 못 쓸 때의 백업) */
  FLUSH_INTERVAL_MS: z.coerce.number().int().min(1000).default(15_000),
  /** SOS 푸시를 보낼 대상이 있는지 확인하는 주기 */
  PUSH_INTERVAL_MS: z.coerce.number().int().min(500).default(3_000),
  /** 알림 발송 방식. 지금은 로그만 남기는 console, 나중에 expo / fcm / webpush 추가 */
  NOTIFIER: z.enum(["console"]).default("console"),
});

export type Env = z.infer<typeof EnvSchema> & { dbConfigured: boolean };

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`환경 변수가 올바르지 않습니다:\n${issues}`);
  }
  const env = parsed.data;
  const dbConfigured = Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
  return { ...env, dbConfigured };
}
