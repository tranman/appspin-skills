<!-- appspin-delivery: begin -->

## How we work

The appspin delivery standard is at `.agents/skills/appspin-delivery/standard.md`: read it before changing how anything here is built, reviewed or released.

These never vary:

- Minimal: the least code, tests and text that do the job — nothing unasked, no handling for a case that cannot happen, no abstraction for one use, nothing added to lines you did not change; leave what you touch smaller where you can. A comment is one line, only where the code would otherwise look wrong; the reasoning goes in the pull request.
- Code with superpowers, or the tool `.config/appspin/delivery.json`'s `roles.coding` names instead.
- The push hook, the pull request template, an App's deploy, promote, and staging workflows, and this section are the package's, rewritten by adopt: never edit them here; customizations go where the reference's Package pieces table says.
- After cloning, run the task runner's `setup` once: it turns the push hook on.
- In a trial whose end has not run, start each session by saying where it stands, as appspin-delivery's Guide a trial says.
- At the end of a branch:
  1. For an App, run `e2e` on a local copy with the branch's migrations, if any, applied to its database, fix what the change broke, and record the result in **Seen**, or that the App cannot start locally. If a migration fails there, fix the file before the push and record it in **Seen**. If others test against its database, apply no migration to it without the operator's word, as appspin-delivery's End a branch says.
  2. Push the branch.
  3. Review it with `appspin-review`, or the tool `roles.review` names instead.
  4. Open the pull request on the operator's "approved".

These are defaults; a project changes one by a line of its own outside this section:

- Name an item's branch its number and two or three words, such as `526-cf-tokens`.
- On a batch branch, each item is reviewed as it is built.

<!-- appspin-delivery: end -->
