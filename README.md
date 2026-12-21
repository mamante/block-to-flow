# Code to Flow

**Automation and Robotics · Computer Science Principles · App Development — Interactive Classroom Resource**

**Live Website:** https://mamante.github.io/block-to-flow/

## About This Project

*Code to Flow* is a browser-based classroom tool that converts VEXcode V5 Blocks, VEXcode VR Blocks, Python, and MIT App Inventor projects into editable flowcharts. Developed to support technology education and computer science, it helps students connect the code they write with the algorithms and decisions that determine how their programs behave.

Rather than replacing original planning or programming, the tool lets students examine, refine, and document an existing program. The complete program appears on one canvas, including event handlers, procedures, functions, and nested control structures where supported.

**The central idea: A working program is only part of the learning process; students should also be able to explain how and why it works.**

## What's Included

### Supported Programming Environments

| Environment | Input | Example concepts |
| --- | --- | --- |
| VEXcode V5 Blocks | `.v5blocks` | Physical robotics, motors, sensors, waits, events, and loops |
| VEXcode VR Blocks | `.vrblocks` | Virtual robotics, drivetrain movements, sensors, pen commands, and My Blocks |
| Python | `.py` file or pasted source code | Sequencing, conditionals, loops, nested logic, functions, and input/output |
| MIT App Inventor | `.aia` source project | Screen initialization, component events, conditions, procedures, and iteration |

Plain Python copied from VEXcode can also be pasted into the Python input. Upload native Blocks files or exported App Inventor source projects, not compiled APKs or native VEXcode Python containers.

### Flowchart Workspace

- **One complete diagram:** Inspect the full program on a single canvas, with compact automatic placement and orthogonal connectors.
- **Standard flowchart symbols:** Capsule-shaped start/end terminators, process rectangles, decision diamonds, input/output parallelograms, and predefined-process shapes. Technical view also supports preparation shapes and optional matching on-page connectors.
- **Classroom and Technical views:** Choose a simplified educational representation or a more detailed view with individual supported commands and conceptual iteration steps.
- **Color-code shapes:** Off by default for black-and-white symbols; turn it on to distinguish symbol types with color. It is independent of loop highlighting. Turn both color options off for a fully monochrome diagram.
- **Loop highlighting:** Red return arrows have the same thin line weight as ordinary connectors. Loop decision diamonds use a pale red fill and red outline. Turn **Highlight loops in red** off to return to the regular symbol palette, or independently enable **Label loop-back arrows**.
- **Branch labels:** TRUE/FALSE or Yes/No labels identify decision outcomes; known unreachable paths use dashed gray styling.
- **Editable workspace:** Drag shapes, edit their labels, inspect source and conversion notes, zoom, fit the diagram, and expand the canvas. Toggle **Show grid** to switch between a light slate square grid and plain white; the grid is an editing aid and is never exported.
- **Layout review:** Check for overlaps, obstructed connectors, label collisions, text fit, and other geometry issues. Improve connectors without discarding manual shape positions or edits.

MIT App Inventor projects appear as one connected application tree with screen initialization, event handlers, and procedure branches. Dashed scope and reference links identify relationships, not a sequential runtime schedule.

The notation follows established flowchart conventions; see [Flowchart design guidelines](FLOWCHART_DESIGN.md) for the design rationale and references.

### Built-In Examples

Explore 14 original, classroom-oriented examples without uploading a project:

| Environment | Examples |
| --- | --- |
| VEXcode V5 | Run a motor; Motor repeat loop; Sensor decision; Robot shuffle example |
| VEXcode VR | VR pen and sensor challenge; VR obstacle navigation; VR reusable corner routine |
| Python | Countdown while loop; Nested decisions and loops; Functions and calls; Zero and infinite loops |
| MIT App Inventor | Event-driven counter; Stopwatch timer and controls; Touch drawing canvas |

The examples demonstrate flowchart concepts rather than provide downloadable complete programming projects. Private classroom solutions and student work are not included.

## Learning Workflow

**Plan → Program → Visualize → Verify & refine → Document**

| Learning stage | Purpose |
| --- | --- |
| **Plan** | Develop original pseudocode or a flowchart before writing code. |
| **Program** | Build and test the actual Blocks or Python project. |
| **Visualize** | Upload or paste the code and examine the generated flowchart. |
| **Verify & refine** | Compare the flowchart with the source, review branches and loops, and make corrections. |
| **Document** | Export and edit the diagram to communicate the program's behavior. |

