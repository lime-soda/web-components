# @lime-soda/docs

The documentation site. It is made with [Eleventy](https://www.11ty.dev/) out of the
Markdown that ships with the packages, and it is built from our own components and tokens.

```sh
pnpm build      # once, for the packages it uses
pnpm dev:docs   # http://localhost:4000
```

It uses the packages as an application would, from what they publish. Changes to the
Markdown, the specimens and the stylesheet show at once. After changing a component, or
anything in `lib/`, build the component and restart the site.

## Where things are

| Folder       | What is in it                                                                    |
| ------------ | -------------------------------------------------------------------------------- |
| `lib/`       | The list of pages, and what turns Markdown into one                              |
| `site/`      | The two Eleventy templates: the first page, and all the others                   |
| `client/`    | What runs in the browser: the site's own elements, its stylesheet, the live grid |
| `specimens/` | The HTML at the top of a component's page, shown in light and in dark            |
| `samples/`   | Code shown on the first page, type-checked. The demo there runs one of them      |
| `content/`   | Pages that are about no one package                                              |
| `test/`      | Checks of the built site, and a reader's use of it in three browsers             |

## The theme

`client/theme.css` gives the semantic tokens the logo's colours, and everything follows:
the components, the grid and the site's own stylesheet. Change a colour there. The page about
the tokens keeps the defaults, since it shows them.

## Adding to it

- **A component** has a page as soon as it has a README in `packages/`. Register it in
  `client/elements.ts` and add it to this `package.json`. Add `specimens/<name>.html` to show
  its variants.
- **A page about the grid** goes in `packages/grid/docs`, and in the list in `lib/pages.ts`. Give
  it a `demo` there for a live grid with the features it is about.
- **An example.** A block of `html` with one of our elements in it is shown working above its
  code, and a form in it says what it would send. Grids are left as code, because they need a
  script.

Link between the files as files. Links become the site's own, and the build fails on one that
goes nowhere.

## How a page is drawn

Lit draws every component on the server, into a shadow root in the HTML. So a page shows its
components before any script runs, and with none. Then the browser loads the same elements,
which take over what is there. The grid is the exception: it has to measure itself, so it is
drawn in the browser, and only a page that shows one downloads it.

## In a folder

To serve the site from somewhere other than the top of a domain, build it with `DOCS_BASE`:

```sh
DOCS_BASE=/web-components/ pnpm --filter @lime-soda/docs build
```
