# Block to Flow

**PLTW Gateway · Automation and Robotics — Interactive Classroom Resource**

**Live Website:** https://mamante.github.io/block-to-flow/

## About This Project

*Block to Flow* is an interactive learning resource developed to support classroom robotics instruction. It converts VEXcode V5 Blocks projects into a unified, editable flowchart to help students connect robot programming with algorithm design, decision-making, and program documentation.

Rather than displaying a separate diagram for each event, the tool organizes the entire program into a single flowchart. Students can review the sequence of instructions, follow conditional branches and repeat loops, and examine how independent event scripts relate to the rest of the program.

**The central idea: students should be able to explain how their program works, not simply demonstrate that their robot works.**

## What's Included

### Project Import and Flowchart Generation

Upload a native VEXcode V5 Blocks project (`.v5blocks`) from your device, or explore one of four built-in examples:

- Run a motor
- Motor repeat loop
- Sensor decision
- Robot shuffle example with multiple events

The converter reads the structure of the saved Blocks project directly in the browser. It represents the program using familiar flowchart conventions:

| Symbol | Purpose |
| --- | --- |
| Oval | Program or event start and end |
| Rectangle | Process, action, or instruction |
| Diamond | Conditional decision, sensor event, or loop check |
| Directional arrow | Sequence of instructions and conditional paths |
| Red loop path | Repetition and return to an earlier instruction |
| Dashed listener connection | Independent event registration, not sequential execution |

### Flowchart Workspace

The default classroom view organizes straightforward sequences and literal repeat loops into a compact, readable diagram. It combines adjacent motor spin and wait instructions where appropriate and omits screen formatting commands while retaining displayed messages.

Students and teachers can:

- Select **Detailed blocks** to retain individual instructions.
- Choose monochrome or color styling and toggle screen commands.
- Locate individual event scripts within the complete diagram.
- Select a shape to edit its text and review its source block.
- Drag shapes to adjust their positions, fit the diagram, zoom, or expand the canvas.
- Reset the layout to restore the generated diagram.

The diagram uses conventional flowchart notation to emphasize program logic rather than visually reproducing the original Blocks.

### Editable Diagram Export

| Format | Purpose |
| --- | --- |
| PowerPoint (`.pptx`) | A single editable slide containing the complete flowchart, with native shapes, text, arrows, and connectors. It can be opened in PowerPoint or imported into Google Slides. |
| SVG (`.svg`) | A scalable vector image for instructional documents and presentations. |
| PNG (`.png`) | A raster image for classroom submissions and other documents. |

Only the PowerPoint export is designed to preserve individually editable diagram objects in slide-editing software. The SVG and PNG exports are images.

## Learning Workflow

**Plan → Program → Visualize → Verify & refine → Document**

| Learning stage | Purpose |
| --- | --- |
| **Plan** | Describe the intended robot behavior using pseudocode or an original flowchart before programming. |
| **Program** | Construct and test the actual Blocks project in VEXcode V5. |
| **Visualize** | Import the saved project and examine its sequence, decisions, loops, and event scripts. |
| **Verify & refine** | Compare the generated diagram against the actual program, review conversion notes, correct labels or arrangement, and retest the robot as needed. |
| **Document** | Export the verified flowchart and use it to communicate or reflect on the program's behavior. |

Block to Flow is intended to support students' understanding and documentation of existing programs, not replace original algorithm planning, testing, or the ability to explain their own code.

## Classroom Connections

| Concept | Application in the tool |
| --- | --- |
| Algorithm design | Translate an ordered set of robot instructions into a visual representation. |
| Sequencing | Follow the order of motor commands, waits, and other processes. |
| Selection | Interpret decision diamonds, sensor conditions, and conditional paths. |
| Iteration | Explain repeat counts, loop conditions, and return paths. |
| Event-driven programming | Distinguish independent event listeners from the main program sequence. |
| Testing and debugging | Compare the program's instructions with its flowchart to identify and explain unexpected behavior. |
| Technical communication | Create a clear, editable diagram that explains how a robot program works. |

## Using Block to Flow

