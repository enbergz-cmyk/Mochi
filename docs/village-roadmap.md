# Mochi: village architecture (13.1)

Mochi remains the protagonist and the only character using the local language model.

## Simulation contract

- `village.js` owns serializable resident state, arrival dates, schedules, relationship affinity, gift records and shared construction jobs. The game clock calls it once per simulated hour, including offline catch-up.
- Initial arrival happens when the save is migrated to 13.1. Otis, Anya and Pip move in over three simulation days. A resident is not considered acquainted with Mochi until an actual meeting is recorded. Any prior imagined Anya is separate from the new resident.
- Social needs, activity weights and actual encounters influence Mochi's values and decisions; structured model actions can suggest a visit, but model prose never mutates village state.
- A shared job requires three distinct simulated building sessions. It creates a specific object in both renderers only when complete. Community materials are separate from Mochi's private duck coins. Small gifts are records and low-poly porch objects.
- Renderers interpolate visual positions from authoritative simulated locations. Camera visits do not change simulation history.
- The event log is bounded; milestone memories and daily life-book entries retain salient events. Existing save key and model safety budgets are unchanged.

## Research rationale

Use a lightweight needs/utility scoring model for residents and grounded memory retrieval for the protagonist. This adapts the observation/planning/reflection distinction from [Generative Agents (Park et al., 2023)](https://arxiv.org/abs/2304.03442) without running additional language models. See also [Utility AI](https://docs.gamecreator.io/behavior/utility-ai/) for scoring alternative behaviors by needs.

## Subsequent planned phases (not implemented in 13.1)

1. 13.2: A deterministic inventory and transaction ledger. Job outputs become stock; explicit balances, price and inventory checks gate transactions. Visitors can buy actual finished artwork and goods, not model-invented sales. Use fake duck coins only. Add customer events to Mochi's memories. NPC stock and budgets should be capped; use transparent sink/source rules for virtual economic balance.
2. 13.3: Data-driven district and room definitions with saved object placements. Separate actual building approvals from small decorative/community objects. Only render the active district/room on mobile; persistence and clock remain global. Build interactive museum/cafe/gallery from inventory and the project ledger.
3. 14.0: A saved travel state machine (planned, departed, arrived, explored, returned). Define distinct destinations with authored procedural world modules, transit durations, and actual discoveries. Only transfer souvenirs and memories after a completed excursion. Miso stays or travels according to the simulated plan. Offline advancement processes the same travel transitions; no generated claim can skip them.

## Test commands

    node tests/brain-smoke.cjs
    node tests/gemma-budget.cjs
    node tests/village-sim.cjs

The tests use a mock inference worker; device-specific GPU stability still needs physical phone testing.
