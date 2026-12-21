# Technical Reference — Code to Flow

This reference documents supported source constructs, implementation details, limitations, and development tests. For classroom use, see the [project README](README.md). For layout and notation principles, see [Flowchart design guidelines](FLOWCHART_DESIGN.md).

## Flowchart Notation

| Symbol | Purpose |
| --- | --- |
| Capsule-shaped terminator | Start, end, event or function entry, or return |
| Rectangle | Process, assignment, or action |
| Diamond | Decision, sensor condition, or loop check |
| Parallelogram | Recognized Python input/output or supported VEX output |
| Hexagon (preparation) | Explicit setup or labeled conceptual iteration setup/assignment |
| Matched circles (on-page connectors) | Continue a long ordinary flowline at the circle with the same identifier |
| Small solid junction dot | A genuine branch reconvergence, not an intersection of unrelated flowlines |
| Predefined process | Named local function/subprocess or My Block |
| Return arrow (red by default) | Repetition and return to a loop condition; color is optional |
| Dashed listener connection | VEX event registration; App Inventor screen, event or procedure links, not sequential execution |
| Dashed CALL reference | A source-level reference to a named function or procedure, not an execution path |
| Dashed gray path or shape | Code identified as unreachable by supported static control-flow analysis |

The shared structured layout uses compact gutters, a straight-through FALSE path for an if without an else, and shorter loop-exit paths. Shape height adapts to wrapped text rather than reducing the default text size. The diagram defaults to black-and-white classroom symbols with red loop-back paths and softly shaded red loop decision diamonds. Color-code shapes is off by default; turn both it and Highlight loops in red off for a fully monochrome diagram. Loop returns use the same line weight as ordinary flowlines. Color styling, red loop highlighting, and Loop back labels are independently optional. Turning red highlighting off restores the normal decision style; unreachable shapes retain dashed gray styling. The same colors are used in canvas, image, and editable PowerPoint exports. The label is off by default and supplements, rather than replaces, TRUE/FALSE or Yes/No branch labels. Labels appear in both the canvas and exports; exceptionally crowded paths may omit the annotation and report it under Check layout. Technical view uses open arrowheads, including at genuine merge entries. The notation is standards-informed, not a claim of full ANSI or ISO conformance.

## Flowchart Reference Guides

See [Flowchart design guidelines](FLOWCHART_DESIGN.md) for the notation, design principles and limitations used in development.

