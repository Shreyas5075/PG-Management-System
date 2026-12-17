# 0005 — "No role conditionals in components" enforced as a literal ban

**Decision.** The Section 13 criterion is enforced as an ESLint `no-restricted-syntax` rule banning comparison against role and status string literals inside `views/`, rather than banning conditionals outright.

**Trade-off.** A View can still branch — on `state.canApprove`, which is what we want — so the rule permits some logic in components; banning all conditionals would have made list rendering and empty states impossible to express.
