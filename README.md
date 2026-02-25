# cli-tool

A Node.js TypeScript CLI tool.

## Prerequisites

- Node.js >= 20

## Installation

```bash
npm install
```

## Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run dev` | Run the CLI in development (tsx) |
| `npm start` | Run the built CLI (`node dist/index.js`) |
| `npm run lint` | Run ESLint on `src/` |
| `npm run lint:fix` | Run ESLint with auto-fix |
| `npm test` | Run Jest tests |
| `npm run test:watch` | Run Jest in watch mode |
| `npm run test:coverage` | Run Jest with coverage report |
| `npm run clean` | Remove `dist/` directory |
| `npm run prebuild` | Runs automatically before `build` (cleans `dist/`) |

## Project structure

```
cli-tool/
├── src/
│   ├── index.ts           # CLI entry point
│   └── __tests__/
│       └── index.test.ts  # Tests
├── dist/                  # Build output (after npm run build)
├── package.json
├── tsconfig.json
├── jest.config.ts
├── .eslintrc.json
└── README.md
```

## Usage

Development (no build):

```bash
npm run dev
```

Build and run:

```bash
npm run build && npm start
```
