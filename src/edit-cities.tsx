import { Action, ActionPanel, Form, Icon, Keyboard, List, showToast, Toast, useNavigation } from "@raycast/api";
import { randomUUID } from "node:crypto";
import { useMemo, useState } from "react";
import { buildPlaces, City, MAX_CITIES, moveItem, Place, zoneCityName } from "./lib/cities";
import { useCities } from "./lib/storage";
import { dayDifference, formatOffset, formatTime, formatWeekday, offsetMinutes } from "./lib/time";
import { useMinuteClock } from "./lib/use-minute-clock";

const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** "17:42", with the weekday when the date there differs and the offset when the zone does: "Sun 02:42 · +9h". */
function describeTime(now: Date, timeZone: string): string {
  const time = formatTime(now, timeZone, "system");
  const day = dayDifference(now, timeZone, localTimeZone) === 0 ? "" : `${formatWeekday(now, timeZone)} `;
  const offset = formatOffset(offsetMinutes(now, timeZone, localTimeZone));
  return `${day}${time}${offset ? ` · ${offset}` : ""}`;
}

function RenameForm({ city, onRename }: { city: City; onRename: (label: string) => void }) {
  const { pop } = useNavigation();
  return (
    <Form
      navigationTitle={`Rename ${city.label}`}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Save Name"
            onSubmit={({ label }: { label: string }) => {
              onRename(label.trim() || zoneCityName(city.timeZone));
              pop();
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextField id="label" title="Name" defaultValue={city.label} info="Leave empty to use the default name." />
    </Form>
  );
}

export default function EditCities() {
  const [cities, setCities] = useCities();
  const [searchText, setSearchText] = useState("");
  const now = useMinuteClock();
  const places = useMemo(() => buildPlaces(Intl.supportedValuesOf("timeZone")), []);

  const savedCity = (place: Place) =>
    cities.find((city) => city.label === place.name && city.timeZone === place.timeZone);

  function add(place: Place) {
    if (cities.length >= MAX_CITIES) {
      showToast({
        style: Toast.Style.Failure,
        title: `The widget shows up to ${MAX_CITIES} cities`,
        message: "Remove one to add another.",
      });
      return;
    }
    setCities([...cities, { id: randomUUID(), label: place.name, timeZone: place.timeZone }]);
    setSearchText("");
    showToast({ style: Toast.Style.Success, title: `Added ${place.name}` });
  }

  function remove(city: City) {
    setCities(cities.filter(({ id }) => id !== city.id));
    showToast({ style: Toast.Style.Success, title: `Removed ${city.label}` });
  }

  const removeAction = (city: City) => (
    <Action
      title="Remove from World Clocks"
      icon={Icon.Trash}
      style={Action.Style.Destructive}
      shortcut={Keyboard.Shortcut.Common.Remove}
      onAction={() => remove(city)}
    />
  );

  return (
    <List
      filtering
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search for a city to add, such as Vancouver"
    >
      <List.Section title="Your Clocks" subtitle={`${cities.length} of ${MAX_CITIES}`}>
        {cities.map((city, index) => (
          <List.Item
            key={city.id}
            icon={Icon.Clock}
            title={city.label}
            subtitle={describeTime(now, city.timeZone)}
            keywords={[city.timeZone]}
            accessories={[{ tag: city.timeZone }]}
            actions={
              <ActionPanel>
                <Action.Push
                  title="Rename"
                  icon={Icon.Pencil}
                  shortcut={Keyboard.Shortcut.Common.Edit}
                  target={
                    <RenameForm
                      city={city}
                      onRename={(label) => setCities(cities.map((c) => (c.id === city.id ? { ...c, label } : c)))}
                    />
                  }
                />
                {index > 0 && (
                  <Action
                    title="Move up"
                    icon={Icon.ArrowUp}
                    shortcut={Keyboard.Shortcut.Common.MoveUp}
                    onAction={() => setCities(moveItem(cities, index, -1))}
                  />
                )}
                {index < cities.length - 1 && (
                  <Action
                    title="Move Down"
                    icon={Icon.ArrowDown}
                    shortcut={Keyboard.Shortcut.Common.MoveDown}
                    onAction={() => setCities(moveItem(cities, index, 1))}
                  />
                )}
                {removeAction(city)}
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
      <List.Section title="Add City">
        {places.map((place) => {
          const saved = savedCity(place);
          return (
            <List.Item
              key={`${place.name}|${place.timeZone}`}
              icon={saved ? Icon.CheckCircle : Icon.Circle}
              title={place.name}
              subtitle={place.region}
              keywords={place.keywords}
              accessories={[{ text: describeTime(now, place.timeZone) }]}
              actions={
                <ActionPanel>
                  {saved ? (
                    removeAction(saved)
                  ) : (
                    <Action title="Add to World Clocks" icon={Icon.Plus} onAction={() => add(place)} />
                  )}
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
    </List>
  );
}
