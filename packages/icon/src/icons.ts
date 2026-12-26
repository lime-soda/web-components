import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from 'lit';

/**
 * The icons by name, each drawn as lines on a 16 by 16 grid.
 *
 * Only what the components here use. An application adds its own with
 * `registerIcons`, and replaces one of these by using its name.
 */
const icons = new Map<string, SVGTemplateResult>([
  ['arrow-down', svg`<path d="M8 3v10M4 9l4 4 4-4" />`],
  ['arrow-up', svg`<path d="M8 13V3M4 7l4-4 4 4" />`],
  ['check', svg`<path d="M3 8.5l3.5 3.5L13 4.5" />`],
  ['chevron-right', svg`<path d="M6 3l5 5-5 5" />`],
  ['minus', svg`<path d="M3 8h10" />`],
]);

/**
 * Adds icons, or replaces them.
 *
 * Call it before the icons are first drawn: one already on the page keeps the
 * shape it has until it next renders.
 */
export function registerIcons(added: Readonly<Record<string, SVGTemplateResult>>): void {
  for (const [name, shape] of Object.entries(added)) icons.set(name, shape);
}

/**
 * An icon's `<svg>`, for a component to draw in its own shadow root.
 *
 * Lighter than an `ls-icon` where there may be thousands, such as the tick of a
 * checkbox in a grid. It has no size of its own: the component gives it one.
 */
export function iconTemplate(name: string, label = ''): TemplateResult | typeof nothing {
  const shape = icons.get(name);
  if (!shape) return nothing;

  return html`<svg
    part="icon"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    role=${label ? 'img' : nothing}
    aria-label=${label || nothing}
    aria-hidden=${label ? nothing : 'true'}
  >
    ${shape}
  </svg>`;
}
