# Code to Flow

**Automation and Robotics · Computer Science Principles — Interactive Classroom Resource**

**Live Website:** https://mamante.github.io/block-to-flow/

Code to Flow (formerly Block to Flow) is an educational browser-based converter for VEXcode V5 Blocks, VEXcode VR, Python, and MIT App Inventor. The existing repository and GitHub Pages address are retained so existing classroom links continue working.

## About This Project

Code to Flow helps students connect a saved program with the sequence, decisions, iteration, and function calls that describe its behavior. It produces one editable flowchart so students can examine, refine, and document the logic of a program.

**The goal is to explain how a program works, not simply demonstrate that it works.** The converter supports visualization of existing programs; original planning, programming, testing, and explanation remain essential learning activities.

## What's Included

### Choose an input

| Input | How to use it |
| --- | --- |
| VEXcode V5 Blocks | Upload a native `.v5blocks` project saved in VEXcode V5. |
| VEXcode VR Blocks | Upload a native `.vrblocks` project saved in VEXcode VR. |
| MIT App Inventor | Export the source project as an `.aia` file and upload it. Every screen’s Blocks workspace is included in one diagram. |
| Python file | Upload a plain-text `.py` program. |
| Pasted Python | Select **Paste Python code**, enter or paste source code, and generate the flowchart. |
| Built-in examples | Explore original robotics, Python, and App Inventor examples without uploading a file. |

Plain Python copied from VEXcode is supported through the Python input. Native VEXcode Python project containers, compiled Android APKs, C++, and other languages are not supported. Export or copy the original source instead.

### Flowchart notation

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

The shared structured layout uses compact gutters, a straight-through FALSE path for an if without an else, and shorter loop-exit paths. Shape height adapts to wrapped text rather than reducing the default text size. The diagram defaults to a monochrome classroom appearance with red loop-back paths and softly shaded red loop decision diamonds. Color styling, red loop highlighting, and Loop back labels are independently optional. Turning red highlighting off restores the normal decision style; unreachable shapes retain dashed gray styling. The same colors are used in canvas, image, and editable PowerPoint exports. The label is off by default and supplements, rather than replaces, TRUE/FALSE or Yes/No branch labels. Labels appear in both the canvas and exports; exceptionally crowded paths may omit the annotation and report it under Check layout. Technical view uses open arrowheads, including at genuine merge entries. The notation is standards-informed, not a claim of full ANSI or ISO conformance.

### Diagram workspace

- View the complete program on one flowchart.
- Locate an event, screen, function, or procedure section in the sidebar.
- Click a shape to see its source and conversion notes, then edit its text.
- Drag shapes to rearrange the layout, zoom, fit, or expand the canvas.
- Choose **Classroom** or **Technical** view. Technical includes individual commands, explicit conceptual iterator steps, and optional matching on-page connector pairs for long ordinary flowlines. It uses independent event entry terminators for V5. Both App Inventor views use a connected application tree with dashed scope links and distinct event entry terminators.
- Use **Check layout** to review overlaps, obstructed connectors, diagonal segments, label placement, decision exits, disconnected shapes, text fit, canvas bounds, and connector crossings. **Improve connectors** tries bounded orthogonal re-routing while retaining shape positions, labels, branch meanings, and endpoint attachments.
- Changing structural diagram options regenerates the chart and discards manual changes. Changing color options or improving connectors does not reset edited shapes. Export before leaving the page.

The geometric checker is a teaching aid, not a correctness certificate. Legitimate independent handlers and unreachable code are not mistaken for orphan steps. Some complex diagrams may retain crossings or need manual adjustments; crossing scans are bounded for large diagrams, and text metrics are estimates rather than browser/font or Google Slides verification.

### Built-in examples

The example selector includes 14 original, classroom-oriented examples (at least three for each environment). The robotics and app examples draw on themes from the developer's existing classroom projects while keeping private source files out of the public repository.

| Environment | Examples |
| --- | --- |
| VEXcode V5 | Run a motor; Motor repeat loop; Sensor decision; Robot shuffle example |
| VEXcode VR | VR pen and sensor challenge; VR obstacle navigation; VR reusable corner routine |
| Python | Countdown while loop; Nested decisions and loops; Functions and calls; Zero and infinite loops |
| MIT App Inventor | Event-driven counter; Stopwatch timer and controls; Touch drawing canvas |

