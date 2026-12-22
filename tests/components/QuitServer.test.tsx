// @vitest-environment jsdom
import "../helpers/dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomeTopBar from "@/components/home/HomeTopBar";
import { HomeProvider } from "@/context/HomeContext";
import { ToolchainProvider } from "@/context/ToolchainContext";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => vi.unstubAllGlobals());

const bar = (cli?: boolean) =>
  render(
    <ToolchainProvider initial={[]}>
      <HomeProvider initial={{ projects: [], skipped: 0, error: null }}>
        <HomeTopBar cli={cli} />
      </HomeProvider>
    </ToolchainProvider>,
  );

describe("Quit server button", () => {
  it("is hidden unless the server was started by the CLI", () => {
    bar();
    expect(screen.queryByRole("button", { name: "Quit server" })).toBeNull();
  });

  it("posts to /api/shutdown with the client header and then says the server stopped", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    bar(true);
    await userEvent.click(screen.getByRole("button", { name: "Quit server" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Server stopped"));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/shutdown");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ "x-cellrun-request": "1" });
  });

  it("reports a failure instead of claiming it stopped", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    bar(true);
    await userEvent.click(screen.getByRole("button", { name: "Quit server" }));
    expect(await screen.findByRole("button", { name: "Could not quit" })).toBeInTheDocument();
  });
});
