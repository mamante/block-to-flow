# Code to Flow

**Automation and Robotics · Computer Science Principles — Interactive Classroom Resource**

**Live Website:** https://mamante.github.io/block-to-flow/

Code to Flow (formerly Block to Flow) is an educational browser-based converter for VEXcode V5 Blocks and Python. The existing repository and GitHub Pages address are retained so existing classroom links continue working.

## About This Project

Code to Flow helps students connect a saved program with the sequence, decisions, iteration, and function calls that describe its behavior. It produces one editable flowchart so students can examine, refine, and document the logic of a program.

**The goal is to explain how a program works, not simply demonstrate that it works.** The converter supports visualization of existing programs; original planning, programming, testing, and explanation remain essential learning activities.

## What's Included

### Choose an input

| Input | How to use it |
| --- | --- |
| VEXcode V5 Blocks | Upload a native `.v5blocks` project saved in VEXcode V5. |
| Python file | Upload a plain-text `.py` program. |
| Pasted Python | Select **Paste Python code**, enter or paste source code, and generate the flowchart. |
| Built-in examples | Explore original robotics and Python examples without uploading a file. |

Plain Python copied from VEXcode is supported through the Python input. Native VEXcode Python project containers, VEXcode VR Blocks files, C++, and other languages are not supported in this release.

### Flowchart notation

| Symbol | Purpose |
| --- | --- |
| Oval | Start, end, function entry, or return |
| Rectangle | Process, assignment, or action |
| Diamond | Decision, sensor condition, or loop check |
| Parallelogram | Recognized Python input/output or supported VEX output |
| Predefined process | Named local function/subprocess or My Block |
| Red return arrow | Repetition and return to a loop condition |
| Dashed listener connection | VEX independent event registration, not sequential execution |
| Dashed CALL reference | A source-level reference to a named Python function, not an execution path |
| Dashed gray path or shape | Python code identified as unreachable by conservative literal/control-flow analysis |

The diagram defaults to a monochrome classroom appearance with red loop-back paths. Color styling is optional.

### Diagram workspace

- View the complete program on one flowchart.
- Locate an event or function section in the sidebar.
- Click a shape to see its source and conversion notes, then edit its text.
- Drag shapes to rearrange the layout, zoom, fit, or expand the canvas.
- Choose Classroom or Detailed view. Changing the diagram options regenerates the chart and discards manual changes; export before leaving the page.

## Python Support — Initial Classroom Scope

The Python engine analyzes source structure without executing it. It preserves actual Python statements and expressions in the flowchart.

| Concept | Representation |
| --- | --- |
| Assignment, calculations, imports, and ordinary calls | Process rectangles containing the original statements |
| `input()` and `print()` | Recognized input/output shapes |
| `if`, `elif`, `else` | TRUE/FALSE branches; nested decisions are retained |
| `while` | Condition diamond and loop-return path |
| `for` | Iteration diamond; Detailed view includes a clearly labeled implicit next-item assignment, not an invented Python increment |
| `break` and `continue` | Paths to the enclosing loop exit or next condition/item check |
| Loop `else` | Normal exhaustion/false path enters the else body; break bypasses it |
| Top-level functions, parameters, and `return` | Named function body sections on the same canvas; recognizable local calls use predefined-process shapes where appropriate |
| Lists, dictionaries, strings, and ordinary expressions | Source text is retained without evaluating the expression |

Classroom view groups adjacent literal assignments and consecutive function definitions to improve readability. Detailed view preserves individual source statements. Functions are defined in the main program and their bodies are shown in named sections; the body is not executed merely because its definition appears in the program. Where a few direct name references can be routed without obscuring shapes, dashed CALL links connect them to the corresponding function section. They do not imply a known runtime call sequence.

### Zero iterations, infinite loops, and unreachable paths