Examples are built-in flowchart demonstrations, not downloadable complete VEX or App Inventor project archives.

### Flowchart reference guides

See [Flowchart design guidelines](FLOWCHART_DESIGN.md) for the notation, design principles and limitations used in development.

- [FIPS PUB 24 — Flowchart Symbols and Their Usage in Information Processing (1973)](https://nvlpubs.nist.gov/nistpubs/Legacy/FIPS/fipspub24-1973.pdf) — historical standards reference incorporating ANSI X3.5-1970.
- [ISO 5807:1985 — Documentation Symbols and Conventions](https://www.iso.org/standard/11955.html) — program and system flowchart standard.
- [Flowchart — Wikipedia](https://en.wikipedia.org/wiki/Flowchart) — accessible introductory overview.
- [Lucid: Flowchart Symbols and Notation](https://lucid.co/diagram/flowchart/symbols) — practical symbol reference.
- [ConceptDraw: Flowchart Design Principles and Best Practices](https://www.conceptdraw.com/How-To-Guide/flowchart-design) — layout and readability guidance.

## Python Support — Initial Classroom Scope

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
| PowerPoint (`.pptx`) | A single editable slide containing the whole flowchart, with native shapes, text, line segments, and connectors. |
| SVG (`.svg`) | A scalable vector image. |
| PNG (`.png`) | A raster image suitable for documents and classroom submissions. |

### Google Slides and Google Drawings

1. Select **Export flowchart** and download the editable PowerPoint file.
2. Upload it to Google Drive and open it with Google Slides.
3. Review the imported formatting, connector attachments, and text sizes. Edit individual shapes and labels as needed.
4. To use Google Drawings, try copying the diagram objects from Slides into a new Drawing. This separate copy/paste workflow still requires classroom verification.

Google Slides import was verified with the original Blocks export; the expanded Python, VR, and App Inventor workflows and transfer to Google Drawings require additional live classroom verification. Very large diagrams are sized to fit on one slide and may need resizing or zooming for comfortable reading.

## Learning Workflow

**Plan → Program → Visualize → Verify & refine → Document**

| Stage | Purpose |
| --- | --- |
| Plan | Develop pseudocode or an original flowchart before writing the program. |
| Program | Construct and test the actual Blocks or Python project. |
| Visualize | Import or paste the program and examine its structure. |
| Verify & refine | Compare the diagram with the original source and review conversion notes. |
| Document | Export and edit the flowchart to explain program behavior. |

## Classroom Connections

- Algorithm design, sequencing and decomposition
- Selection and conditional reasoning
- Iteration, count-controlled and condition-controlled loops
- Zero-iteration loops, termination, and possible non-termination
- Functions, parameters, return values and modularity
- Robotics event handling and Python callback registration
- Testing, debugging, and technical communication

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
node tests/ui-smoke.test.cjs
```

Before publication, check all four upload formats, Python paste/error handling, diagram options, editing, exported files, and browser appearance at desktop and Chromebook sizes. The smoke tests use a minimal test DOM and do not replace live browser or Google Slides acceptance testing.

## About the Developer

Created for **Mike Amante** to support robotics instruction, computational thinking, and technical communication.

## Connect

- **GitHub:** [github.com/mamante](https://github.com/mamante)

## Explore the Resources

- **[Visit Code to Flow](https://mamante.github.io/block-to-flow/)**
- [Open VEXcode V5](https://codev5.vex.com/)
- [Open VEXcode VR](https://vr.vex.com/)
- [Open MIT App Inventor](https://ai2.appinventor.mit.edu/)
- [VEXcode VR Drawing Lab](https://mamante.github.io/vexcode-vr-drawing-lab/)
- [VEXcode VR Castle Crasher Lab](https://mamante.github.io/vexcode-vr-castle-crasher-lab/)

---

*Developed as an independent classroom resource to support algorithm design, computational thinking, robotics programming, and technical communication. Not affiliated with or endorsed by VEX Robotics, Project Lead The Way, MIT App Inventor, or Google.*
