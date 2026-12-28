interface Decoration {
  readonly classes?: readonly string[];
  readonly attributes?: Readonly<Record<string, string>>;
  readonly customProperties?: Readonly<Record<string, string>>;
}

/**
 * What modules have put on an element: classes, attributes and custom properties.
 *
 * Remembered so that it can be taken off again. Only adding would leave a
 * deselected row highlighted, and a column that no longer sorts looking as if it
 * did.
 */
export class AppliedDecorations {
  private classes = new Set<string>();
  private attributes = new Map<string, string>();
  private properties = new Map<string, string>();

  constructor(private readonly element: HTMLElement) {}

  /** Puts these on, and takes off whatever was put on before and is not in them. */
  apply(decorations: readonly Decoration[]): void {
    const { element } = this;
    const classes = new Set(decorations.flatMap((decoration) => decoration.classes ?? []));
    const attributes = new Map(
      decorations.flatMap((decoration) => Object.entries(decoration.attributes ?? {})),
    );
    const properties = new Map(
      decorations.flatMap((decoration) => Object.entries(decoration.customProperties ?? {})),
    );

    // It would bring inline declarations back in by another way.
    if (attributes.has('style')) {
      throw new Error(
        `A module set a \`style\` attribute on ${element.localName}. Use \`customProperties\` ` +
          'for a value and a module stylesheet for everything else.',
      );
    }
    for (const name of properties.keys()) {
      if (!name.startsWith('--'))
        throw new Error(`Custom property "${name}" must start with "--".`);
    }

    for (const name of this.classes) if (!classes.has(name)) element.classList.remove(name);
    for (const name of this.attributes.keys()) {
      if (!attributes.has(name)) element.removeAttribute(name);
    }
    for (const name of this.properties.keys()) {
      if (!properties.has(name)) element.style.removeProperty(name);
    }

    element.classList.add(...classes);
    for (const [name, value] of attributes) element.setAttribute(name, value);
    for (const [name, value] of properties) element.style.setProperty(name, value);

    this.classes = classes;
    this.attributes = attributes;
    this.properties = properties;
  }
}
