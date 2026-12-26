# @niano/gridly-themes

The optional stylesheets for [Gridly](https://www.npmjs.com/package/@niano/gridly), a typed React data grid that edits like a spreadsheet. Plain CSS: no Tailwind and no runtime.

## Install

```bash
npm install @niano/gridly @niano/gridly-themes
```

## Default theme

Import it once in your app:

```ts
import "@niano/gridly-themes/styles.css";
```

It has a light and a dark palette and follows the operating system. To choose one yourself, set `data-gridly-theme="light"` or `data-gridly-theme="dark"` on the root element or any wrapper.

Change the look with `--gridly-*` variables, on `:root` or on any wrapper:

```css
:root {
  --gridly-color-active-ring: #7c3aed;
  --gridly-border-radius: 8px;
}
```

The [theming guide](https://gridly-beta.vercel.app/docs/theming) lists every variable and class name.

To build a theme by clicking, with a live preview and the CSS to copy, use the [Theme builder](https://gridly-beta.vercel.app/themes).

## shadcn/ui

In an app that defines the shadcn/ui tokens as complete colors (as in shadcn/ui for Tailwind CSS v4), import both files:

```ts
import "@niano/gridly-themes/styles.css";
import "@niano/gridly-themes/shadcn.css";
```

The grid then takes your app's colors and radius, and follows its `.dark` class.

## Links

[Documentation](https://gridly-beta.vercel.app/docs) · [GitHub](https://github.com/nghia2742/gridly) · [Changelog](https://gridly-beta.vercel.app/changelog) · [Issues](https://github.com/nghia2742/gridly/issues)

## License

[MIT](https://github.com/nghia2742/gridly/blob/main/LICENSE)
