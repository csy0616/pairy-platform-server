import { describe, expect, it } from "vitest";
import type { AlertsRepo, PushDelivery } from "../db/alertsRepo";
import type { Notifier } from "../notify/notifier";
import { dispatchPendingPushes } from "./dispatchPush";

const delivery = (recipientId: string): PushDelivery => ({
  alertId: "a1",
  recipientId,
  ownerNickname: "민지",
  kind: "fall",
  sentAt: "2026-12-21T05:00:00Z",
  address: null,
  targets: [{ token: "t", platform: "expo" }],
});

function fakeRepo(items: PushDelivery[]) {
  const marked: string[] = [];
  const repo: AlertsRepo = {
    flushExpiredCountdowns: async () => 0,
    pendingPushDeliveries: async () => items,
    markPushDelivered: async (_alertId, recipientId) => {
      marked.push(recipientId);
    },
  };
  return { repo, marked };
}

describe("dispatchPendingPushes", () => {
  it("보낸 사람만 pushed_at 기록", async () => {
    const { repo, marked } = fakeRepo([delivery("u1"), delivery("u2")]);
    const titles: string[] = [];
    const notifier: Notifier = {
      name: "test",
      sendSos: async (_d, m) => {
        titles.push(m.title);
      },
    };
    const r = await dispatchPendingPushes(repo, notifier);
    expect(r).toEqual({ sent: 2, failed: 0 });
    expect(marked).toEqual(["u1", "u2"]);
    expect(titles[0]).toBe("민지님의 낙상이 감지됐어요");
  });

  it("한 명이 실패해도 나머지는 보내고, 실패한 사람은 다음에 다시 보내도록 기록하지 않음", async () => {
    const { repo, marked } = fakeRepo([delivery("u1"), delivery("bad"), delivery("u3")]);
    const errors: string[] = [];
    const notifier: Notifier = {
      name: "test",
      sendSos: async (d) => {
        if (d.recipientId === "bad") throw new Error("token expired");
      },
    };
    const r = await dispatchPendingPushes(repo, notifier, 50, (m) => errors.push(m));
    expect(r).toEqual({ sent: 2, failed: 1 });
    expect(marked).toEqual(["u1", "u3"]);
    expect(errors[0]).toContain("token expired");
  });
});
