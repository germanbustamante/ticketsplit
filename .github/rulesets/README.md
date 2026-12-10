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

### The release flow (ADR 0008), not applied yet

`development.json` and `release-branches.json` are drafted for the `development` →
`release/X.Y.Z` → `main` flow and are applied with the first store build, all in one step:

```bash
git push origin main:development
gh api -X POST repos/germanbustamante/ticketsplit/rulesets --input .github/rulesets/development.json
gh api -X POST repos/germanbustamante/ticketsplit/rulesets --input .github/rulesets/release-branches.json
gh api -X PATCH repos/germanbustamante/ticketsplit -f default_branch=development
```

Then, in `main-pull-requests.json`, `allowed_merge_methods` becomes `["merge"]` (a release reaches
`main` with a merge commit) and is PUT back, and `ci.yml`'s `push` trigger adds `development` and
`release/**`.

- `development`: can't be deleted or force-pushed; tickets are rebase-merged, `main` comes back
  with a merge commit; `App lint, types and tests` green.
- `release-branches`: `release/**` can't be force-pushed; fixes arrive through a rebased pull
  request with the check green. Deleting one after its merge into `main` is allowed.
