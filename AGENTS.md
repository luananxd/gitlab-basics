# Weathever agent instructions

## Product

Weathever is a minimal weather application using OpenWeather. The core flow is to choose any city worldwide and view
the forecast for the 24 hours of a selected calendar day. Desktop and tablet are the primary devices.

Preserve the existing languages, RTL support, unit switching, and mobile adaptation as the application evolves.

## Collaboration and decisions

- Act as a technical implementer and, when requested, a designer. The user owns architectural decisions.
- Work directly on the requested task; a separate planning phase is optional.
- Obtain agreement before fundamental changes involving dependencies, state management, or API access, such as choosing
  or replacing libraries, changing the state architecture, or changing the API integration strategy. Implement routine
  details and fixes within an approved approach independently.
- Concrete API choices and future infrastructure decisions belong in separate sessions. Treat them as unresolved until
  agreed with the user.
- Before changing UI, layout, styles, visual assets, or interaction states, read [DESIGN.md](DESIGN.md).
- Keep these project instructions and design guidance in English.
- Preserve unrelated workspace changes. Perform mutating Git operations, including commits, pushes, and branch changes,
  only at the user's explicit request. Read-only Git inspection is allowed.

## Engineering principles

- Reuse existing components, utilities, and CSS tokens. Follow the approaches already established in the relevant code.
- Keep changes focused on the task. Introduce abstractions for a concrete need in the requested work.
- In Vue setup code, group declarations in this order: props, emits, and models; composable calls; reactive state;
  computed values. Separate each nonempty group with a blank line. Keep imports and type declarations before these
  groups, and watchers, lifecycle registrations, and event handlers after them.
- Inspect project configuration for runtime requirements, scripts, formatting, and code conventions rather than copying
  those settings into documentation.
- Verify descriptions in README against the current code and configuration. Historical intentions are not approval to
  introduce an architecture or feature.

## Modern web platform and compatibility

- Prefer the latest stable HTML, CSS, JavaScript, and browser API capabilities that serve the task and approved design,
  including [Baseline Newly available](https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility).
- Verify each proposed capability against current official documentation and
  [MDN browser compatibility data](https://github.com/mdn/browser-compat-data). Check support when making the change;
  Baseline status alone does not establish support in older browser versions.
- Support the latest two stable major versions of Chrome, Firefox, and Safari on desktop and tablet, including Safari
  on iPadOS. Evaluate versions at the time of the change.
- Use [progressive enhancement](https://developer.mozilla.org/en-US/docs/Glossary/Progressive_Enhancement): provide a
  functional base, then enable enhancements through feature detection. Use CSS support queries or JavaScript capability
  checks as appropriate.
- In a fallback, preserve access to the forecast, settings, and accessible interaction. Visual effects and presentation
  details may simplify. Verify the fallback path as well as the enhanced path.
- Obtain user agreement before adopting experimental or flag-dependent capabilities.

## Verification

- After code changes, run lint, type checks, and the configured tests using the scripts in `package.json`. Apply the
  project's configured formatting checks as well. Report which checks ran and what they covered; distinguish tooling
  tests from application behavior tests.
- For UI changes, also follow the visual verification guidance in [DESIGN.md](DESIGN.md).
- After code changes, run `npm run dead-code` for Knip analysis; it is also included in `npm run check`.
  Use `npm run dead-code:fix` for automatic cleanup after reviewing the analysis report.
- For documentation-only changes, check formatting, references, and consistency with agreed decisions. Code checks are
  not required for those changes.
