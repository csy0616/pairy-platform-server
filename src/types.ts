// DB(pairy-platform/supabase/migrations)와 맞춘 값.
// 웹 저장소의 packages/shared/src/types.ts 와 같아야 합니다. 한쪽을 바꾸면 다른 쪽도 같이 바꿔 주세요.

/** emergency_alerts.kind */
export type AlertKind = "fall" | "sos";

/** emergency_alerts.status */
export type AlertStatus = "countdown" | "cancelled" | "sent" | "resolved";
