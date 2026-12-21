import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";
import { buildSosMessage } from "./notify/message";

describe("HTTP", () => {
  let base = "";
  let close: () => void = () => {};

  beforeAll(async () => {
    const app = createApp({ startedAt: new Date(), dbConfigured: false, notifier: "console", jobs: () => [] });
    await new Promise<void>((resolve) => {
      const server = app.listen(0, () => {
        base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
        close = () => server.close();
        resolve();
      });
    });
  });
  afterAll(() => close());

  it("/health", async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("/api/v1/status 는 DB 설정 여부를 알려 줌", async () => {
    const body = (await (await fetch(`${base}/api/v1/status`)).json()) as { db: string; jobs: unknown[] };
    expect(body.db).toBe("not_configured");
    expect(body.jobs).toEqual([]);
  });

  it("없는 경로는 404 JSON", async () => {
    const res = await fetch(`${base}/nope`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "NOT_FOUND" });
  });
});

describe("SOS 문구", () => {
  it("도움 요청과 위치", () => {
    const m = buildSosMessage({
      alertId: "a9",
      recipientId: "u",
      ownerNickname: "도윤",
      kind: "sos",
      sentAt: "",
      address: "서울 마포구 월드컵로 212",
      targets: [],
    });
    expect(m).toEqual({
      title: "도윤님이 도움을 요청했어요",
      body: "위치: 서울 마포구 월드컵로 212 · 눌러서 확인하기",
      url: "/alerts/a9",
    });
  });
});
