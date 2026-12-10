# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.5] - 2026-12-04

### Added

- `ImageViewer`: zoom with two fingers, the mouse wheel or a double click. drag a zoomed image to move it.
- phones: body text (`p`, `li`) in `.idi-container` gets hyphenation for words of 8 or more letters. links get no hyphenation.

### Changed

- `ImageViewer`: a click outside the image closes the viewer.

## [0.1.4] - 2026-12-04

### Added

- `BackBtn`: icon button with tooltip, back to the overview.
- `FocusCard`: props `back` and `backText` show a `BackBtn` next to the title. slot `title-actions` for more buttons in the title row.
- `ImageViewer`: zoom-in and zoom-out buttons. keys `idi.imageViewer.zoomIn` and `idi.imageViewer.zoomOut`.
- `fitHyphens(root)` and `FIT_HYPHENS_SELECTOR`: titles get hyphenation only where a word is wider than its line. call `fitHyphens()` on the client. without it, titles get no hyphenation, also not at soft hyphens.
- `small-screens.scss` (loaded by the global styles): on `sm` and smaller, less padding and smaller gaps for cards, sidebars and accordions, and smaller card titles and subtitles.
- `.cms-content`: headings with the classes `section-title-h4/h5/h6` get no top padding and a top margin of 1rem (not on the first element).
- `.cursor-zoom-in` utility class. `ImageTile` uses it when the viewer is enabled.
- `GeneralTile`: a link given as `to` or `href` makes the tile clickable.

### Changed

- `Announcement`: the back button is a `BackBtn` in the title row. before: a text button above the title.
- `CurtainTile`: the title moves to the left line by line when the curtain opens. if a word breaks across lines, the title fades out and in. less padding on small screens.
- `GeneralTile`: pointer cursor only on clickable tiles.
- `IdiContainer`: vertical margin `my-2` on small screens. before: `my-10`.
- sidebar cards: padding 1.25rem (before: 1.5rem). an image directly below the title has no top margin.
- phones (`xs`): top-level cards and sheets in `.idi-container` have square corners.
- `.cms-content`: lists have no top margin. list items and table cells have the text color of paragraphs.
- `.cms-content` images: on phones, natural size (not wider than the text). before: full width on `sm` and smaller. images in `v-img` are not affected.

## [0.1.3] - 2026-11-17

### Added

- translations for `de`, `fr` and `en` through Vuetify's locale (no `vue-i18n`). keys: `$vuetify.idi.*`.
- `createIdiotikonVuetify`: third parameter with `locale`, `fallback` (both default `'de'`) and `messages` (overrides per language).
- exports `idiotikonUiMessages`, `createIdiotikonLocaleMessages`, `useIdiTranslate`, and the types `IdiMessages`, `IdiMessageKey`, `IdiLanguage`, `IdiLocaleOverride`, `IdiotikonLocaleOptions`, `DeepPartial`.
- `ContactInfo`: props `phoneLabel`, `emailLabel`, `websiteLabel`.

### Changed

- if not set, these props use the translation for the current locale: `Announcement` `backText` and `readMoreText`, `ScrollToTop` `tooltipText`, `SearchField` `placeholder`, `ShareBtn` `title`. `Footer` headings and `ContactInfo` labels are translated.
- Vuetify's own texts are German by default. before: English. the German texts use "ss", not "ß".

## [0.1.2] - 2026-09-11

### Removed

- `createIdiotikonVuetify` does not register all Vuetify components. apps must import them, e.g. with `vite-plugin-vuetify` (`autoImport: true`).

## [0.1.1] - 2026-09-09

- `disableViewer` for `ImageTile.vue`

## [0.1.0] - 2026-05-28

### Added

- initial release for KSDS
