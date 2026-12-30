# English OS

English OS is an English learning system with a local CLI/core engine and a documented TUI beta prototype.

The repository is in transition: the CLI/core engine remains important, the TUI is kept as a beta reference frontend, and the next main frontend direction is the web app.

## Documentation

- [Docs index](docs/README.md)
- [Core engine guide](docs/core/ENGINE.md)
- [TUI app docs](apps/tui-app/docs/README.md)

## Quick start

### Requirements

- Node.js 18+
- npm

### Install

```bash
npm install
```

### Run the CLI

```bash
npm run dev -- --help
```

### Launch the TUI beta

```bash
npm run dev --
```

Or on macOS:

```bash
npm run app
```

### Build

```bash
npm run build
```

### Optional global command

```bash
npm link
eng --help
```

## Common commands

### Open the TUI beta

```bash
eng
```

```bash
eng
eng start
eng stats
eng review
eng content list
eng config
```

## Author

Built by **[Maivand Rahmani](https://maivand.dev)**.

- Portfolio: [maivand.dev](https://maivand.dev)
- GitHub: [@maivand-rahmani](https://github.com/maivand-rahmani)
