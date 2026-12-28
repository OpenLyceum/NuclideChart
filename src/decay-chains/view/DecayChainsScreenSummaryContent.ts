/**
 * DecayChainsScreenSummaryContent.ts
 *
 * The accessible screen summary of the Decay Chains screen: what the play area and controls hold, a hint to get
 * started, and a live paragraph describing the current state.
 */

import { DerivedProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { formatDuration, formatValue } from "../../common/view/format.js";
import { timeUnitsProperty } from "../../common/view/timeUnitsProperty.js";
import { StringManager } from "../../i18n/StringManager.js";
import { chainEndPoints, type DecayChainsModel, datingClock, slowestDaughter } from "../model/DecayChainsModel.js";

export class DecayChainsScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: DecayChainsModel) {
    const a11y = StringManager.getInstance().getDecayChainsA11yStrings();
    const detailsProperty = new DerivedProperty(
      [
        a11y.currentDetailsPatternStringProperty,
        a11y.slowestDaughterPatternStringProperty,
        model.logTimeProperty,
        model.solutionProperty,
        timeUnitsProperty,
      ],
      (pattern, slowestPattern, logTime, solution, units) => {
        const { chain } = solution;
        const time = 10 ** logTime;
        const clock = datingClock(chain, solution, time);
        const slowest = slowestDaughter(chain, solution, time);
        const details = StringUtils.fillIn(pattern, {
          time: formatDuration(time, units),
          parent: chain.parent.label,
          end: chainEndPoints(chain)
            .map((node) => node.label)
            .join(" + "),
          ratio: formatValue(clock.ratio),
          age: formatDuration(clock.age, units),
        });
        return slowest
          ? `${details} ${StringUtils.fillIn(slowestPattern, {
              daughter: slowest.node.label,
              percent: formatValue(100 * slowest.relativeActivity),
            })}`
          : details;
      },
    );
    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: detailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
