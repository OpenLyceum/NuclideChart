/**
 * timeUnitsProperty.ts
 *
 * Abbreviations of year, day and hour in the current language. Depend on it wherever a duration is
 * formatted, so the text follows a change of language.
 */
import { DerivedProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { StringManager } from "../../i18n/StringManager.js";
import type { TimeUnitSymbols } from "./format.js";

const units = StringManager.getInstance().getCommonStrings().timeUnits;

/** Lives for the whole sim, like the strings it follows. */
export const timeUnitsProperty: TReadOnlyProperty<TimeUnitSymbols> = new DerivedProperty(
  [units.yStringProperty, units.dStringProperty, units.hStringProperty],
  (y, d, h) => ({ y, d, h }),
);
