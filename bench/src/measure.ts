/** Times are in ms from the start of the action. */
export type Sample = {
  /** Until the result is in the DOM and two frames have passed. */
  ms: number;
  /** Until the result is in the DOM. */
  domMs: number;
  longestTask: number;
  /** Total blocking time: what the long tasks took beyond 50 ms each. */
  tbt: number;
};

export const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
export const sleep = (ms = 0) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Resolves when `done` is true: at once, after a DOM change, or at a frame. */
export function waitFor(done: () => boolean, what: string, timeout = 60_000): Promise<void> {
  if (done()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const finish = (error?: Error) => {
      observer.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      if (error) reject(error);
      else resolve();
    };
    const check = () => {
      if (done()) finish();
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    let raf = 0;
    // For what changes without a mutation, such as the value of an input.
    const poll = () => {
      raf = requestAnimationFrame(poll);
      check();
    };
    poll();
    const timer = setTimeout(() => finish(new Error(`never happened: ${what}`)), timeout);
  });
}

export function watchLongTasks() {
  const tasks: PerformanceEntry[] = [];
  const observer = new PerformanceObserver((list) => tasks.push(...list.getEntries()));
  observer.observe({ type: "longtask" });
  return async (since: number) => {
    // Long task entries arrive a little after their task.
    await sleep(100);
    tasks.push(...observer.takeRecords());
    observer.disconnect();
    const durations = tasks
      .filter((task) => task.startTime + task.duration > since)
      .map((task) => task.duration);
    return {
      count: durations.length,
      longestTask: Math.max(0, ...durations),
      tbt: durations.reduce((sum, duration) => sum + Math.max(0, duration - 50), 0),
    };
  };
}

export async function measure(
  action: () => void,
  done: () => boolean,
  what: string,
  timeout?: number,
): Promise<Sample> {
  const longTasks = watchLongTasks();
  // Start in a task of the page's own: what runs inside `evaluate` reports no long task.
  await sleep();
  const started = performance.now();
  action();
  await waitFor(done, what, timeout);
  const domMs = performance.now() - started;
  await frame();
  await frame();
  const ms = performance.now() - started;
  const { longestTask, tbt } = await longTasks(started);
  return { ms, domMs, longestTask, tbt };
}
