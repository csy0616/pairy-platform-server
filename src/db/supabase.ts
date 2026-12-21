import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** service_role 키로 만드는 서버 전용 클라이언트 (로그인 세션 없음) */
export function createServiceClient(url: string, serviceRoleKey: string): SupabaseClient {
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
