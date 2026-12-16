# Implementation Notes — Nuclide Chart

Nuclide Chart is an original six-screen SceneryStack simulation. The nuclear model and data sources
are documented in [model.md](model.md); acknowledgements are in [CREDITS.md](../CREDITS.md).

## Bootstrap and screen ownership

The first import in `src/main.ts` is `./brand.js`. Its dependency chain initializes the framework,
assertions, splash screen and brand before constructing the simulation. Keep this order.

`main.ts` constructs one `SharedModel` and passes it to Chart (`src/chart/`), Binding Energy
(`src/binding-energy/`), Shells (`src/shells/`), Isobars (`src/isobars/`), Half-Lives
(`src/half-lives/`), and Decay Chains (`src/decay-chains/`), in that order. Each screen owns a
model, view, screen summary and keyboard-help class in its screen folder. Screen icons are Scenery
nodes created by `src/common/NuclideChartScreenIcons.ts` for both the home screen and navigation
bar.

`SharedModel` holds the selected nuclide (initially Fe-56), magic-number visibility, and the stability
definition. Selecting a nuclide persists across screens. Every screen's Reset All also resets this
shared state. Screen models implement `TModel`; their `step()` methods do not advance physical time.
The Decay Chains time slider evaluates the Bateman solution at the requested time directly.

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

## Scientific calculations

Pure calculation modules live in `src/common/model/` and are shared by the screen models:

| Module | Responsibility |
|---|---|
| `massFormula.ts` | Individual SEMF terms, valley of stability and least-squares coefficients |
| `qValues.ts` | Q values from atomic mass excesses and allowed/observed decay verdicts |
| `separationEnergies.ts` | One- and two-nucleon separation energies and particle-bound checks |
| `isobars.ts` | Mass-parabola fitting, beta and double-beta transitions, Mattauch checks |
| `halfLifeTrends.ts` | Geiger–Nuttall and Sargent points and fits |
| `energyRelease.ts` | Fission and fusion Q values and binding-curve estimates |
| `decayChains.ts` | Branch-aware graph tracing, including delayed particles and isomers |
| `bateman.ts` | Exact branching activities as sums of exponentials |

The stability definition is shared by the map colours, census and isobar markers. `ensdf` means
no observed decay; `effective` additionally counts half-lives above 10¹⁵ years. Branch tracing
includes branches of at least 0.01 percent and subtracts delayed-particle sub-branches from their
inclusive beta branches. These choices affect scientific answers, so preserve them when changing
presentation code.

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

Numeric UI, chart, and layout constants are centralized in `src/NuclideChartConstants.ts` (physical
constants live in `src/common/model/NuclearConstants.ts`). `NuclideChartColors.ts` defines default
and projector colours as well as the centralized luminance-picked `contrastTextDark` and
`contrastTextLight` label colours used on map and chain fills (`NuclideMapNode.ts`,
`ChainDiagramNode.ts`), keeping views free of hardcoded hex literals. Data palettes in
`src/common/view/mapColors.ts` and those contrast choices are documented exceptions in `AGENTS.md`.
Use `NuclideChartPanel` and `NuclideChartButtonOptions` for consistent control surfaces.

## Localization, preferences and accessibility

`StringManager.ts` exposes English, French and Spanish string Properties with key-parity checks.
Screen labels, controls, help and live descriptions follow locale changes, using typed keys for
chart colourings, decay categories, half-life views, and mass-formula terms. Layout uses bounded
content regions and text width limits so longer translations fit.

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

## Validation and distribution

Requires **Node ≥ 26**.

Run `npm run lint && npm run check && npm run check:architecture && npm run check:unused && npm run build && npm test`
before delivery (`npm run test:architecture` runs `tests/architecture.node-test.ts` and
`tests/biome-plugins.node-test.ts`). Unit tests under `tests/model/` cover snapshot decoding, mass
formulas, Q values, separation energies, isobars, half-life trends, energy release, decay tracing,
Bateman solutions, pairing census, and formatting; `tests/memory-leak.test.ts` checks WeakRef/GC
disposal of runtime-created objects.

`npm run test:browser` (`tests/browser/layout.spec.ts`) checks all six screens in all three locales,
projector mode, and the six home-screen icons. Set `FUZZ_PORT` to a free port when other simulations
are running; `SCREENSHOT_DIR` saves visual review images. `npm run test:soak` runs the headless
(`tests/soak/headless.soak.ts`) and browser (`tests/soak/browser.spec.ts`) memory soak suites,
exercising real Reset-All cycles. `npm run test:fuzz` / `npm run test:fuzz:quick`
(`tests/fuzz/fuzz.spec.ts`) exercises pointer and keyboard input with runtime assertions enabled.

Vite builds a relative-path PWA in `dist/`. Workbox caches the simulation and bundled data for
offline use. `npm run build:single` produces the alternative self-contained HTML build.
`public/screenshots/` supplies the PWA installation previews; `assets/screenshot.png` is the
fleet-standard chart capture consumed by Baton's catalog thumbnail generator. CI and Pages deploy
call the reusable workflows in OpenLyceum/Baton. The catalog, org profile and workspace README are
maintained in their own repositories, following
[Baton's `doc/add-simulation.md`](https://github.com/OpenLyceum/Baton/blob/main/doc/add-simulation.md).
