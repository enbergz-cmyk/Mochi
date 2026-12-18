# Mochi 13.2 — Songs & Small Shops

## Music
The existing autonomous music action creates a saved score, with a stable seed, title, mood/style, and optional five-degree motif chosen by the local language model. The same compact procedural composer runs offline. It generates an original four-bar melody with a bass part, related phrases and a cadence. The four instruments are synthesized (not sampled). Each track is about 8–12 seconds. The browser generates a mono 16 kHz PCM WAV only when the user explicitly plays or downloads it; audio data is not kept in the save. No autoplay, API, worker request, subscription or external audio asset is added. Max two tracks per simulated day, up to 120 saved scores, with priority for favorites (max 100). A manual "compose together" action obeys the same limits and needs checks. Historical text mentions of humming are not retroactively made into songs.

## Shop
Mochi independently opens a small shop when he has at least 38 fictional duck coins and three wood; the opening costs 8 coins and three wood. A single simulation hour can open, stock or sell, not all three. New stock costs wood, is limited to six, and consists of actual art prints, music copies, and original small wooden craft objects. Originals are retained. The same original is not repeatedly copied for sale while it remains in his collection. Neighbors have separate capped, renewed daily fictional spending allowances of 8 coins; only arrived residents can visit. Sales transfer from this allowance, remove one real stock item, credit Mochi, and create recorded customer events. The initial reserve is an opening constraint, not a guarantee against other preexisting game expenditures. The same shared town layout shows the pavilion and the market stall with its actual inventory in both graphics modes. No external economic integrations.

## Compatibility
Preserves the current save key. Old saves gain an empty music collection and shop plan; no prior resources, relationships or works are reset. Offline progression, life book, chat facts and action selection use the same actual records. No extra inference calls or increase to Gemma's token cap. iPhone hardware/Gemma device testing remains necessary.

Tests: node tests/music-market.cjs; node tests/brain-smoke.cjs; node tests/gemma-budget.cjs; node tests/village-sim.cjs.
