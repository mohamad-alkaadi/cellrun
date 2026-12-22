// Types for the plain-JS CLI modules under bin/ (they ship without a build step).
declare module "*/bin/lib/args.mjs" {
  export const HELP: string;
  export function parsePort(text: unknown): number;
  export function parseArgs(argv: string[]): { dir: string | undefined; port: number | undefined; open: boolean; help: boolean; version: boolean };
  export function resolveWorkspace(dir: string | undefined, cwd?: string, home?: string): string;
}
declare module "*/bin/lib/browser.mjs" {
  export function browserCommand(url: string, platform?: string): { command: string; args: string[] } | null;
  export function openBrowser(url: string): boolean;
}
declare module "*/bin/lib/server.mjs" {
  export function freePort(): Promise<number>;
  export function serverEnv(port: number, workspace: string, base?: Record<string, string | undefined>): Record<string, string | undefined>;
}
