import type { SupabaseClient } from "@supabase/supabase-js";
import type { AlertKind } from "../types";

export type PushTarget = { token: string; platform: "web" | "ios" | "android" | "expo" };

/** 보내야 할 SOS 푸시 한 건 (알림 1개 × 받는 사람 1명) */
export type PushDelivery = {
  alertId: string;
  recipientId: string;
  ownerNickname: string;
  kind: AlertKind;
  sentAt: string;
  address: string | null;
  targets: PushTarget[];
};

/** 잡(job)이 DB에 바라는 것. 테스트에서는 가짜 구현으로 바꿔 끼웁니다. */
export interface AlertsRepo {
  /** 대기 시간 + 30초가 지난 카운트다운을 자동 전송하고, 처리한 개수를 돌려줌 */
  flushExpiredCountdowns(): Promise<number>;
  /** 전송(sent)됐지만 아직 푸시를 안 보낸 받는 사람 목록 */
  pendingPushDeliveries(limit: number): Promise<PushDelivery[]>;
  markPushDelivered(alertId: string, recipientId: string): Promise<void>;
}

type PendingRow = {
  alert_id: string;
  recipient_id: string;
  owner_nickname: string;
  kind: AlertKind;
  sent_at: string;
  address: string | null;
  targets: PushTarget[] | null;
};

/** supabase/migrations/20261221000000_server_push.sql 의 함수들을 부릅니다 */
export function createSupabaseAlertsRepo(db: SupabaseClient): AlertsRepo {
  return {
    async flushExpiredCountdowns() {
      const { data, error } = await db.rpc("flush_expired_countdowns");
      if (error) throw new Error(`flush_expired_countdowns: ${error.message}`);
      return typeof data === "number" ? data : 0;
    },

    async pendingPushDeliveries(limit) {
      const { data, error } = await db.rpc("pending_push_deliveries", { p_limit: limit });
      if (error) throw new Error(`pending_push_deliveries: ${error.message}`);
      return ((data ?? []) as PendingRow[]).map((r) => ({
        alertId: r.alert_id,
        recipientId: r.recipient_id,
        ownerNickname: r.owner_nickname,
        kind: r.kind,
        sentAt: r.sent_at,
        address: r.address,
        targets: r.targets ?? [],
      }));
    },

    async markPushDelivered(alertId, recipientId) {
      const { error } = await db.rpc("mark_push_delivered", { p_alert_id: alertId, p_user_id: recipientId });
      if (error) throw new Error(`mark_push_delivered: ${error.message}`);
    },
  };
}
