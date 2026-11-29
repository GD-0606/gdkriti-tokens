# Changesets

Every PR that changes what consumers get needs a changeset. Run:

```powershell
pnpm changeset
```

Pick the bump (major = breaking, minor = new feature, patch = bug fix) and write one line
about the change. CI turns these files into a version bump and a CHANGELOG entry.

> 0.1.0 was published by hand, so it has no changeset. Changesets start from 0.1.1.
