/**
 * ChartScreenSummaryContent.ts
 *
 * The accessible screen summary of the Chart screen: what the play area and controls hold, a hint to get
 * started, and a live paragraph describing the current state.
 */

import { DerivedProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";

import { formatHalfLifeText } from "../../common/view/format.js";
import { timeUnitsProperty } from "../../common/view/timeUnitsProperty.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ChartModel } from "../model/ChartModel.js";

export class ChartScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: ChartModel) {
    const a11y = StringManager.getInstance().getChartA11yStrings();
    const common = StringManager.getInstance().getCommonStrings();
    const colorings = StringManager.getInstance().getChartStrings().colorings;
    const detailsProperty = new DerivedProperty(
      [
        a11y.currentDetailsPatternStringProperty,
        model.coloringProperty,
        model.shared.selectedNuclideProperty,
        timeUnitsProperty,
      ],
      (pattern, coloring, nuclide, units) =>
        StringUtils.fillIn(pattern, {
          coloring: colorings[`${coloring.key}StringProperty`]?.value ?? coloring.key,
          label: nuclide.label,
          z: nuclide.z,
          n: nuclide.n,
          decay: nuclide.isStable
            ? common.card.stableStringProperty.value
            : formatHalfLifeText(nuclide.halfLifeText, units),
        }),
    );
    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: detailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