1. Open [Block to Flow](https://mamante.github.io/block-to-flow/).
2. Save or download a Blocks project from [VEXcode V5](https://codev5.vex.com/) as a `.v5blocks` file.
3. Upload the project or select a built-in example.
4. Review the complete-program flowchart and any conversion notes. Use **Detailed blocks** if needed.
5. Adjust the shape labels and positions to improve clarity without changing the intended program logic.
6. Select **Export flowchart** to download an editable PowerPoint file, or use SVG or PNG for an image.

Changing diagram options regenerates the chart and discards manual changes. Export the diagram before changing settings or leaving the page.

### Working with Google Slides and Google Drawings

1. Download the editable PowerPoint (`.pptx`) file.
2. Upload it to Google Drive.
3. Open the file with Google Slides.
4. Review the diagram and edit individual shapes, labels, and connectors as needed.
5. To use Google Drawings, try selecting the diagram objects in Slides, copying them, and pasting them into a new Google Drawing.

Google Slides import was verified with the original native export. Copying editable objects from Slides into Google Drawings still requires classroom verification. Google may handle connector attachments, formatting, and slide dimensions differently from PowerPoint, so inspect the resulting diagram before using or submitting it.

## Current Capabilities and Limitations

- The converter is designed for VEXcode **V5 Blocks** projects, not VEXcode VR, Python, or C++ projects.
- Motor commands, screen operations, waits, comments, fixed repeats, and event scripts have been checked against four development test files (three distinct projects).
- Conditional branches, forever loops, repeat-until loops, and custom blocks have initial support and require additional real-project testing. Unsupported statements are flagged, and detached stacks are ignored with a conversion warning.
- Independent events can execute concurrently. The chart represents program structure, not a simulation or execution schedule. A dashed listener connection does not mean that one event script runs after another.
- Project files are limited to 8 MB and 2,500 blocks in this initial implementation.
- The entire program is exported onto one custom-sized slide. Large programs may require additional layout adjustments for comfortable reading.
- VEXcode controls its own project format. Future changes may require compatibility updates. Always review the generated diagram against the original Blocks program.

All conversion and export generation occurs locally in the browser without a student account, external API, AI service, or server-side processing. Uploading a downloaded presentation to Google Drive is a separate, optional step.

## Resource Files

The repository contains the static HTML, CSS, and JavaScript used to deliver the interactive website.

| File | Purpose |
| --- | --- |
| `index.html` | Project import, flowchart workspace, controls, and inspector |
| `style.css` | Shared green-themed interface and diagram styling |
| `engine.js` | VEXcode project parsing, block interpretation, complete-program flowchart generation, and layout |
| `app.js` | File selection, diagram rendering, editing, navigation, and image export |
| `pptx.js` / `pptx-base.js` | Browser-based native PowerPoint presentation generation |
| `tests/engine.test.cjs` | Automated engine and presentation export checks |

The Block to Flow icon is maintained in the shared [Web Assets repository](https://github.com/mamante/web-assets/tree/main/block-to-flow). The header icon and favicons use these shared static assets; the conversion and export engine does not depend on them.

The built-in samples are synthetic examples. Uploaded project files are not included in the repository. Protected instructional documents, classroom assignment submissions, and student records should remain outside the public repository.

## Technical Architecture

Block to Flow reads the JSON project container and embedded Blockly XML used by VEXcode V5 Blocks. A deterministic parser converts supported executable blocks and event stacks into an internal program model, which generates the nodes and connections used in the diagram.

The default layout folds simple sequences and positive, literal repeat loops into compact columns. More complex control flow uses a structured fallback, while the detailed option represents individual instructions within the same overall chart.

The native export serializes the complete diagram into an Office Open XML PowerPoint presentation with editable shape geometries, text, line segments, and branch labels. Connectors use connection references where they meet native shapes.

The website is designed for static hosting on GitHub Pages. No build process, package installation, backend, or external runtime dependency is required.

## Local Development and Testing

From the repository root, start a local static server:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/ in a browser. Stop the server with Control+C when finished.

With Node.js installed, run:

```bash
node tests/engine.test.cjs
```

Before publishing changes, verify:

- Example projects and native `.v5blocks` uploads generate a complete flowchart.
- Decision branches, repeat paths, and independent event connections accurately represent the program.
- Classroom and detailed views, screen options, shape editing, and layout controls work as expected.
- SVG, PNG, and PowerPoint exports contain the complete diagram.
- The exported PowerPoint file opens correctly in Google Slides, and its shapes and connectors remain editable.
- Unsupported blocks and conversion limitations are communicated clearly.

## About the Developer

Created for **Mike Amante** to support robotics instruction, computational thinking, and technical communication.

## Connect

- **GitHub:** [github.com/mamante](https://github.com/mamante)

## Explore the Resources

- **[Visit Block to Flow](https://mamante.github.io/block-to-flow/)**
- [Open VEXcode V5](https://codev5.vex.com/)
- [VEXcode VR Drawing Lab](https://mamante.github.io/vexcode-vr-drawing-lab/)
- [VEXcode VR Castle Crasher Lab](https://mamante.github.io/vexcode-vr-castle-crasher-lab/)

---

*Developed as an independent classroom resource to support algorithm design, computational thinking, robotics programming, and technical communication. Not affiliated with or endorsed by VEX Robotics, Project Lead The Way, or Google.*
