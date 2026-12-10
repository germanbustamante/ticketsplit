# Repository rulesets

The branch policy, kept as files so it is reviewed like code. To apply them on a fresh repository:

```bash
gh api -X POST repos/germanbustamante/ticketsplit/rulesets --input .github/rulesets/main-history.json
gh api -X POST repos/germanbustamante/ticketsplit/rulesets --input .github/rulesets/main-pull-requests.json
```

To change one, `PUT repos/germanbustamante/ticketsplit/rulesets/{id}` with the edited file
(`gh api repos/germanbustamante/ticketsplit/rulesets` lists the ids).

- `main-history`: `main` can't be deleted or force-pushed.
- `main-pull-requests`: `main` only moves through a pull request, rebased, with
  `App lint, types and tests` green (the server's checks live in `ticketsplit-server`, ADR 0006).
  Approvals are 0 while the team is one person. Nobody bypasses it, the owner included.

Tester builds come from a tag `vX.Y.Z` on `main` (ADR 0008), so no other branch needs a ruleset.
If the app ever goes to the stores, fuelvo-app's release flow (`development` →
`release/X.Y.Z` → `main`) and its rulesets are added then, in their own ticket.
