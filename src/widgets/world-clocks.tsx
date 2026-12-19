import { Action, ActionPanel, Color, getPreferenceValues, launchCommand, LaunchType, Widget } from "@raycast/api";
import { clockHandsDataUri } from "../lib/clock-face";
import { City } from "../lib/cities";
import { useCities } from "../lib/storage";
import {
  dayDifference,
  formatFullDate,
  formatOffset,
  formatTime,
  formatUtcOffset,
  formatWeekday,
  offsetMinutes,
  TimeFormat,
  wallTime,
} from "../lib/time";
import { useMinuteClock } from "../lib/use-minute-clock";

/** Everything a layout needs to draw one city. */
interface Clock {
  id: string;
  label: string;
  time: string;
  /** Short weekday, only when the date there differs from the local date. */
  otherDay: string;
  /** Relative to the local zone, such as "+5h"; empty when the offset is the same. */
  offset: string;
  minutesIntoDay: number;
  tooltip: string;
  copyText: string;
}

function toClock({ id, label, timeZone }: City, now: Date, localTimeZone: string, timeFormat: TimeFormat): Clock {
  const time = formatTime(now, timeZone, timeFormat);
  const weekday = formatWeekday(now, timeZone);
  return {
    id,
    label,
    time,
    otherDay: dayDifference(now, timeZone, localTimeZone) === 0 ? "" : weekday,
    offset: formatOffset(offsetMinutes(now, timeZone, localTimeZone)),
    minutesIntoDay: wallTime(now, timeZone).minutes,
    tooltip: `${formatFullDate(now, timeZone)} · ${formatUtcOffset(offsetMinutes(now, timeZone, "UTC"))}`,
    copyText: `${label} ${time} (${weekday})`,
  };
}

function EditCitiesAction() {
  return (
    <Action
      title="Edit Cities"
      onAction={() => launchCommand({ name: "edit-cities", type: LaunchType.UserInitiated })}
    />
  );
}

function clockActions({ copyText }: Clock) {
  return (
    <ActionPanel>
      <Action.CopyToClipboard title="Copy Time" content={copyText} />
      <EditCitiesAction />
    </ActionPanel>
  );
}

const withOtherDay = ({ label, otherDay }: Clock) => (otherDay ? `${label} · ${otherDay}` : label);

/** An analog face beside the digital time and the city. */
function ClockLayout({ clocks, ...card }: LayoutProps) {
  return (
    <Widget.Gauges {...card}>
      {clocks.map((clock) => (
        <Widget.Gauges.Item
          key={clock.id}
          id={clock.id}
          title={clock.label}
          subtitle={withOtherDay(clock)}
          value={clock.time}
          // A full ring in the same color as the hands, so Raycast's gauge ring reads as the clock's circle.
          fraction={1}
          color={Color.SecondaryText}
          icon={{ source: clockHandsDataUri(clock.minutesIntoDay), tintColor: Color.SecondaryText }}
          tooltip={clock.tooltip}
          actions={clockActions(clock)}
        />
      ))}
    </Widget.Gauges>
  );
}

/** The time as a large value with the city under it, and nothing else. */
function TextLayout({ clocks, ...card }: LayoutProps) {
  return (
    <Widget.Stats {...card}>
      {clocks.map((clock) => (
        <Widget.Stats.Item
          key={clock.id}
          id={clock.id}
          title={withOtherDay(clock)}
          value={clock.time}
          tooltip={clock.tooltip}
          actions={clockActions(clock)}
        />
      ))}
    </Widget.Stats>
  );
}

/** One line per city: the city and its offset on the left, the time on the right. */
function RowsLayout({ clocks, ...card }: LayoutProps) {
  return (
    <Widget.List {...card} layout="rows">
      {clocks.map((clock) => (
        <Widget.List.Item
          key={clock.id}
          id={clock.id}
          title={clock.label}
          subtitle={clock.offset}
          accessories={[
            ...(clock.otherDay ? [{ text: clock.otherDay }] : []),
            { text: clock.time, tooltip: clock.tooltip },
          ]}
          actions={clockActions(clock)}
        />
      ))}
    </Widget.List>
  );
}

/** One tile per city: the city and its offset above the time. */
function TilesLayout({ clocks, ...card }: LayoutProps) {
  return (
    <Widget.List {...card} layout="tiles">
      {clocks.map((clock) => (
        <Widget.List.Item
          key={clock.id}
          id={clock.id}
          title={clock.time}
          subtitle={clock.label}
          accessories={[{ text: [clock.otherDay, clock.offset].filter(Boolean).join(" · ") || "Local" }]}
          actions={clockActions(clock)}
        />
      ))}
    </Widget.List>
  );
}

type Layout = Preferences.Widgets.WorldClocks["layout"];
type LayoutProps = { clocks: Clock[] } & Pick<Widget.List.Props, "isLoading" | "actions">;

const LAYOUTS: Record<Layout, (props: LayoutProps) => React.JSX.Element> = {
  clock: ClockLayout,
  text: TextLayout,
  rows: RowsLayout,
  tiles: TilesLayout,
};

export default function WorldClocks() {
  const { layout, timeFormat } = getPreferenceValues<Preferences.Widgets.WorldClocks>();
  const [cities] = useCities();
  const now = useMinuteClock();
  const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const cardActions = (
    <ActionPanel>
      <EditCitiesAction />
    </ActionPanel>
  );

  if (cities.length === 0) {
    return (
      <Widget.List isLoading={false} actions={cardActions}>
        <Widget.EmptyState title="No cities yet" subtitle="Press Enter to add cities" />
      </Widget.List>
    );
  }

  const LayoutComponent = LAYOUTS[layout];
  return (
    <LayoutComponent
      isLoading={false}
      actions={cardActions}
      clocks={cities.map((city) => toClock(city, now, localTimeZone, timeFormat))}
    />
  );
}
