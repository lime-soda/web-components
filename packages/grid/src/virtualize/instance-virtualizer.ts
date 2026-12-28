export interface InstanceVirtualizerOptions {
  /**
   * How far beyond the viewport an instance is treated as visible.
   *
   * Non-zero by default and deliberately so: the prototype observed with
   * `threshold: 0` and no margin, so an instance began rendering only once it had
   * entered the viewport and a fast horizontal scroll showed empty placeholders.
   * Mounting a screenful early costs one instance of work and removes the flash.
   */
  rootMargin?: string;
  root?: Element | null;
  /**
   * Told which instance the reader is looking at: the first wholly in view, or the
   * last in view at all when none is, as that one's left edge is likelier to be.
   */
  onInView?: (id: string | undefined) => void;
}

/**
 * Tracks which instances are near enough to the viewport to be worth rendering.
 *
 * Instance-level rather than row-level virtualisation is what the horizontal
 * layout makes possible: instances are fixed-size blocks in a row, so an
 * IntersectionObserver answers the question directly and no scroll maths is needed.
 */
export class InstanceVirtualizer {
  private readonly observer: IntersectionObserver;
  private readonly visible = new Set<string>();

  /** Watches the viewport itself, without the margin. */
  private readonly viewObserver: IntersectionObserver;
  /** Where each instance in view is, and whether all of it can be seen. */
  private readonly inView = new Map<string, { element: Element; whole: boolean }>();

  constructor(
    private readonly onChange: (visible: ReadonlySet<string>) => void,
    options: InstanceVirtualizerOptions = {},
  ) {
    this.observer = new IntersectionObserver((entries) => this.handle(entries), {
      root: options.root ?? null,
      rootMargin: options.rootMargin ?? '0px 100% 0px 100%',
      threshold: 0,
    });
    this.viewObserver = new IntersectionObserver(
      (entries) => {
        this.handleInView(entries);
        options.onInView?.(this.firstInView());
      },
      // Not 1, which a block at a fraction of a pixel may never reach.
      { root: options.root ?? null, threshold: [0, 0.99] },
    );
  }

  observe(element: Element): void {
    this.observer.observe(element);
    this.viewObserver.observe(element);
  }

  unobserve(element: Element): void {
    this.observer.unobserve(element);
    this.viewObserver.unobserve(element);
    const id = element.getAttribute('data-instance-id');
    if (id !== null) this.inView.delete(id);
    if (id !== null && this.visible.delete(id)) this.onChange(this.visible);
  }

  isVisible(id: string): boolean {
    return this.visible.has(id);
  }

  disconnect(): void {
    this.observer.disconnect();
    this.viewObserver.disconnect();
    this.visible.clear();
    this.inView.clear();
  }

  private handleInView(entries: readonly IntersectionObserverEntry[]): void {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      const id = target.getAttribute('data-instance-id');
      if (id === null) continue;
      if (isIntersecting)
        this.inView.set(id, { element: target, whole: intersectionRatio >= 0.99 });
      else this.inView.delete(id);
    }
  }

  private firstInView(): string | undefined {
    // They are reported in the order they arrived, which is backwards when scrolling back.
    const inOrder = [...this.inView].sort(([, a], [, b]) =>
      a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    return (inOrder.find(([, { whole }]) => whole) ?? inOrder[inOrder.length - 1])?.[0];
  }

  private handle(entries: readonly IntersectionObserverEntry[]): void {
    let changed = false;

    for (const entry of entries) {
      const id = entry.target.getAttribute('data-instance-id');
      if (id === null) continue;

      if (entry.isIntersecting) {
        changed = !this.visible.has(id) || changed;
        this.visible.add(id);
      } else if (this.visible.delete(id)) {
        changed = true;
      }
    }

    if (changed) this.onChange(this.visible);
  }
}