- [FIPS PUB 24 — Flowchart Symbols and Their Usage in Information Processing (1973)](https://nvlpubs.nist.gov/nistpubs/Legacy/FIPS/fipspub24-1973.pdf) — historical standards reference incorporating ANSI X3.5-1970.
- [ISO 5807:1985 — Documentation Symbols and Conventions](https://www.iso.org/standard/11955.html) — program and system flowchart standard.
- [Flowchart — Wikipedia](https://en.wikipedia.org/wiki/Flowchart) — accessible introductory overview.
- [Lucid: Flowchart Symbols and Notation](https://lucid.co/diagram/flowchart/symbols) — practical symbol reference.
- [ConceptDraw: Flowchart Design Principles and Best Practices](https://www.conceptdraw.com/How-To-Guide/flowchart-design) — layout and readability guidance.

## Python Support — Classroom Scope

The Python engine analyzes source structure without executing it. It preserves actual Python statements and expressions in the flowchart.

| Concept | Representation |
| --- | --- |
| Assignment, calculations, imports, and ordinary calls | Process rectangles containing the original statements |
| `input()` and `print()` | Recognized input/output shapes |
| `if`, `elif`, `else` | TRUE/FALSE branches; nested decisions are retained |
| `while` | Condition diamond and loop-return path |
| `for` | Iteration diamond; Technical view includes labeled implicit iterator setup and next-item assignment, not an invented Python increment |
| `break` and `continue` | Paths to the enclosing loop exit or next condition/item check |
| Loop `else` | Normal exhaustion/false path enters the else body; break bypasses it |
| Top-level functions, parameters, and `return` | Named function body sections on the same canvas; recognizable local calls use predefined-process shapes where appropriate |
| Lists, dictionaries, strings, and ordinary expressions | Source text is retained without evaluating the expression |

Classroom view groups adjacent literal assignments and consecutive function definitions to improve readability. Technical view preserves individual source statements. Functions are defined in the main program and their bodies are shown in named sections; the body is not executed merely because its definition appears in the program. Where a few direct name references can be routed without obscuring shapes or crossing control-flow paths, dashed CALL links connect them to the corresponding function section. They do not imply a known runtime call sequence.

### Zero iterations, infinite loops, and unreachable paths

The initial analyzer recognizes a limited set of simple literal assignments and conditions, such as assigning an integer immediately before testing it. A known false initial condition displays its loop body with dashed gray paths. A literal always-true while condition does not have a normal FALSE exit; a reachable break can still exit the loop. Code following a structurally non-terminating path or return is marked as unreachable where the static analysis can establish that result. Simple potentially unchanged loop counters may produce a review note instead of claiming a loop is definitely infinite.

This is **not a general-purpose Python interpreter, syntax validator, or proof of termination**. Unknown conditions keep possible paths. Runtime exceptions, overloaded operators, dynamic names, arbitrary expression behavior, data mutation, comprehension internals, module initialization, asynchronous execution, and callback scheduling are not modeled. Some conditions may require manual review.

The source-structure parser supports ordinary space-indented classroom programs, multiline bracketed statements, basic strings and comments. Advanced compound constructs (including classes, try/except, with, match, async, decorators, generators and nested/conditional function definitions) are rejected with a line-specific explanation rather than silently guessing control flow. One-line compound suites, semicolon-separated statements, and tab indentation are not supported in this initial version. External module functions are shown as calls but their separate source files are not automatically loaded or expanded.

## VEXcode V5 Blocks Support

The Blocks converter organizes executable event stacks into one diagram. The Classroom view groups adjacent spin and wait commands where appropriate and omits display-formatting commands while retaining displayed messages. Technical view preserves individual instructions. In Classroom view, trigger diamonds and dashed paths are a conceptual listener representation matching classroom examples, not literal polling loops. Technical view depicts events as independent entry terminators, avoiding a fictitious wait loop or sequential event order.

Motor commands, waits, screen operations, comments, fixed repeats, and events have been tested against development projects. Conditionals, forever loops, repeat-until loops, and custom blocks have initial support and require further native-project testing. Unsupported blocks are flagged and detached stacks are ignored with a conversion note. The chart describes program structure, not robot simulation or an execution schedule.

## VEXcode VR Blocks Support

Upload `.vrblocks` projects from VEXcode VR. The dedicated parser reads the VR Blocks workspace, including older and newer project formats, rather than treating virtual robot commands as V5 motor commands.

- Drivetrain movement, turns, velocity, waits, pen commands, and supported print operations
- Bumper, distance, optical, timer, and other sensor expressions (unrecognized expressions retain their block type for review)
- Variables, comparisons, Boolean expressions, decisions, counted repeats, repeat-until, and forever loops
- My Blocks definitions and named calls, with procedure bodies on the same canvas

VR classroom view omits display formatting; Technical view preserves individual supported commands and makes implicit repeat-counter steps visible. The program is not simulated on a virtual playground. Unrecognized commands and detached stacks generate conversion notes.

## MIT App Inventor Support

Upload a source project exported as an `.aia` archive. The converter extracts each screen's `.bky` Blocks workspace in the browser. It does not process the Designer layout, images, sounds, or other bundled assets.

| Concept | Representation |
| --- | --- |
| App startup | One App start terminator, with a solid path to Screen1 when present |
| Global variables | Screen loading and initialization, followed by a Ready for events terminator |
| Component events | Dashed branches from Ready for events to entry terminators, such as Screen1 · When Button.Click |
| Component methods and properties | Actions and expressions with component and member names |
| Conditions, else-if, and else | Decision diamonds with TRUE/FALSE branches |
| While, for each, and range loops | Loop checks and red return paths; Technical view includes implicit iteration steps |
| Procedures, return values, and calls | Labeled Reference branches to named procedures; source-level CALL references where space permits |
| Local variables, lists, dictionaries, and text | Supported actions and readable expressions; unfamiliar blocks flagged |
| Multiple screens | Connected screen subtrees; dashed When opened links to noninitial screens |

**One connected application tree, not a sequential execution trace.** The solid startup path leads to Screen1, global declarations initialize as each screen loads, and the Ready for events terminator introduces dashed branches to handlers and procedure definitions. A screen’s Initialize event is still represented as an event, not an invented polling loop. Solid arrows within each handler, decisions with TRUE/FALSE labels, and loop returns represent source control flow. Other screens are connected as When opened references; a screen-opening action is not a simulated cross-screen execution trace. Procedures run only when called. Component extensions, less common control blocks, asynchronous behavior, and other advanced features may require manual review; unsupported nested logic is explicitly flagged rather than represented as a completed flowchart.

App Inventor archive limits: 50 MB file, up to 32 Blocks workspaces, 2 MB per workspace and 8 MB total uncompressed Blocks text. Standard stored and DEFLATE ZIP entries are supported. Compressed projects require a current browser with raw DEFLATE decompression support. Encrypted or ZIP64 archives are not supported. Check literal values and comments for credentials or other private data before sharing exported diagrams.

## Editable Diagram Export

| Format | Purpose |
| --- | --- |
| PowerPoint (`.pptx`) | A single editable slide containing the whole flowchart, with native shapes, text, straight connectors, and native adjustable elbow connectors. |
| SVG (`.svg`) | A scalable vector image. |
| PNG (`.png`) | A raster image suitable for documents and classroom submissions. |

### Native elbow connectors

The exporter uses native DrawingML elbow connectors with two to five orthogonal legs. Adjustable bend coordinates preserve routing, including return lanes outside the endpoints’ bounding box. Shape-connected ends retain native attachment-site references; arrowheads appear only at the intended end of each flowline. Longer routes or paths with a zero endpoint span may need multiple connector objects so their geometry is not shortened or distorted. Shared branch junctions and separate return labels remain distinct editable elements.

The connector geometry is regression-tested. Example exports were also rendered in LibreOffice Impress to check that the Python and V5 loop paths and arrowheads were preserved. Google Slides and Google Drawings may import or reroute native connectors differently; review their attachment points and formatting after import.

### Google Slides and Google Drawings

1. Select **Export flowchart** and download the editable PowerPoint file.
2. Upload it to Google Drive and open it with Google Slides.
3. Review the imported formatting, connector attachments, and text sizes. Edit individual shapes and labels as needed.
4. To use Google Drawings, try copying the diagram objects from Slides into a new Drawing. This separate copy/paste workflow still requires classroom verification.

Google Slides import was verified with the original Blocks export; the expanded Python, VR, and App Inventor workflows and transfer to Google Drawings require additional live classroom verification. Very large diagrams are sized to fit on one slide and may need resizing or zooming for comfortable reading.

## Resource Files

| File | Purpose |
| --- | --- |
| `index.html` / `style.css` | Project input, workspace, inspector and slate/green branding |
| `engine.js` | VEXcode V5 Blocks parser and flowchart engine; shared layout and rendering helpers |
| `python-engine.js` | Browser-local bounded Python source analysis and diagram layout |
| `block-platforms.js` | VEXcode VR and App Inventor Blocks import, bounded local ZIP reading, and shared structured diagrams |
| `diagram-quality.js` | Geometry checks, bounded routing, branch label placement, genuine junctions, and optional paired connectors |
| `FLOWCHART_DESIGN.md` | Standards-informed notation, layout and acceptance guidelines |
| `app.js` | File/paste input, examples, diagram editing, preview and image export |
| `pptx.js` / `pptx-base.js` | Native editable PowerPoint generation |
| `tests/engine.test.cjs` | Blocks layout and export regression tests |
| `tests/python-engine.test.cjs` | Original Python control-flow, layout, and editable-export checks |
| `tests/block-platforms.test.cjs` | VR and App Inventor control flow, connected application trees, editable export, ZIP reading and safety tests |
| `tests/native-connectors.test.cjs` | Native preset geometry, rotation, flip, bend adjustments, route partitioning, and shape attachments |
| `tests/diagram-quality.test.cjs` | Geometry, manual moves, symbol fitting, semantic endpoint preservation, paired connectors and native export |
| `tests/ui-smoke.test.cjs` / `tests/example-xml.cjs` | Dependency-free interaction smoke test for 14 examples in both styles, using a controlled test XML adapter |

The icon is hosted in the shared [Web Assets repository](https://github.com/mamante/web-assets/tree/main/block-to-flow). The converter itself does not depend on the icon loading.

## Privacy and Technical Architecture

The website is static and hosted on GitHub Pages. All analysis engines and export generation run in the user's browser. No account, server processing, AI service, build step, or external code execution is required. The converter never executes uploaded code or starts the uploaded app. App Inventor archives are unpacked locally; only Blocks workspaces are decoded.

Python source is limited to 300,000 characters and 1,200 logical statements, with additional diagram and nesting limits. VEXcode Blocks files are limited to 8 MB; the VR and App Inventor parsers also limit executable blocks to 2,500 and bound XML nesting and expressions. Large programs are better explored a module at a time when readability matters.

Built-in examples and public regression tests are original synthetic programs. Private instructional solutions, student work, and uploaded files are not bundled with the public tool.

## Local Development and Testing

From the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/ and stop the server with Control+C when finished.

With Node.js installed:

```bash
node tests/engine.test.cjs
node tests/python-engine.test.cjs
node tests/block-platforms.test.cjs
node tests/diagram-quality.test.cjs
node tests/native-connectors.test.cjs
node tests/ui-smoke.test.cjs
```

Before publication, check all four upload formats, Python paste/error handling, diagram options, editing, exported files, and browser appearance at desktop and Chromebook sizes. The smoke tests use a minimal test DOM and do not replace live browser or Google Slides acceptance testing.
