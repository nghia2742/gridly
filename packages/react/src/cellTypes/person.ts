import { parseCsv, serializeCsv } from "@niano/gridly-core";
import type { GridColumnMeta, GridPerson, GridPersonSettings } from "../components/types.js";
import { choiceKind } from "./choiceKind.js";
import { multiSelectType } from "./multiSelect.js";
import { selectType } from "./select.js";
import { settingsOf } from "./settings.js";
import { plainText, type CellType } from "./types.js";

const plain = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

interface Directory {
  byId: Map<unknown, GridPerson>;
  /** What copy writes: the name, or the address when two people have the name. */
  written: Map<unknown, string>;
  /** Names several people have, which say nothing about who is meant. */
  shared: Set<string>;
  byEmail: Map<string, GridPerson>;
}

const directories = new WeakMap<readonly GridPerson[], Directory>();

function directoryOf(column: GridColumnMeta | undefined): Directory {
  const people = settingsOf<GridPersonSettings>(column).people ?? [];
  let directory = directories.get(people);
  if (directory !== undefined) return directory;
  const names = new Set<string>();
  const shared = new Set<string>();
  for (const { name } of people) {
    (names.has(plain(name)) ? shared : names).add(plain(name));
  }
  directory = {
    byId: new Map(people.map((person) => [person.id, person])),
    written: new Map(
      people.map((person) => [
        person.id,
        shared.has(plain(person.name)) ? (person.email ?? String(person.id)) : person.name,
      ]),
    ),
    shared,
    byEmail: new Map(
      people.flatMap((person) =>
        person.email === undefined ? [] : [[plain(person.email), person] as const],
      ),
    ),
  };
  directories.set(people, directory);
  return directory;
}

/** An address or an ID stands for its person; a shared name stays text. */
function asId(text: string, { byEmail, shared }: Directory): string {
  const found = byEmail.get(plain(text));
  if (found !== undefined) return String(found.id);
  // Marked so that it matches nobody.
  return shared.has(plain(text)) ? `${text.trim()}?` : text;
}

const listType = (column: GridColumnMeta | undefined) =>
  choiceKind(column) === "many" ? multiSelectType : selectType;

const written = (value: unknown, column: GridColumnMeta | undefined): string =>
  directoryOf(column).written.get(value) ?? plainText(value);

/** One or several people of `people`, held as their IDs. */
export function personTypeOf(column: GridColumnMeta | undefined): CellType {
  const many = listType(column) === multiSelectType;
  return many ? manyPeople : onePerson;
}

function personType(base: CellType, many: boolean): CellType {
  return {
    ...base,
    parse: (text, column, source, labels) => {
      const directory = directoryOf(column);
      // A whole text that is one person stays whole, also with a comma: "Doe, Jane".
      const one =
        asId(text, directory) !== text ||
        [...directory.byId.values()].some((person) => plain(person.name) === plain(text));
      const typed =
        many && !one
          ? serializeCsv([
              parseCsv(text)
                .flat()
                .map((entry) => asId(entry, directory)),
            ])
          : many
            ? serializeCsv([[asId(text, directory)]])
            : asId(text, directory);
      return base.parse!(typed, column, source, labels);
    },
    toText: (value, column) =>
      Array.isArray(value)
        ? serializeCsv([value.map((entry) => written(entry, column))])
        : written(value, column),
    validate: (value, column, labels) => {
      if (value === "" || value == null) return null;
      const { byId } = directoryOf(column);
      if (many && !Array.isArray(value)) return base.validate(value, column, labels);
      const unknown = (many ? (value as unknown[]) : [value]).find((id) => !byId.has(id as string));
      return unknown === undefined ? null : labels.unknownOption(plainText(unknown));
    },
    // By name, not by the ID a cell holds.
    sortText: (value, column) =>
      Array.isArray(value)
        ? value.map((entry) => written(entry, column)).join(", ")
        : written(value, column),
    opensByTyping: () => true,
  };
}

const onePerson = personType(selectType, false);
const manyPeople = personType(multiSelectType, true);
