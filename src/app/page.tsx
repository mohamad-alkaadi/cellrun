import { headers } from "next/headers";
import PageMessage from "@/components/common/pages/PageMessage";
import HomePage from "@/components/home/HomePage";
import { HomeProvider } from "@/context/HomeContext";
import { ToolchainProvider } from "@/context/ToolchainContext";
import { checkLocalHost } from "@/lib/api/guard-origin";
import { loadRecents } from "@/lib/home/load-recents";
import { getLanguageAvailability } from "@/lib/runners/availability";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (checkLocalHost(await headers())) return <PageMessage title="Not available" message="This page can only be opened from this computer." />;
  const [availability, recents] = await Promise.all([getLanguageAvailability(), loadRecents()]);
  return (
    <ToolchainProvider initial={availability}>
      <HomeProvider initial={recents}>
        <HomePage cli={process.env.CELLRUN_CLI === "1"} />
      </HomeProvider>
    </ToolchainProvider>
  );
}
