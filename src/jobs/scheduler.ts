export type JobStatus = {
  name: string;
  intervalMs: number;
  runs: number;
  lastRunAt: string | null;
  lastError: string | null;
};

type Job = JobStatus & { timer: NodeJS.Timeout | null; running: boolean; fn: () => Promise<unknown> };

/**
 * 아주 단순한 주기 작업 실행기.
 * 이전 실행이 아직 안 끝났으면 이번 차례는 건너뜁니다 (같은 작업이 겹쳐 돌지 않게).
 */
export class Scheduler {
  private jobs: Job[] = [];

  every(name: string, intervalMs: number, fn: () => Promise<unknown>): void {
    this.jobs.push({ name, intervalMs, fn, runs: 0, lastRunAt: null, lastError: null, timer: null, running: false });
  }

  start(): void {
    for (const job of this.jobs) {
      void this.tick(job);
      job.timer = setInterval(() => void this.tick(job), job.intervalMs);
    }
  }

  stop(): void {
    for (const job of this.jobs) {
      if (job.timer) clearInterval(job.timer);
      job.timer = null;
    }
  }

  status(): JobStatus[] {
    return this.jobs.map(({ name, intervalMs, runs, lastRunAt, lastError }) => ({ name, intervalMs, runs, lastRunAt, lastError }));
  }

  /** 테스트용: 모든 작업을 한 번씩 바로 실행 */
  async runOnce(): Promise<void> {
    for (const job of this.jobs) await this.tick(job);
  }

  private async tick(job: Job): Promise<void> {
    if (job.running) return;
    job.running = true;
    try {
      await job.fn();
      job.lastError = null;
    } catch (err) {
      job.lastError = err instanceof Error ? err.message : String(err);
      console.error(`[job:${job.name}] ${job.lastError}`);
    } finally {
      job.runs += 1;
      job.lastRunAt = new Date().toISOString();
      job.running = false;
    }
  }
}