The website supports this workflow; students still need to design, program, test, and explain their own work.

## Using Code to Flow

1. Open [Code to Flow](https://mamante.github.io/block-to-flow/).
2. Upload a project, paste Python code, or select a built-in example.
3. Explore the generated flowchart, choose diagram options, and locate program sections using the sidebar.
4. Compare the diagram with the original code. Review conversion notes and layout warnings, then drag or edit shapes as needed.
5. Export the diagram before refreshing or leaving the website. Changing structural options regenerates the chart; style options alone do not reset your edits.

### Editable Export

| Format | Purpose |
| --- | --- |
| PowerPoint (`.pptx`) | The entire flowchart on one editable slide, using native shapes, text, straight connectors, and adjustable elbow connectors |
| SVG (`.svg`) | Scalable vector image |
| PNG (`.png`) | Image for classroom documents, presentations, and submissions |

**Using Google Slides and Google Drawings**

1. Download the editable PowerPoint file using **Export flowchart**.
2. Upload it to Google Drive, then choose **Open with → Google Slides**.
3. Review imported shapes, formatting, connector attachments, and text sizes; make changes as needed.
4. If using Google Drawings, try selecting the objects in Slides and copying them into a Drawing.

The PowerPoint export preserves native editable diagram elements rather than flattening the chart into an image. Routed flowlines use native adjustable elbow connectors whenever the route fits a single preset; unusually complex routes may use several connected sections to preserve the original path. Google Slides import and copy/paste into Google Drawings can vary, especially for large diagrams. Verify imported formatting before submitting or sharing a final diagram. Google Slides import was verified for the original V5 Blocks export; the expanded workflows and Google Drawings transfer require further classroom verification.

## Classroom Connections

| Concept | Application in Code to Flow |
| --- | --- |
| Algorithm design and sequencing | Follow the order of instructions and identify dependencies. |
| Selection | Interpret decision diamonds and TRUE/FALSE or Yes/No branches. |
| Iteration | Trace counted and conditional loops, zero-iteration cases, and possible non-termination. |
| Decomposition and modularity | Identify procedures, My Blocks, functions, parameters, and return paths. |
| Events and inputs | Examine sensor-triggered robotics code and event-driven app behavior. |
| Testing and debugging | Compare source code with expected paths and investigate logic errors. |
| Technical communication | Explain program behavior using recognized flowchart notation. |

## Privacy and Current Limitations

All conversion and export processing takes place locally in the browser. No student account, AI service, API key, server-side processing, or execution of uploaded programs is required.

Code to Flow performs **static analysis, not runtime simulation or a correctness guarantee**. Unsupported source constructs and unfamiliar blocks are flagged for review; advanced Python features, App Inventor extensions, and certain less-common Blocks may not be supported. Large or complex diagrams may still need manual adjustments. App Inventor imports the Blocks workspaces rather than Designer layouts or media. Uploaded projects and manual edits are not automatically saved; export before leaving the page.

Review any sensitive literals or comments before sharing a diagram.

## Resource Files

- [Technical reference](TECHNICAL_REFERENCE.md) — Supported constructs, file limits, editable export, architecture, development files, and regression tests
- [Flowchart design guidelines](FLOWCHART_DESIGN.md) — Symbol conventions, event and loop representations, layout principles, and quality checks
- [Web Assets](https://github.com/mamante/web-assets/tree/main/block-to-flow) — Shared Code to Flow icon

The static website is hosted on GitHub Pages. The original `block-to-flow` repository and URL are retained so existing classroom links continue to work.

## About the Developer

**Mike Amante**  
Technology Teacher  
New Hartford Central School District  
New Hartford, New York

Developed as a classroom resource supporting computational thinking, robotics, computer science, app development, and technical communication.

## Connect

- **GitHub:** [github.com/mamante](https://github.com/mamante)

## Explore the Resources

- **[Visit Code to Flow](https://mamante.github.io/block-to-flow/)**
- [VEXcode V5](https://codev5.vex.com/)
- [VEXcode VR](https://vr.vex.com/)
- [MIT App Inventor](https://ai2.appinventor.mit.edu/)
- [VEXcode VR Drawing Lab](https://mamante.github.io/vexcode-vr-drawing-lab/)
- [VEXcode VR Castle Crasher Lab](https://mamante.github.io/vexcode-vr-castle-crasher-lab/)

---

*Developed as an independent classroom resource. Not affiliated with or endorsed by VEX Robotics, Project Lead The Way, MIT App Inventor, or Google.*
