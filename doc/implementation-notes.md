# Nuclide Chart — Implementation Notes

See [the model](model.md) for equations and snapshot results and [credits](../CREDITS.md)
for data acknowledgements.

## Architecture

`main.ts` constructs one `SharedModel` and passes it to Chart (`src/chart/`), Binding Energy
(`src/binding-energy/`), Shells (`src/shells/`), Isobars (`src/isobars/`), Half-Lives
(`src/half-lives/`), and Decay Chains (`src/decay-chains/`), in that order.

`SharedModel` holds the selected nuclide (initially Fe-56), magic-number visibility, and the stability
definition. Selecting a nuclide persists across screens. Every screen's Reset All also resets this
shared state. The Decay Chains parent and elapsed time are separate controls.

## Key design decisions

- On Isobars, changing A selects the most bound measured isobar, falling back to the first
  table entry. The reverse link only changes the selection when A differs. Otherwise clicking
  another nuclide of the same A would immediately undo the click.
- `fittedMassFormula.ts` computes one baseline. Keep the Binding Energy sliders local.
  Chart residuals, the valley overlays, Isobars and Half-Lives use the baseline even after
  a student refits. The solver forms normal equations for enabled terms only.
- Map colours, census and isobar markers follow the shared stability definition.
  Mass-based β stability and the branch graph answer separate questions.

## Frozen nuclear data

`NuclideTable.ts` imports and type-checks the bundled `src/common/model/data/nuclides.json` directly
(without an unsafe cast) alongside `isomers.json`, decoding them once into `NUCLIDE_TABLE` for
lookup by Z and N, nuclide name, isobar and isotope. Ground states are the basis of the chart;
isomers are used when tracing branches such as Th-234 through Pa-234m. `FissionYields.ts` decodes
the separate independent and cumulative fission-yield tables (`fissionYields.json`).

The simulation makes no IAEA requests at runtime. Refresh the snapshot explicitly with
`npm run fetch-data`; `FETCH_CACHE_DIR` can preserve downloaded responses between attempts.
The fetcher uses a browser-like User-Agent and decodes the API's ISO-8859-1 CSV. Commit refreshed
JSON together with any required documentation and expectation changes.

Snapshot energies are keV, half-lives are seconds and abundances are percentages. The mass formula
uses MeV, so callers convert at that boundary. Half-lives come from `half_life_sec`, never `unit_hl`,
which can describe a resonance width. Estimated masses retain their `isSystematic` flag and are
excluded from fits by default. Unknown values remain missing rather than becoming zero.

## Chain numerics

`decayChains.ts` subtracts delayed sub-branches before the 0.01% cut. A missing percentage
counts as 100% for a lone branch and zero otherwise. Renormalize again after dropping missing
daughters. Keep the special feed from Th-234 to Pa-234m to preserve its isomeric transition.

`BatemanSolution` needs parents before daughters because each row uses earlier rows.
The screen rebuilds the solution on a chain change and reuses it on a time change.
Nearly coincident rates get a relative nudge of 10⁻⁶ in the coefficient calculation alone.
Exponentials use the original rates. The sum is clamped at zero to suppress negative roundoff.

## Rendering and reactive state

Views follow model AXON Properties using links and DerivedProperties. Scientific calculations and
plot-series orchestration remain in model modules: for example, `HalfLivesModel`
(`src/half-lives/model/HalfLivesModel.ts`) together with `src/common/model/halfLifeTrends.ts`
produces the plot-ready explorer, Geiger–Nuttall, and Sargent series and fits so
`HalfLivesScreenView` only renders. `NuclideMapNode` paints the full N–Z map with a CanvasNode; it
handles pan, zoom, selection, minimap, overlays and labels. `NuclideScatterNode` supplies shared
scatter axes, selection and directional keyboard navigation. Specialized chain and activity nodes
render the natural series without embedding an independent list of chain members.

Chart frames are `pickable: false`: a stroke-only Rectangle otherwise intercepts clicks throughout
its interior. Transparent filled hit rectangles provide intentional pointer targets. Dependencies
passed to `Multilink.multilinkAny` must be unique, including shared colour Properties.

## Accessibility

`NuclideChartPreferencesModel` owns the equation-visibility preference, initialized by the public
`showEquations` query parameter (`src/preferences/nuclideChartQueryParameters.ts`). Its custom
parser treats any value other than `"false"` as enabled, so bare `?showEquations` links work
alongside `?showEquations=true` and `?showEquations=false`. Its control lives in Preferences →
Simulation. The framework provides locale selection, projector mode and interactive highlights.

Each chart has a focusable accessible name and help text. Map arrow keys change N or Z and +/−
zoom; scatter arrows select nearby points; chain arrows move through members. Each screen summary
contains a live `currentDetails` paragraph derived from model state. Per-screen keyboard-help
classes compose the shared `NuclideChartKeyboardHelpContent`. Isobar parity classes use different
marker shapes as well as colours.

## Testing

- `tests/model/NuclideTable.test.ts` checks snapshot units, isomers and the binding peak.
  Recheck the census, fit and trend numbers in the model document after refreshing data.
  `tests/model/qValues.test.ts` compares computed Q values with tabulated ones, allowing
  less than 5 keV maximum discrepancy among the comparisons.
- `tests/model/decayChains.test.ts` checks delayed-neutron subtraction, series endpoints,
  a two-member solution, atom conservation and secular equilibrium. Fission-yield tests
  check the total yield, the thermal U-235 double peak and isobar ordering.
- `tests/browser/layout.spec.ts` checks the six screens in English, French and Spanish,
  projector rendering and home icons. Set `SCREENSHOT_DIR` to retain images for review.
