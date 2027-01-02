import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { WorldClock } from "@/components/WorldClock";

export const Route = createFileRoute("/_app/more/world-clock")({
  component: WorldClockPage,
});

function WorldClockPage() {
  return (
    <div className="pb-10">
      <PageHeader
        title="World Clock"
        subtitle="Live time across your selected zones"
        back="/more"
      />
      <div className="px-4 pt-4">
        <WorldClock />
      </div>
    </div>
  );
}
