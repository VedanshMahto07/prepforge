/**
 * Sandboxed in-browser JavaScript runner using a Web Worker with a hard timeout.
 * Prevents infinite loops from freezing the UI and isolates execution from DOM/storage.
 */
export function runJavaScriptInSandbox(code, timeoutMs = 2500) {
  return new Promise((resolve) => {
    if (!code || !code.trim()) {
      resolve({ ok: false, logs: [], error: "No code to execute.", durationMs: 0 });
      return;
    }

    const workerSource = `
      self.onmessage = function(e) {
        const logs = [];
        const formatVal = (v) => {
          if (v === undefined) return "undefined";
          if (v === null) return "null";
          if (typeof v === "string") return v;
          try { return JSON.stringify(v); } catch { return String(v); }
        };
        const fakeConsole = {
          log: (...args) => logs.push(args.map(formatVal).join(" ")),
          info: (...args) => logs.push(args.map(formatVal).join(" ")),
          warn: (...args) => logs.push("[warn] " + args.map(formatVal).join(" ")),
          error: (...args) => logs.push("[error] " + args.map(formatVal).join(" ")),
        };
        const start = performance.now();
        try {
          const fn = new Function("console", e.data.code);
          const result = fn(fakeConsole);
          if (result !== undefined) {
            logs.push("=> " + formatVal(result));
          }
          const durationMs = Math.max(1, Math.round(performance.now() - start));
          self.postMessage({ ok: true, logs, error: null, durationMs });
        } catch (err) {
          const durationMs = Math.max(1, Math.round(performance.now() - start));
          self.postMessage({
            ok: false,
            logs,
            error: err && err.message ? err.name + ": " + err.message : String(err),
            durationMs,
          });
        }
      };
    `;

    let blobUrl = null;
    let worker = null;
    let settled = false;

    const cleanup = () => {
      if (worker) worker.terminate();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };

    try {
      const blob = new Blob([workerSource], { type: "application/javascript" });
      blobUrl = URL.createObjectURL(blob);
      worker = new Worker(blobUrl);

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({
          ok: false,
          logs: [],
          error: `Execution timed out after ${timeoutMs}ms (check for infinite loops).`,
          durationMs: timeoutMs,
        });
      }, timeoutMs);

      worker.onmessage = (e) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve(e.data);
      };

      worker.onerror = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve({
          ok: false,
          logs: [],
          error: err.message || "Runtime error in sandbox.",
          durationMs: 0,
        });
      };

      worker.postMessage({ code });
    } catch (err) {
      cleanup();
      resolve({
        ok: false,
        logs: [],
        error: err.message || "Failed to initialize sandbox worker.",
        durationMs: 0,
      });
    }
  });
}
