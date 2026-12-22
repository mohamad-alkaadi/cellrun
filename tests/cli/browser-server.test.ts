import { describe, expect, it } from "vitest";
import { browserCommand } from "../../bin/lib/browser.mjs";
import { freePort, serverEnv } from "../../bin/lib/server.mjs";

describe("browserCommand", () => {
  const url = "http://127.0.0.1:41509/";
  it("uses an argument array per OS", () => {
    expect(browserCommand(url, "linux")).toEqual({ command: "xdg-open", args: [url] });
    expect(browserCommand(url, "darwin")).toEqual({ command: "open", args: [url] });
    expect(browserCommand(url, "win32")).toEqual({ command: "cmd", args: ["/c", "start", "", url] });
    expect(browserCommand(url, "freebsd")).toBeNull();
  });

  it("refuses anything but http://127.0.0.1:<port>/ (no shell metacharacters ever reach cmd)", () => {
    for (const bad of ["http://localhost:3000/", "https://127.0.0.1:3000/", "http://127.0.0.1/", "http://127.0.0.1:3000/&calc", "http://127.0.0.1:3000/ & calc", "http://127.0.0.1:3000@evil.com/", "http://evil.com/?http://127.0.0.1:3/", "file:///etc/passwd"]) {
      expect(browserCommand(bad, "win32")).toBeNull();
    }
  });
});

describe("server launch settings", () => {
  it("binds to loopback with an absolute workspace and the CLI flag, keeping PATH for compilers", () => {
    const env = serverEnv(4321, "/ws", { PATH: "/usr/bin", HOSTNAME: "my-laptop" });
    expect(env).toMatchObject({ HOSTNAME: "127.0.0.1", PORT: "4321", CELLRUN_WORKSPACE: "/ws", CELLRUN_CLI: "1", PATH: "/usr/bin", NODE_ENV: "production" });
  });

  it("picks a free loopback port", async () => {
    const port = await freePort();
    expect(port).toBeGreaterThan(0);
    expect(port).toBeLessThan(65536);
  });
});
