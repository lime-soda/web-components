interface Configurable {
  configure(options: never): void;
}

/** A module configured as the grid would do it, for a test with no grid. */
export function withOptions<TModule extends Configurable>(
  module: TModule,
  options: Parameters<TModule['configure']>[0],
): TModule {
  module.configure(options as never);
  return module;
}
