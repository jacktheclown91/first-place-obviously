// The two easing helpers every scripted scene was re-declaring for itself.
//
// Seven copies of clamp01 and five of smoothstep had accumulated across the
// Act 4 scenes and renderers before this module existed. One home, imported
// everywhere, so a fix to either lands once.

export const clamp01 = (value) => Math.max(0, Math.min(1, value));

/** Smoothstep: eases in and out across 0..1. */
export const smooth = (t) => t * t * (3 - 2 * t);
