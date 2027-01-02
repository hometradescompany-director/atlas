import { useEffect, useState } from "react";
import { Clock3, Plus, X } from "lucide-react";
import {
  addTimeZone,
  AVAILABLE_TIME_ZONES,
  formatClock,
  removeTimeZone,
} from "@/components/world-clock";

const DEFAULT_TIME_ZONES = ["Australia/Brisbane"] as const;

export function WorldClock() {
  const [now, setNow] = useState(() => new Date());
  const [timeZones, setTimeZones] = useState<readonly string[]>(DEFAULT_TIME_ZONES);
  const [timeZoneToAdd, setTimeZoneToAdd] = useState("");

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1_000);
    return () => window.clearInterval(interval);
  }, []);

  const availableToAdd = AVAILABLE_TIME_ZONES.filter((timeZone) => !timeZones.includes(timeZone));

  function addSelectedTimeZone() {
    if (!timeZoneToAdd) return;
    setTimeZones((current) => addTimeZone(current, timeZoneToAdd));
    setTimeZoneToAdd("");
  }

  return (
    <section className="space-y-4">
      <div className="surface rounded-2xl border border-border p-4 shadow-card">
        <label
          className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground"
          htmlFor="time-zone"
        >
          Add time zone
        </label>
        <div className="mt-2 flex gap-2">
          <select
            id="time-zone"
            value={timeZoneToAdd}
            onChange={(event) => setTimeZoneToAdd(event.target.value)}
            className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">Choose an IANA time zone</option>
            {availableToAdd.map((timeZone) => (
              <option key={timeZone} value={timeZone}>
                {timeZone}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addSelectedTimeZone}
            disabled={!timeZoneToAdd}
            className="inline-flex h-10 items-center gap-1 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {timeZones.map((timeZone) => {
          const { time, localDate } = formatClock(now, timeZone);
          return (
            <article
              key={timeZone}
              className="surface rounded-2xl border border-border p-4 shadow-card"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    <Clock3 className="h-4 w-4 text-primary" />
                    <span className="truncate">{timeZone}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{localDate}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTimeZones((current) => removeTimeZone(current, timeZone))}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Remove ${timeZone}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <time
                dateTime={now.toISOString()}
                className="mt-5 block font-mono text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl"
              >
                {time}
              </time>
            </article>
          );
        })}
      </div>
    </section>
  );
}
