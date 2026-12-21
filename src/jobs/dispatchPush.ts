import type { AlertsRepo } from "../db/alertsRepo";
import { buildSosMessage, type Notifier } from "../notify/notifier";

export type DispatchResult = { sent: number; failed: number };

/**
 * 전송된 SOS를 받는 사람들에게 푸시로 보냅니다.
 * - 보낸 뒤에만 pushed_at을 기록 → 서버가 중간에 죽어도 다음 회차에 다시 보냄 (최소 1번 전달)
 * - 한 명이 실패해도 나머지는 계속 보냄
 */
export async function dispatchPendingPushes(
  repo: AlertsRepo,
  notifier: Notifier,
  limit = 50,
  onError: (msg: string) => void = console.error,
): Promise<DispatchResult> {
  const deliveries = await repo.pendingPushDeliveries(limit);
  const result: DispatchResult = { sent: 0, failed: 0 };

  for (const d of deliveries) {
    try {
      await notifier.sendSos(d, buildSosMessage(d));
      await repo.markPushDelivered(d.alertId, d.recipientId);
      result.sent += 1;
    } catch (err) {
      result.failed += 1;
      onError(`[push] ${d.alertId} → ${d.recipientId} 실패: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return result;
}
