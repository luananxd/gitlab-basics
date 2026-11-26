# Weathever visual design

## Authority

The visual system follows **Material Design 2** and the existing application design:

- [Figma: Application page](https://www.figma.com/design/7MzvDUOJSppfC0NVufeNhN/%F0%9F%A6%8A-CI-CD-Essentials?node-id=4-2)
- [Material Design 2 guidelines](https://m2.material.io/design/guidelines-overview)

Figma is the visual source of truth and takes precedence over conflicting CSS. Inspect the relevant frame and component
variants before implementing a visual change. Use the existing CSS tokens and components to realize that design;
identify discrepancies and align the affected implementation with Figma.

Agreed product requirements determine behavior, copy, and the meaning of data. Labels, forecast values, and units in
Figma are examples unless confirmed as requirements. Apply the product scope in [AGENTS.md](AGENTS.md) when sample
content differs from the agreed behavior.

## Reference frames

| Layout                     | Figma frame                                                                                                | Inspected frame size |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------- |
| Desktop                    | [Desktop](https://www.figma.com/design/7MzvDUOJSppfC0NVufeNhN/%F0%9F%A6%8A-CI-CD-Essentials?node-id=8-5)   | 1440 × 1044          |
| Tablet                     | [Tablet](https://www.figma.com/design/7MzvDUOJSppfC0NVufeNhN/%F0%9F%A6%8A-CI-CD-Essentials?node-id=12-185) | 1024 × 1342          |
| Existing mobile adaptation | [Mobile](https://www.figma.com/design/7MzvDUOJSppfC0NVufeNhN/%F0%9F%A6%8A-CI-CD-Essentials?node-id=13-477) | 360 × 1242           |

These dimensions describe the inspected reference frames, not fixed page heights. Inspect current frame bounds rather
than deriving geometry from frame names. Use [breakpoints.css](src/assets/styles/breakpoints.css) for the implemented
responsive boundaries.

## Visual principles

- Follow the existing Roboto typography, white canvas, purple primary elements, pink chart accent, and neutral supporting
  surfaces. Read exact values from Figma and the shared styles.
- Give temperature the strongest visual emphasis. Keep descriptions and secondary weather metrics easy to scan.
- Use the established white cards, subtle elevation, small corner radii, weather photography, and icon language.
- Preserve the composition: header, day selection, weather overview and forecast, settings, then footer.
- On desktop, place the weather overview beside the hourly forecast. On tablet, use the horizontal overview card with
  the forecast below it.
- Follow the day-card variants for each layout. The active day uses the primary surface with contrasting text and icons.
- Keep location, unit, and language controls consistent with the designed field variants. Allow localized labels and
  values to fit, and preserve RTL behavior.

## Implementation references

| Concern                                              | Existing source                                                                              |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Colors, spacing, elevation, radii, shared type sizes | [tokens.css](src/assets/styles/tokens.css)                                                   |
| Text styles and font faces                           | [typography.css](src/assets/styles/typography.css), [fonts.css](src/assets/styles/fonts.css) |
| Responsive boundaries                                | [breakpoints.css](src/assets/styles/breakpoints.css)                                         |
| Shared dropdown presentation                         | [BaseSelect.vue](src/components/shared/BaseSelect.vue), [BaseAutocomplete.vue](src/components/shared/BaseAutocomplete.vue) |
| Application shell                                    | [MainLayout.vue](src/components/layouts/MainLayout.vue)                                      |
| Shared UI primitives                                 | [Shared components](src/components/shared/)                                                  |
| Weather-specific composition and cards               | [Weather components](src/components/weather/)                                                |
| Icons and weather images                             | [Icons](src/assets/icons/), [Weather images](src/assets/images/weather/)                     |

Keep exact design values in their existing sources. Reuse or extend the established primitives for the requested work.

## Missing elements and states

When the requested element or state is not covered by Figma:

1. Inspect the existing component variants and CSS, then describe the design gap to the user.
2. Obtain user agreement before creating the missing design. Offer to generate the element as an isolated proposal,
   separate from the main mockup.
3. After agreement, develop the separate proposal using the established visual language and Material Design 2.
4. Integrate the agreed design within the requested scope. Keep the canonical layout intact during exploration.

This applies to new loading, error, empty, offline, or interaction states as well as new components. Material Design 2
informs a proposal; it does not replace the user's approval of a design missing from the application mockup.

## Visual verification

- Compare affected UI with the current desktop and tablet reference frames in a browser, using their viewport widths.
- Check the affected date selection, settings, translated content, RTL layout, keyboard interaction, and visible focus.
- Check responsive transitions and preserve the existing mobile adaptation when shared styles or components change.
- Verify both enhanced presentation and its fallback against the compatibility policy in [AGENTS.md](AGENTS.md).
- Identify browser paths or visual states that could not be checked rather than treating them as verified.