The initial analyzer recognizes a limited set of simple literal assignments and conditions, such as assigning an integer immediately before testing it. A known false initial condition displays its loop body with dashed gray paths. A literal always-true while condition does not have a normal FALSE exit; a reachable break can still exit the loop. Code following a structurally non-terminating path or return is marked as unreachable where the static analysis can establish that result. Simple potentially unchanged loop counters may produce a review note instead of claiming a loop is definitely infinite.

This is **not a general-purpose Python interpreter, syntax validator, or proof of termination**. Unknown conditions keep possible paths. Runtime exceptions, overloaded operators, dynamic names, arbitrary expression behavior, data mutation, comprehension internals, module initialization, asynchronous execution, and callback scheduling are not modeled. Some conditions may require manual review.

The source-structure parser supports ordinary space-indented classroom programs, multiline bracketed statements, basic strings and comments. Advanced compound constructs (including classes, try/except, with, match, async, decorators, generators and nested/conditional function definitions) are rejected with a line-specific explanation rather than silently guessing control flow. One-line compound suites, semicolon-separated statements, and tab indentation are not supported in this initial version. External module functions are shown as calls but their separate source files are not automatically loaded or expanded.

## VEXcode V5 Blocks Support

The Blocks converter organizes executable event stacks into one diagram. The Classroom view groups adjacent spin and wait commands where appropriate and omits display-formatting commands while retaining displayed messages. Detailed view preserves individual instructions. Independent events have their own trigger diamonds and dashed listener connections; these listeners may run concurrently.

Motor commands, waits, screen operations, comments, fixed repeats, and events have been tested against development projects. Conditionals, forever loops, repeat-until loops, and custom blocks have initial support and require further native-project testing. Unsupported blocks are flagged and detached stacks are ignored with a conversion note. The chart describes program structure, not robot simulation or an execution schedule.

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

Google Slides import was verified with the original Blocks export; the expanded Python workflow and transfer to Google Drawings require additional live classroom verification. Very large diagrams are sized to fit on one slide and may need resizing or zooming for comfortable reading.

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
| `app.js` | File/paste input, examples, diagram editing, preview and image export |
| `pptx.js` / `pptx-base.js` | Native editable PowerPoint generation |
| `tests/engine.test.cjs` | Blocks layout and export regression tests |
| `tests/python-engine.test.cjs` | Original Python control-flow, layout, and editable-export checks |
| `tests/ui-smoke.test.cjs` | Dependency-free interaction smoke tests for the two input modes |

The icon is hosted in the shared [Web Assets repository](https://github.com/mamante/web-assets/tree/main/block-to-flow). The converter itself does not depend on the icon loading.

## Privacy and Technical Architecture

The website is static and hosted on GitHub Pages. Both analysis engines and all export generation run in the user's browser. No account, server processing, AI service, build step, or external code execution is required. The converter never runs uploaded Python source.

Python source is limited to 300,000 characters and 1,200 logical statements, with additional diagram and nesting limits. VEXcode Blocks projects are limited to 8 MB and 2,500 blocks. Large programs are better explored a module at a time when readability matters.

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
node tests/ui-smoke.test.cjs
```

Before publication, check both upload formats, Python paste/error handling, diagram options, editing, exported files, and browser appearance at desktop and Chromebook sizes. The smoke tests use a minimal test DOM and do not replace live browser or Google Slides acceptance testing.

## About the Developer

Created for **Mike Amante** to support robotics instruction, computational thinking, and technical communication.

## Connect

- **GitHub:** [github.com/mamante](https://github.com/mamante)

## Explore the Resources

- **[Visit Code to Flow](https://mamante.github.io/block-to-flow/)**
- [Open VEXcode V5](https://codev5.vex.com/)
- [VEXcode VR Drawing Lab](https://mamante.github.io/vexcode-vr-drawing-lab/)
- [VEXcode VR Castle Crasher Lab](https://mamante.github.io/vexcode-vr-castle-crasher-lab/)

---

*Developed as an independent classroom resource to support algorithm design, computational thinking, robotics programming, and technical communication. Not affiliated with or endorsed by VEX Robotics, Project Lead The Way, or Google.*
