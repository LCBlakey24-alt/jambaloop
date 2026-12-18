# Jambaloop contributor instructions

1. Read [README.md](README.md), then [the game specification and ordered roadmap](docs/GAME_BUILD_GUIDE.md). Check the current branch, open PRs and relevant release evidence before choosing work.
2. Work on the existing Node/Express game. Follow the user's current request; if it leaves the next task open, pick the smallest uncompleted high-priority item with a verifiable result. Read its mode's engine, client projection and tests before modifying it.
3. Treat current source and tests as implementation evidence, latest explicit owner choices as product direction, and dated handoffs as historical context. If these disagree, report that and check before changing rules. A roadmap is not approval to implement everything in one pass.
4. Preserve account-free guest play, TV/phone roles, server ownership, hidden-data isolation, reconnect behavior, accessible controls, family defaults and original assets. Games can differ in rules; verify their own contracts rather than adding a global setting.
5. Add or run the relevant regression tests, report exact scope and verification gaps, and update the roadmap if the status changed. Do not merge, deploy, publish, buy services, change subscriptions or alter external account settings based solely on this document.

Logos, colours and fonts: read [the branding guide](docs/BRANDING_ASSETS.md) first. Use the official logo files exactly as they are; do not redraw, regenerate or recolour them.

Suggested starting prompt: **Read README.md and follow AGENTS.md. Check the current branch and tests before taking the next unfinished Jambaloop roadmap item.**
