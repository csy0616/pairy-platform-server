# Pairy Platform Server (페어리 서버)

ESP32-C3 키링 **페어리**의 백엔드 서버입니다. 웹 · DB는 [csy0616/pairy-platform](https://github.com/csy0616/pairy-platform)에 있습니다.

Node.js · Express 5 · TypeScript · Supabase(service_role)

## 하는 일

브라우저나 키링이 할 수 없는 일, 즉 **아무도 화면을 보고 있지 않을 때** 필요한 일을 합니다.

| 작업 | 주기 | 내용 |
|---|---|---|
| `flush-countdowns` | 15초 | 폰 · 키링이 꺼져 끝나지 못한 낙상 카운트다운을 대기 시간 + 30초 뒤 자동 전송 (pg_cron 백업) |
| `dispatch-push` | 3초 | 전송된 SOS를 받는 사람들에게 푸시. 보낸 사람만 기록해서 서버가 죽어도 다시 보냄 |

| HTTP | 내용 |
|---|---|
| `GET /health` | `{ "ok": true }` (배포 헬스 체크용) |
| `GET /api/v1/status` | DB 설정 여부, 알림 방식, 작업별 실행 횟수 · 마지막 오류 |

## 실행

```bash
npm install
cp .env.example .env     # Windows: Copy-Item .env.example .env
npm run dev              # http://localhost:4000/api/v1/status
```

`.env`에 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`가 없으면 작업 없이 `/health`만 응답합니다.
값을 넣으면 `/api/v1/status`의 `db`가 `configured`로 바뀌고 작업 2개가 돌아갑니다.

| 명령 | 하는 일 |
|---|---|
| `npm test` | 테스트 (vitest) |
| `npm run typecheck` | 타입 검사 |
| `npm run build` | `dist/index.js` 빌드 |
| `npm start` | 빌드한 서버 실행 |

## 먼저 필요한 것 (DB)

Supabase에 웹 저장소의 SQL이 실행돼 있어야 합니다. 특히 서버 전용 함수는 아래 파일에 있어요.

- `pairy-platform/supabase/migrations/20261221000000_server_push.sql`
  (`push_tokens`, `pending_push_deliveries()`, `mark_push_delivered()`, `flush_expired_countdowns()` 실행 권한)

**DB 구조는 웹 저장소가 기준입니다.** 테이블이나 함수를 바꿀 때는 웹 저장소의 `supabase/migrations`에 SQL을 추가하고,
이 서버의 `src/types.ts`와 `src/db/alertsRepo.ts`를 같이 맞춰 주세요.

## 폴더 구조

```
src/
  index.ts            시작점: 환경 변수 → 작업 등록 → HTTP 시작
  app.ts              Express 앱 (/health, /api/v1/status)
  env.ts              환경 변수 검사 (zod)
  types.ts            DB와 맞춘 값 (웹 저장소 packages/shared 와 같게)
  db/
    supabase.ts       service_role 클라이언트
    alertsRepo.ts     DB 함수 호출 (테스트에서는 가짜로 교체)
  jobs/
    scheduler.ts      주기 작업 실행기 (겹쳐 돌지 않게)
    dispatchPush.ts   SOS 푸시 발송
  notify/
    notifier.ts       발송 방식 (지금은 console, 나중에 Expo · 웹 푸시)
    message.ts        알림 문구
```

## 배포 (Docker)

```bash
docker build -t pairy-server .
docker run --env-file .env -p 4000:4000 pairy-server
```

Render · Fly.io · Railway처럼 Docker를 지원하는 곳에 올리고, 환경 변수 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`를 넣습니다.
헬스 체크 경로는 `/health`.

## 다음에 할 것

- [ ] `ExpoNotifier`: 모바일 앱(Expo) 푸시
- [ ] `WebPushNotifier`: 브라우저 웹 푸시 (VAPID)
- [ ] 안전 구역 이탈 · 장시간 무움직임 알림 판단
- [ ] 키링 · 앱 전용 API가 필요해지면 `app.ts`에 라우터 추가

## 🔐 보안

- `SUPABASE_SERVICE_ROLE_KEY`는 RLS를 무시하는 관리자 키입니다. `.env`와 배포 환경 변수에만 두고, 웹 · 앱 · 키링 · 채팅에 절대 넣지 마세요.
- `.env`는 `.gitignore`에 있어 커밋되지 않습니다. 푸시마다 gitleaks가 키 유출을 검사합니다.
- 키가 한 번이라도 커밋됐다면 Supabase에서 즉시 키를 재발급하세요.
