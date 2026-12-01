// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  formatHeadersFile,
  pagesHeaderRules,
  siteWideHeaders,
  type HeaderRule,
} from "../../pages-headers";

describe("formatHeadersFile", () => {
  it("writes each path followed by its indented headers", () => {
    const rules: HeaderRule[] = [
      { path: "/*", headers: { "X-A": "1", "X-B": "2" } },
      { path: "/assets/*", headers: { "Cache-Control": "no-store" } },
    ];

    expect(formatHeadersFile(rules)).toBe(
      "/*\n  X-A: 1\n  X-B: 2\n\n/assets/*\n  Cache-Control: no-store\n",
    );
  });
});

describe("siteWideHeaders", () => {
  it("keeps only the headers of the /* rules", () => {
    const rules: HeaderRule[] = [
      { path: "/*", headers: { "X-A": "1" } },
      { path: "/assets/*", headers: { "Cache-Control": "no-store" } },
      { path: "/*", headers: { "X-B": "2" } },
    ];

    expect(siteWideHeaders(rules)).toEqual({ "X-A": "1", "X-B": "2" });
  });
});

describe("pagesHeaderRules", () => {
  // Les noms de fichier de assets/ contiennent une empreinte : un cache long
  // y est sans risque. Ailleurs, un cache long garderait un ancien index.html
  // qui pointerait vers des fichiers supprimés.
  it("caches only assets/ for a long time", () => {
    const cached = pagesHeaderRules.filter(
      (rule) => "Cache-Control" in rule.headers,
    );

    expect(cached.map((rule) => rule.path)).toEqual(["/assets/*"]);
    expect(cached[0]?.headers["Cache-Control"]).toContain("immutable");
  });

  it("forbids inline scripts and framing on every page", () => {
    const csp = siteWideHeaders(pagesHeaderRules)["Content-Security-Policy"];

    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
