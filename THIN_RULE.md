# Thin Rule agent rules

Thin Rule is the shared UI system for Brian's projects. Read this file before changing a user-facing screen. Preserve the existing layout, information architecture, behavior and accessibility unless the issue explicitly asks for a change.

## Visual rules

- Use thin rules: 1px borders and separators, with enough whitespace that the line remains quiet.
- Use square corners. Do not add rounded cards, pills or decorative containers.
- Treat the page as paper and ink: a light paper background, near-black text and restrained signal color.
- Use mono for data, figures, timestamps, IDs, status labels and other operational metadata.
- Keep color restrained. Use an existing semantic signal color rather than introducing a new palette.
- Do not add decorative motion, autoplay, parallax, ornamental gradients or animation that does not communicate state.
- Missing or unavailable data must say `Unavailable`; never turn missing data into zero, an empty success state or a quiet-night claim.
- Text carries meaning. Charts and figures supplement text and must not be the only way to understand a state.
- Keep component height stable across states, truncate long text with an ellipsis, and support widths down to 280px.

## Typography

The serif version is the default. Use ET Book for headings and body text, self-hosted from the project's licensed font files when they are available. Preserve the original serif fallbacks where an existing project has them.

The sans version is one switch away and applies to both headings and body text. Its stack is:

```css
Archivo, 'Franklin Gothic Medium', 'Arial Narrow', Arial, sans-serif
```

Load Archivo from Google Fonts for the sans version. The original Franklin stack remains as fallback; do not remove Arial Narrow.

The mono stack is:

```css
'Courier New', 'Courier Prime', monospace
```

Courier New comes first. Load Courier Prime from Google Fonts so Android has a mono fallback. Do not put Courier Prime before Courier New.

Implement the serif/sans choice as a single body-and-heading token or switch. Do not scatter hard-coded font families through individual components.

## Components and tokens

- Install and reuse an existing component when it already expresses the required behavior, state, semantics and interaction.
- Propose a new component when no existing component fits without changing its meaning or creating an accessibility or state mismatch. Put the proposal in the issue, not in an unrequested redesign.
- Components use core tokens for paper, ink, muted text, rules, accent, status colors, type and spacing. Do not hard-code colors or spacing that should be a token.
- Projects may set only their approved accent color, type scale and density. Do not change the core tokens to solve a one-screen preference.
- Keep controls keyboard reachable, with visible focus, disabled and error states.
- Keep operator screens observation-only unless the issue explicitly authorizes an action.

## Do not do this

- Do not copy code, assets or registry installs from Affect UI; use it only as inspiration.
- Do not replace a working layout with a new dashboard, add a sidebar, or move features while applying Thin Rule type and rules.
- Do not invent a new component when an existing one works.
- Do not use rounded cards, thick decorative borders, noisy color, motion for decoration, or an icon without text that carries the state.
- Do not show `0` when the source is unavailable, hide an unavailable source, or imply that no work happened.
- Bad example: add a rounded card with a gradient and a spinning icon to make an empty state feel active.
- Bad example: render an unavailable quota as `0% remaining` because the number is easier to scan.
- Bad example: introduce a new component and hard-coded color when an existing tokenized component already fits.
- Do not change behavior, data access, permissions, routes or live-control boundaries in a typography-only pass.