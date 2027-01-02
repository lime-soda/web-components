# @lime-soda/tsconfig

The TypeScript settings every package here shares. It is not published.

```json
{
  "extends": "@lime-soda/tsconfig/tsconfig.json"
}
```

It checks types and writes nothing. A package that is published has a second file,
`tsconfig.build.json`, which turns writing on and leaves the tests out.

Three settings matter more than the rest:

- **`target` is ES2022.** Later ones leave the `accessor` keyword of the components' decorators
  in the output, which bundlers cannot read.
- **`experimentalDecorators` is off**, as the components use standard decorators.
- **`customConditions` has `development`**, so a package is checked against the source of the
  others, and not against what was last built.

`tsconfig.base.json` is the part of it that is not about browsers. Extend `tsconfig.json`.
