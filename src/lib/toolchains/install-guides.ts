import { LANGUAGES, type Language } from "../runners/types";

export type OsId = "linux" | "macos" | "windows";

/** Operating systems shown as tabs, in display order. */
export const OS_OPTIONS: { id: OsId; label: string }[] = [
  { id: "linux", label: "Linux (Ubuntu/Debian)" },
  { id: "macos", label: "macOS (Homebrew)" },
  { id: "windows", label: "Windows" },
];

/** Plain-text install steps for one OS. */
export interface OsGuide {
  commands: string[];
  note?: string;
}

/** Install data for one language; all values are plain text. */
export interface InstallGuide {
  language: Language;
  label: string;
  gotcha?: string;
  os: Record<OsId, OsGuide>;
}

/** Shown when CellRun runs on a hosted platform such as Vercel. */
export const HOSTED_NOTE =
  "Compiled toolchains (C, C++, Go, Rust, C#, Java) are not available on hosted platforms such as Vercel. Run CellRun locally to use them.";

const RUSTUP = "curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh";
const NODE_WARN = "TypeScript needs Node 22.18 or newer (or 23.6+), which strips types by default.";

const GUIDES: InstallGuide[] = [
  {
    language: "c", label: "C",
    os: {
      linux: { commands: ["sudo apt update", "sudo apt install build-essential"] },
      macos: { commands: ["xcode-select --install"], note: "Provides gcc (clang-backed) on macOS." },
      windows: { commands: ["winget install MSYS2.MSYS2"], note: "Then install gcc inside MSYS2 and add it to PATH." },
    },
  },
  {
    language: "cpp", label: "C++",
    os: {
      linux: { commands: ["sudo apt update", "sudo apt install build-essential"] },
      macos: { commands: ["xcode-select --install"], note: "Provides g++ (clang-backed) on macOS." },
      windows: { commands: ["winget install MSYS2.MSYS2"], note: "Then install g++ inside MSYS2 and add it to PATH." },
    },
  },
  {
    language: "go", label: "Go",
    os: {
      linux: { commands: ["sudo apt update", "sudo apt install golang-go"] },
      macos: { commands: ["brew install go"] },
      windows: { commands: ["winget install GoLang.Go"] },
    },
  },
  {
    language: "rust", label: "Rust",
    os: {
      linux: { commands: [RUSTUP] },
      macos: { commands: [RUSTUP] },
      windows: { commands: ["winget install Rustlang.Rustup"] },
    },
  },
  {
    language: "csharp", label: "C#",
    gotcha: "Install the .NET SDK, not just the runtime.",
    os: {
      linux: { commands: ["sudo apt update", "sudo apt install dotnet-sdk-latest"], note: "If the package is missing, follow Microsoft's .NET install page for your distro." },
      macos: { commands: ["brew install --cask dotnet-sdk"] },
      windows: { commands: ["winget install Microsoft.DotNet.SDK.10"], note: "Or use the official installer from dotnet.microsoft.com." },
    },
  },
  {
    language: "java", label: "Java",
    gotcha: "Install a JDK (it includes javac). A JRE alone is not enough.",
    os: {
      linux: { commands: ["sudo apt update", "sudo apt install default-jdk"] },
      macos: { commands: ["brew install openjdk"], note: "Follow the brew caveat to link it onto your PATH." },
      windows: { commands: ["winget install EclipseAdoptium.Temurin.21.JDK"], note: "Or any current JDK from the official installer." },
    },
  },
  {
    language: "javascript", label: "JavaScript",
    os: {
      linux: { commands: ["sudo apt update", "sudo apt install nodejs"], note: "Use nvm or NodeSource if your distro's Node is old." },
      macos: { commands: ["brew install node"] },
      windows: { commands: ["winget install OpenJS.NodeJS"] },
    },
  },
  {
    language: "typescript", label: "TypeScript",
    gotcha: NODE_WARN,
    os: {
      linux: { commands: ["sudo apt update", "sudo apt install nodejs"], note: "Distro Node is often too old; use nvm or NodeSource for a current release." },
      macos: { commands: ["brew install node"] },
      windows: { commands: ["winget install OpenJS.NodeJS"] },
    },
  },
];

/**
 * Looks up the install guide for one language.
 * @param language - A supported language id.
 * @returns The static guide (always present for every language).
 */
export function getInstallGuide(language: Language): InstallGuide {
  return GUIDES.find((g) => g.language === language) as InstallGuide;
}

/**
 * Returns all guides in LANGUAGES order.
 * @returns One guide per language.
 */
export function getAllGuides(): InstallGuide[] {
  return LANGUAGES.map(getInstallGuide);
}
