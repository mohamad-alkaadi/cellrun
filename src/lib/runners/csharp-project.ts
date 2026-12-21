/**
 * Minimal SDK-style project: no packages, no network, no app host, quiet warnings.
 * LangVersion is left at its default so each SDK pairs the TFM with its own C# version.
 * @param tfm - Target framework such as "net12.0"; defaults to the SDK's bundled one.
 * @returns The main.csproj text.
 */
export function buildCsproj(tfm?: string): string {
  return CSPROJ_TEMPLATE.replace("__TFM__", tfm ?? "net$(BundledNETCoreAppTargetFrameworkVersion)");
}

const CSPROJ_TEMPLATE = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>__TFM__</TargetFramework>
    <AssemblyName>main</AssemblyName>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>disable</Nullable>
    <UseAppHost>false</UseAppHost>
    <InvariantGlobalization>true</InvariantGlobalization>
    <NuGetAudit>false</NuGetAudit>
    <DebugType>none</DebugType>
    <SatelliteResourceLanguages>en</SatelliteResourceLanguages>
    <GenerateDocumentationFile>false</GenerateDocumentationFile>
    <NoWarn>$(NoWarn);CS8321;CS0168;CS0219;CS0162;CS1998;CS7022</NoWarn>
  </PropertyGroup>
</Project>
`;

/** Restore may only use local sources; there are none, and none are needed. */
export const NUGET_CONFIG = `<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <clear />
  </packageSources>
</configuration>
`;

/** Empty files that stop MSBuild / the SDK from walking up into a shared temp dir for config. */
export const BARRIER_FILES: Record<string, string> = {
  "Directory.Build.props": "<Project />\n",
  "Directory.Build.targets": "<Project />\n",
  "Directory.Packages.props": "<Project />\n",
  "global.json": '{ "sdk": { "rollForward": "latestMajor" } }\n',
};

const SDK_DIR = /\S*\/sdk\/\d[\w.-]*\//g;

/** Compiler diagnostic lines look like `Program.cs(3,9): error CS0029: ... [/tmp/x/main.csproj]`. */
export function parseBuildErrors(stdout: string, dir: string): string {
  const lines = stdout.split("\n").filter((l) => /: error |^error /.test(l));
  const cleaned = lines.map((l) => l.replace(/ \[[^\]]*\.csproj\]\s*$/, "").split(`${dir}/proj/`).join("").split(dir).join("").replace(SDK_DIR, ""));
  return [...new Set(cleaned)].join("\n");
}
