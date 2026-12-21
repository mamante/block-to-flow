# Block to Flow
A browser-based educational tool that converts VEXcode V5 Blocks projects into unified, editable flowcharts, with export support for Google Slides (through PowerPoint import), PowerPoint, SVG, and PNG.

Created for Mike Amante.

## Run
Open `index.html` locally or serve the repository root with any static host. No network APIs, accounts, server processing, or external dependencies are required by the converter. Files uploaded through the app are processed in the user's browser.

## Design
- engine.js: reads VEXcode JSON with embedded Blockly XML; transforms executable event stacks into a complete-program flowchart.
- The default classroom layout folds simple sequences and positive, literal repeat loops into compact columns. It groups adjacent spin and wait instructions, retains displayed messages, and omits only display formatting. Advanced control flow uses a structured fallback. The detailed option retains individual instructions, still on one diagram.
- Independent events have separate trigger diamonds and dashed listener connections. A program stop is distinct from finishing an event or the main script.
- app.js: file selection, complete diagram preview, text editing, drag positioning, zoom, expanded canvas, style and detail settings, SVG and PNG exports.
- pptx.js + pptx-base.js: browser-native OOXML presentation generation. The entire program is a single slide with editable native shape geometries, text, line segments and branch labels. Connectors use connection references where they meet native shapes.
- Test examples are synthetic; the uploaded project files are not bundled.

Checked against four development test files (three distinct files), including motor commands, comments, wait, screen operations, events and fixed repeats. Conditionals/forever/repeat-until and generic custom block handling are initial implementations needing additional source projects. Unsupported statements are flagged rather than silently claimed as understood; detached stacks are ignored with a warning. The diagram is not an execution scheduler: independent events can run concurrently. Slides use custom sizing based on the complete diagram. Google Slides import was verified with the original native export; copy/paste into Google Drawings still needs classroom verification.

## GitHub Pages

1. Create a public repository named `block-to-flow`.
2. Commit these files to the root of the `main` branch.
3. In Settings → Pages, choose Deploy from a branch, then `main` and `/ (root)`. Save.
4. Open the published GitHub Pages URL after deployment.

No package installation or build workflow is needed. To run automated engine checks with Node.js: `node tests/engine.test.cjs`.
