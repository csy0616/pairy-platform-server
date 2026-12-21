import type { PushDelivery } from "../db/alertsRepo";
import { buildSosMessage, type PushMessage } from "./message";

/**
 * 알림 발송 방식을 갈아 끼우는 자리.
 * 지금은 ConsoleNotifier(로그만)이고, 앱 단계에서 아래를 추가합니다.
 *   - ExpoNotifier : React Native(Expo) 앱 푸시
 *   - WebPushNotifier : 브라우저 웹 푸시 (VAPID)
 *   - SmsNotifier : 문자 (보호자 알림 수단이 정해지면)
 */
export interface Notifier {
  readonly name: string;
  sendSos(delivery: PushDelivery, message: PushMessage): Promise<void>;
}

export class ConsoleNotifier implements Notifier {
  readonly name = "console";
  constructor(private readonly log: (line: string) => void = console.log) {}

  async sendSos(d: PushDelivery, m: PushMessage): Promise<void> {
    const where = d.targets.length ? d.targets.map((t) => t.platform).join(",") : "기기 없음(앱 실시간 알림만)";
    this.log(`[push:console] → ${d.recipientId} (${where}) "${m.title}" ${m.url}`);
  }
}

export function createNotifier(kind: "console"): Notifier {
  switch (kind) {
    case "console":
      return new ConsoleNotifier();
  }
}

export { buildSosMessage };
