# Nuclide Chart — Model

See [implementation notes](implementation-notes.md) for the data pipeline and numerical safeguards.

## Overview

Select a ground state on **Chart** and follow it across **Binding Energy** (binding curves,
mass fits and energy release), **Shells** (separation energies), **Isobars** (β transitions)
and **Half-Lives** (decay trends). **Decay Chains** has its own choice of series or fission
system. The initial selection is Fe-56. Magic-number guides start on.

## Data and map controls

The [IAEA Live Chart](https://www-nds.iaea.org/livechart/) snapshot retrieved **2026-11-12**
contains 3,386 ground states. The ground-state file also records an extraction date of
2023-10-18. Masses come from AME2020, half-lives and modes from ENSDF and NUBASE2020.
The map starts at 1× zoom (maximum 16×), coloured by decay mode. Other colourings show
half-life, B/A, mass-formula residual, abundance, measurement status, quadrupole moment or spin.
The optional half-life filter starts off, with a threshold of Earth's age adjustable from
1 to 10²⁵ s. It dims shorter and unknown half-lives and exempts states classified as stable.

| Quantity | Column | Notes |
|---|---|---|
| Binding energy per nucleon B/A | `binding` | keV; total B = A · B/A |
| Atomic mass excess Δ | `massexcess` | keV, AME2020; `me_systematics = Y` marks an estimate (808 nuclides) |
| Half-life | `half_life_sec` | s; null when stable or unknown; `operator_hl` marks limits, which are not plotted as values |
| Decay branches | `decay_1..3`, `%` | ENSDF codes (A, B-, EC+B+, B-N, IT, SF, …); delayed-particle modes are part of their parent β branch |
| Sₙ, Sₚ | `sn`, `sp` | keV |
| Spin and parity, abundance, radius, moments | `jp`, `abundance`, `radius`, `electric_quadrupole`, `magnetic_dipole` | as given |
| Isomers | `levels` | Pa-234m, Tc-99m, Ta-180m, Am-242m only |
| Fission yields | `independent_fy`, `cumulative_fy` | per fission; U-235 and Pu-239 thermal, U-238 fast; sum of independent yields ≈ 2 |

**Stability.** ENSDF "STABLE" gives 244 nuclides (140 even–even, 52 even-Z/odd-N, 48 odd-Z/even-N, 4 odd–odd).
The effective definition also accepts t½ > 10¹⁵ y except upper limits. This gives 271 (161, 55, 50, 5). The census excludes isomers such as Ta-180m.

## Binding Energy and the valley of stability

Ni-62 leads the measured B/A ranking at 8.7946 MeV, followed by Fe-58 and Fe-56.
The semi-empirical formula models total binding in MeV.

    B(Z, A) = a_V A − a_S A^(2/3) − a_C Z(Z−1)/A^(1/3) − a_A (A−2Z)²/A + δ,
    δ = +a_P A^(−3/4) (even–even), 0 (odd A), −a_P A^(−3/4) (odd–odd)

The default fit minimizes the sum of squared **total** binding residuals for the 2,484
non-estimated entries with binding data and A ≥ 16. All terms start enabled. The resulting
RMS residual is 3.32 MeV. The Krane preset provides a separate comparison.

| Coefficient (MeV) | Default fit, rounded | Slider | Krane |
|---|---:|---:|---:|
| Volume | 15.41 | 10–20 | 15.5 |
| Surface | 16.86 | 10–25 | 16.8 |
| Coulomb | 0.695 | 0.4–1 | 0.72 |
| Asymmetry | 22.50 | 10–35 | 23 |
| Pairing | 32.2 | 0–60 | 34 |

- **The valley of stability:** Z_valley(A) = (4a_A + a_C A^(−1/3)) / (8a_A/A + 2a_C A^(−1/3)), which gives
  91.6 at A = 238 with Krane’s coefficients.
- **The residual** B_measured − B_formula shows extra binding near shell closures,
  including Sn-132 and Pb-208.

## Q values (Chart Q-value dialog)

From atomic mass excesses (the electrons are already included):

    Q_α = Δ(Z, N) − Δ(Z−2, N−2) − Δ(⁴He)       Q_β⁻ = Δ(Z, N) − Δ(Z+1, N−1)
    Q_EC = Δ(Z, N) − Δ(Z−1, N+1)               Q_β⁺ = Q_EC − 2mₑc²
    Q_ββ = Δ(Z, N) − Δ(Z+2, N−2)               Q_p = −S_p,  Q_n = −S_n

For proton and neutron emission the predictor negates the tabulated separation energies.
The positron correction uses mₑc² = 510.99895 keV. Positive Q is classified by whether a
matching branch code appears in the snapshot. For instance U-238 double β⁻ has positive Q
but no matching entry. Q ≤ 0 is forbidden. A missing required mass or separation energy
gives a fourth verdict, unknown.

## Separation energies (Shells)

    S_n = B(Z, N) − B(Z, N−1)    S₂ₙ = B(Z, N) − B(Z, N−2)    (and the proton analogues)

The screen starts on S₂ₙ with estimates hidden. Comparing like parity suppresses the pairing zigzag. The drops just past the magic numbers are:

| From → to | Drop (MeV) |
|---|---|
| Ca-48 → Ca-50 | 5.7 |
| Sn-132 → Sn-134 | 6.5 |
| Pb-208 → Pb-210 | 5.0 |

The drip-line overlay requires positive tabulated Sₙ and Sₚ. It also requires positive
S₂ₙ and S₂ₚ wherever calculable. O-26 has S_n > 0 but S₂ₙ < 0, so it
is not bound.

## Isobars

The mass control covers A = 1–294 and follows the selection.

- **Parabolas.** For each A, Δ(Z) of the measured isobars within 5 charge units of Z_valley is fitted with a
  parabola: one for odd A, and separate ones for even–even and odd–odd for even A.
- **Allowed steps.** Single-β steps are allowed when the neighbour is lighter. With no downhill single step,
  a state is counted as β-stable if both neighbours are known or it lies less than three
  charge units from the valley. Only then are downhill double β⁻ and double capture shown.
- **Results.**
  - Ge-76 → Se-76 has Q = 2.039 MeV.
  - Te-130 and Xe-136 have downhill double β⁻ steps but no downhill single β step.
  - No A from 1 to 260 has two neighbouring β-stable isobars (Mattauch's rule, mass-based).
    With "half-life over 10¹⁵ years" counted as stable, V-50, Cd-113 and Te-123 count as stable beside a
    stable neighbour: their β decay is allowed but extremely slow.

## Half-Lives

The initial plot uses a logarithmic time scale against A. Switch to a linear scale or plot
against distance from the valley. Both decay fits require an unqualified positive half-life,
a measured parent mass, positive Q and a known positive branch fraction. Partial half-life
is total half-life divided by that fraction.

- **Geiger–Nuttall.** For even–even α emitters, log₁₀ of partial half-life in seconds
  is fitted against Q_α^(−1/2) in MeV^(−1/2) for each element.
  - Among even Z from Po through Cf, radon has R² ≈ 0.985 and the others exceed 0.99.
  - Po-212 (Q 8.954 MeV) and Th-232 (Q 4.082 MeV) differ by 24.2 orders of magnitude.
- **Sargent.** Fitting log partial t½(β⁻) against log Q_β⁻ over 965 emitters gives a slope of −5.6. The guide value
  is about −5 for allowed decays; forbidden decays sit far above the line.
- **Age of the Earth.** 4.54 × 10⁹ y (Dalrymple 2001). 25 ground states with measured radioactive half-lives have longer half-lives.

## Decay Chains

The series starts at U-238 and one billion years. A logarithmic slider spans 1 s to 30 billion
years. The fission view starts with thermal U-235 and A = 137 (range 66–172). The mass-yield
curve sums independent yields over Z and level. The selected isobar list also gives cumulative
yields, which include feeding from other products.

- **Tracing.** The model follows supported branches ≥ 0.01 % with known daughters. Delayed-particle percentages are subtracted from their
  parent β branch, and the remaining fractions are renormalized.
- **The four series** come out with A mod 4 = 0 (Th-232), 1 (Np-237), 2 (U-238) and 3 (U-235).
  - Th-234 β⁻ feeds Pa-234m (1.16 min). Its 0.16 % IT branch reaches Pa-234.
  - Bi-212 splits 64.06 % β⁻ and 35.94 % α.
  - Bi-214 sends 0.021 % by α to Tl-210.
  - The Np-237 series runs through Bi-209 (α, 2 × 10¹⁹ y) to Tl-205.

**Bateman.** For a branching chain dN_i/dt = −λ_i N_i + Σ_p f_pi λ_p N_p, every N_i(t) = Σ_j c_ij e^(−λ_j t) with

    c_ij = Σ_p f_pi λ_p c_pj / (λ_i − λ_j)  (j ≠ i),     c_ii = N_i(0) − Σ_(j≠i) c_ij.

Start with one unit of parent and no daughters. Activity is λᵢNᵢ, where λᵢ = ln 2 / t½
for a radioactive state and zero for a stable end. Precomputed coefficients let the time
slider evaluate each population directly.

**Dating clock.** The displayed age is ln(1 + N_end/N_parent)/λ_parent. The end points are the stable
members and any that outlive the parent at least 1000 times over: in the Np-237 series, atoms collect in
Bi-209 (2 × 10¹⁹ y), so it counts beside Tl-205. The clock assumes a closed sample and neglects atoms
still in intermediate states, so it underestimates the elapsed time while daughters accumulate.

## Energy release

- **Fission.** U-235 + n → light + heavy + 2n, with light A from 72 to 117 (default 95).
  The model approximates the ends of the β⁻ chains by the largest measured B/A for each mass
  number. The mass balance therefore includes subsequent decay energy.
  - For A = 95 + 139 (Mo-95 + La-139), Q = 207.8 MeV.
  - The curve estimate is (nucleon-weighted fragment B/A − U-235 B/A) × 235 = 0.897 MeV × 235 ≈ 211 MeV.
- **Fusion.** Q = Σ Δ(reactants) − Σ Δ(products):

| Reaction | Q (MeV) |
|---|---|
| D–T | 17.59 |
| pp chain, net (including annihilation) | 26.73 |
| Triple α | 7.275 |
| Fe-56 + α → Ni-60 | 6.3 |

  The last shows that fusing past iron can still release energy.

## Simplifications and assumptions

The chart shows evaluated ground states and a few selected levels. At most three branch codes
are stored per ground state. Absence from that list cannot establish that a channel never
occurs. The Q test ignores transition rates and barriers. The smooth mass formula omits shell
structure. The chain solver follows a reduced network, and its dating estimate has no initial
daughter or material-loss correction.

## References

- [IAEA Nuclear Data Section, Live Chart of Nuclides](https://www-nds.iaea.org/livechart/),
  including ENSDF levels and evaluated fission yields. All three tables were retrieved on
  2026-11-12. See [credits](../CREDITS.md) for the AME2020 and NUBASE2020 papers and
  [the snapshot script](../scripts/data/fetch-nuclides.ts) for refresh instructions.
- [Mass formula](../src/common/model/massFormula.ts) for the Krane parameterization.
  [Nuclear constants](../src/common/model/NuclearConstants.ts) records the CODATA 2018 electron
  rest energy, a 365.25-day year and the Dalrymple (2001) Earth-age reference.
