import type { PushDelivery } from "../db/alertsRepo";

export type PushMessage = {
  title: string;
  body: string;
  /** 알림을 누르면 열 화면 (웹 경로. 앱은 같은 경로를 딥링크로 씀) */
  url: string;
};

/** 받는 사람 폰에 뜰 문구. 웹 14_danger_alert 화면 문구와 맞춤 */
export function buildSosMessage(d: PushDelivery): PushMessage {
  const title = d.kind === "sos" ? `${d.ownerNickname}님이 도움을 요청했어요` : `${d.ownerNickname}님의 낙상이 감지됐어요`;
  const body = d.address ? `위치: ${d.address} · 눌러서 확인하기` : "눌러서 상태를 확인해 주세요";
  return { title, body, url: `/alerts/${d.alertId}` };
}
