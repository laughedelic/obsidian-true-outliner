import { browser } from '@wdio/globals';

/**
 * Hands the renderer's freed memory back: after every case (`caseHooks` in ./wdio.shared.mts),
 * and after every note a case opens (`openNote` in ./helpers.ts).
 *
 * The earliest installer's Chromium (Electron 28) keeps what a navigation releases and returns
 * it only under memory pressure, which a Linux runner never signals before the kernel steps in.
 * Leaving a note whose footer is painted at full height (hundreds of rows) retains about 2 GB
 * each time, so one worker climbs case by case until the runner is lost (#ISSUE).
 * `webFrame.clearCache()` is the purge that pressure would have triggered. Newer installers
 * return the memory unprompted, and there it costs nothing.
 */
export async function releaseRendererMemory(): Promise<void> {
  try {
    await browser.execute(() => {
      const req = (window as unknown as { require?: (m: string) => unknown }).require;
      const electron = req?.('electron') as { webFrame?: { clearCache(): void } } | undefined;
      electron?.webFrame?.clearCache();
    });
  } catch {
    // A session that has already gone has nothing to release.
  }
}
