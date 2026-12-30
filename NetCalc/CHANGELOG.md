# Changelog — NetCalc 1.0

## Expanded learning library
- Rewrote the Networking Reference Book as a structured 28-chapter guide with worked examples, safe Linux commands, troubleshooting steps and practical design guidance.
- Rebuilt the Cheat Sheet as a multi-section Networking Cheat Book with subnet tables, common ports, protocols, Linux commands and a troubleshooting workflow.
- Added chapter navigation and chapter count.
- Added responsive layouts and print styling for the cheat book.
- Clarified special IPv4 /31 and /32 cases, IPv6 NDP, DNS TCP/UDP, HTTPS/HTTP3 and NAT/firewall distinctions.

## Release identity
- Product release remains NetCalc 1.0.
- Build-history identifiers are not used as the public product version.

## Final 1.0 quality update — 30 December 2026
- Kept Reference Book chapter navigation visible while reading, with its own scroll area on smaller screens.
- Corrected chapter navigation labels and separated the study guide from the 27 numbered chapters.
- Updated offline cache version to ensure clients refresh the final interface.
- Included distinct local and LAN Windows launchers using separate ports.

## Final candidate 2
- Removed the unverified 99Labs invention workshop from the Reference Book.
- Removed speculative AIRNODE references from the educational book.
- Kept the practical networking chapters and lab capstone.
- Changed the Reference Book to independent navigation and reading scroll panes on desktop and mobile.
- Reset only the reading pane when changing chapters.

## Reference Book scroll correction — candidate 3
- Removed both `scrollIntoView()` calls from chapter selection. Chapter changes now reset only the reading pane's `scrollTop`, avoiding programmatic scrolling of the outer page.
- Removed a later mobile navigation override that reintroduced a positional offset and max-height constraint.
- Bumped the service-worker cache name so offline clients can fetch the corrected files.
- Core calculation tests remain unchanged; browser/device verification is still required.

## 1.0.0 — Desktop packaging preparation
- Added a secure Electron desktop shell for Windows, Linux and macOS.
- Added Electron Builder targets for Windows NSIS, Linux AppImage/deb, and macOS DMG (Intel and Apple Silicon).
- Added a GitHub Actions workflow that runs tests on each platform and publishes installers for version tags after all platform jobs pass.
- Replaced the obsolete Inno Setup template with Electron Builder packaging.
