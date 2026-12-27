# InkTrail Studio 12.0 Professional

Windows 10/11 x64 · SB Luwang · Omega Offset Printers

For offline use, install **InkTrail-12.0.4-Setup-x64.exe**. It includes all five local model packs. Portable includes the packs too. Compact accepts a local import of the extracted Models ZIP. Default launches lock updates. The optional online shortcut is separate.

### 12.0.4 · Pro-editor workflow, accessibility and modular architecture

- **Canvas & keyboard controls**: Drag to marquee box-select multiple items, group with `Ctrl+G`, copy/paste with `Ctrl+C`/`Ctrl+V`, nudge with arrow keys (`Shift` for larger steps), reorder z-layers with `[`/`]`, hold `Space` + drag to pan (short tap toggles play/pause), `Ctrl+A` / `Ctrl+0` / `Ctrl+1` view shortcuts, `Escape` closes Production desk and modals, and view the full reference under **Workspace → Keyboard shortcuts**.
- **Timeline & audio upgrades**: Drag audio waveforms directly to reposition start time and drag their right edge to trim duration; **Play board while recording** synchronizes silent canvas playback with narration starting at the playhead.
- **Accessibility & theme contrast**: Added `aria-pressed` on toggle buttons, `aria-modal="true"` with `inert` background handling, polite `aria-live` announcements for selection/undo/delete actions, focusable file inputs, and verified WCAG >= 4.5:1 computed contrast in **Daylight** and **High contrast** themes.
- **Modular architecture & QA**: Decomposed `studio.tsx` into 8 focused, memoized modules with zero circular imports and added a 9-journey headless Chromium E2E test suite (`npm run test:e2e`) alongside all 8 Node unit/regression suites (`npm run test:unit`).

### 12.0.3 · Check the board before export

- In **Export → Check for blank frames**, scan four samples per second or check every output frame at preview size. The scan ignores hands and captions and compares the artwork with the empty board. Select an interval to inspect it. The initial pen contact, light strokes, fades and deliberate pauses may be flagged. For boards with video clips, review playback manually.
- When a full scan finds a gap inside a simple camera transition, **Hold then cut** adds the travel time to the previous pause and switches views at the next drawing. Drawing start times stay fixed. Scan again to verify. Close Export and undo to reverse a change. Independent camera tracks, locked pairs and projects with overlays or explicit start times require manual timing adjustments.
- **Hand for this drawing → Hide hand on this drawing** retains the pinned style while hiding it for the selected clip. Global Hidden still suppresses every hand.
- Under **Audio**, try **De-ess** at 3 to 6 dB for bright narration. The value sets a maximum reduction on the high-frequency band. Set zero to bypass. Preview and export use the same processing. Original audio stays intact. Low sample rates below 16 kHz bypass this effect.
- Open Cast-in-motion.inktrail from the source archive to inspect an editable three-character 4K camera project.

### 12.0.2 · Pose a Story cast character

1. Open **Cast** and choose a pose from **Story cast**. This creates an editable working copy. Library inserts keep the original illustration for stroke drawing.
2. Expand **Skeleton**, choose a time between the two neutral keys and drag a green wrist or ankle. Use the head slider to tilt the head. Click **Add character** or **Apply** to keep your changes. Preview the clip to check motion.
3. For held objects, open **Rig a layered SVG** and attach the foreground layer to a forearm. Left and right refer to the viewer. That setting moves all foreground effects together. Select individual paths for finer control. Background objects stay stationary. Keep motion inside the original viewBox to avoid clipping. Face and speech controls are for the built-in cast.
4. For ordinary layered SVG drawings open the stroke editor and select a stroke with a named layer. Use **Layer** to jump between groups, protect the group during planning or copy the selected speed to the group.

The offline launch blocks web and WebSocket requests in the shared Electron session for the editor, background export and preview monitor. Use the separate updates shortcut only when you want online update checks.

### Studio 12 highlights

- Follow the dashed lines between strokes and jump to the longest gap. Protect strokes during planning, preview the sequence, adjust line weight and restore the source drawing.
- Drag timed camera centres on the canvas, nudge with arrow keys, move individual keys or scale camera timing to the project.
- Try Reach and Swing entrances and Steady, Expressive and Edge aware wrist motion. Pin the result to individual drawings.
- Choose microphone input and capture processing. Save named artwork sets, change video track height and try the high contrast theme.
- Choose **Semi-flat scenes** in the library to browse 100 colour illustrations covering business, education, technology, health and travel. Search for “semiflat” plus a topic to narrow the selection. The editor uses drawable path lettering for 11 labels. The source and Sketchbook preserve the original SVG text.
- Search for **Story cast** to browse 100 supplied colour characters. Filter by Poses, Actions, Emotions or Gestures. The Sketchbook download contains the same four folders of editable SVG files.
- Build a school garden lesson with six new scenes and four editable storyboards. The library has 13,060 entries including variants and 270 templates.

Back up active projects and finish render queues before upgrading. Setup uses a self-signed certificate. Windows may display a trust warning. Verify downloads using SHA256SUMS-12.0.1.txt. See README.md for limitations and remaining roadmap items.

### Version 12.0.1

Under Hand, expand **Photographic markers**. The first six options use the supplied JPEGs with runtime clipping masks and calibrated marker tips. The last six are separately labelled AI adaptations. Select a sleeve colour to extend the wrist to the frame edge, or check Bare wrist for the cropped photo. For left-handed drawing, use the unlettered cutouts to avoid reversed barrel lettering. Choose Hand for this drawing to pin a grip. The older Photo 1 through Photo 4 remain available.


Select **Render in background** in Export for the current format. Choose a destination and wait for the percentage to appear. The editor prepares the audio and copies the project before releasing the board. Changes you make afterward will appear in your next export. Click the percentage to pause, resume or cancel. The renderer shares CPU, GPU and RAM with the editor. Keep the current project and application open while it works. The foreground option uses less memory.

For interruption recovery, first **Queue current board** under Render queue. Select **Render queue in background** and a destination folder. Each local MP4 job runs sequentially in a separate hidden window. Cancel retains the unfinished snapshot. Start the queue again to verify and reuse cached frames. Encoding always starts over. A single background export outside the queue has no restart cache. Imported file batches and Omega Motion packaging remain foreground operations.

Check **Animate previews** on the Templates page and hover or focus a card. The miniature loops through the main three illustrations with their corresponding text. Open the template and select Preview to check actual camera movement and timing.

Test the marker alignment with marker-test.cjs and the isolated renderer with background-test.cjs and queue-background-test.cjs in addition to the suites below. The 12.0 cache format is unchanged.

### Working with version 12

1. Open Edit drawing paths on an SVG. Select a stroke, adjust its weight or mark it to keep it in place. Protected strokes separate planning groups just like fills. Removing duplicates can still shorten earlier groups. Play sequence steps through strokes at a bounded review speed. Use the main preview for final timing. Show pen travel draws dashed connectors. Select Longest jump to inspect its destination. Restore original loads the SVG from before the first 12.0 path edit. Apply paths commits the changes and replaces custom reveal paths. Retaining a source copy increases project size.
2. In Camera save timed views and enable Show camera path in edit mode. Drag a numbered handle or focus it and press arrow keys. Hold Shift for larger steps. Use the route map for overlapping positions. Move sends a key to the entered second. Scale multiplies times around zero so the last key lands at the project end.
3. In Hand try Reach for a side entry or Swing for an arc. Edge aware rotates the wrist near the bottom edge. These are animated adjustments to existing hands. In Audio, Speech requests noise suppression and echo cancellation. Unprocessed requests both off. The driver determines availability. Audio input selection resets on restart.
4. Open Artwork sets in Library. Create a set and Shift-click thumbnails to add or remove members. Choose View set to see members alone. Sets stay with local preferences. Inserted drawings travel with the project. Workspace settings include Compact, Standard and Large video tracks and High contrast.
5. Try Start a school garden in Templates. All six new drawings can also be found in Scenes.

### Scope and verification

Use twelfth-test.cjs with a disposable Electron profile alongside the suites below. Check device-specific microphone quality, display scaling and graphics performance on the intended hardware. Release builds download dependencies during packaging. The installed editor works with local files and bundled models.

Open roadmap items include 50 licensed photographic hand sets, fully articulated characters and advanced rigging, 10,000 individually composed illustrations, 500 individually directed templates, semantic stroke grouping, nested sequences, richer local language models and native-reviewed handwriting, advanced speech mastering and expanded editable interchange. ARM64, trusted signing, differential offline updates, full endurance trials and independent usability studies are outstanding. No professional performance rating is certified.

## Version 11 history
### Using the new tools

1. Select an SVG and open Edit drawing paths. Compare pen travel before and after Plan strokes. It chooses nearby endpoints in groups of up to 512 lines and keeps filled shapes in their original stacking order. Optional duplicate removal checks identical opaque strokes within each group of unfilled paths. Check deliberate overdraw, direction and speed before applying. The distance estimate uses SVG units between paths. Applying the stroke order replaces any custom reveal. Undo restores the previous drawing.
2. Set the board hand first. Select a drawing, open Hand for this drawing and pin the settings. Set a different board hand for subsequent clips. Choosing Hidden on the board hides every hand. Slide and Fade affect the ends of drawing time. Adjust Pen lift to change the visible separation during pen travel.
3. Open Independent camera in Camera. Click a map marker to recall it or drag to move the centre without changing its time. For overlapping positions use the list. Use the editing desk for Linked ripple trim on the base lane. It shifts later starts, markers and camera cues. Audio and captions already spanning the cut retain their duration. Check for overlap. Locked later clips and colliding camera keys prevent the trim.
4. In Audio choose a countdown. Monitor peak levels while counting in and recording. Cancel before recording starts to discard the countdown. Recordings and the OTIO stereo mix stay local.
5. Under Studio, enter a script, expand Script to storyboard, enable Match scenes by meaning and review suggestions. Choose a thumbnail for each shot or leave automatic selection on. Build storyboard applies the choices. For Compact install the local model pack before using semantic search.
6. Use Artwork credits to record a source or licence for personal SVG imports. These notes appear in thumbnail titles and the vector source ZIP for inserted artwork. Verify rights separately. Exact duplicate SVG text in the personal library is skipped.
7. In Export open Slides and editable artwork and save the OTIO storyboard. Extract the ZIP together. Open story.otio in a compatible editor. The timeline contains relative links to rendered stills, optional stereo audio and shot notes. Effects are baked into the images. It does not reproduce animated paths. Check the original project for editable animation. Image payloads above 256 MiB require splitting the project.

### Testing and scope

Run node planning-test.cjs, node mastering-test.cjs, node precision-test.cjs, node pace-test.cjs, node projects-test.cjs and node updates-test.cjs. Use disposable Electron profiles for eleventh-test.cjs, tenth-test.cjs, director-test.cjs, fourth-test.cjs and verify-library.cjs. Windows automation tests both installers, repair, upgrade from 10.0, local models, narration, export and removal. Packaging needs dependencies and model files. Running the full editor requires no online service.

This version delivers part of the proposed 11.0 roadmap. Outstanding work includes 10,000 individually composed illustrations, 50 licensed photographic hand sets, articulated fingers, advanced mesh animation, 670 directed motions, 500 independently designed templates, full docking, nested sequences, broader local AI and translation, native-reviewed pen paths, additional audio restoration and interchange, trusted signing, update rollback and ARM64. A 55-person study, physical hardware coverage, eight-hour sessions and continuous one-hour rendering require further validation.

## Historical notes for version 10

Use the current installation instructions above.


Windows 10/11 x64 · SB Luwang · Omega Offset Printers

**Use InkTrail-10.0.0-Setup-x64.exe for the complete offline installation with five local models.** The portable ZIP includes the same models. For Compact, import the extracted 10.0 Models ZIP locally. Normal launches lock network updates. Only the separate InkTrail with updates shortcut enables online checks.

- Save named workspaces, adjust timeline height and replace selected artwork while keeping its timing and placement.
- Trace scans with adaptive centreline lighting. Try five stroke settings, click a custom hand's pen tip to calibrate it and switch hands automatically near the edges.
- Inspect the camera route, copy timed views and adjust Bézier easing. Choose four new character performances. This release fixes playback when a character looks at another object.
- Reveal system-font text one line at a time with automatic or manual reading direction. Try four new field science scenes and lessons. The catalogue contains 12,848 entries including variations and 262 storyboards.
- Choose integrated loudness targets for the exported mix. Review timing and link warnings before export. Share an offline HTML storyboard with embedded stills and captions.

Back up projects and finish existing render queues before upgrading. Windows may warn about the self-signed installer. Compare the downloaded file with SHA256SUMS-10.0.0.txt. Read README.md for operating instructions, scope and remaining work.

### Getting started with 10.0

1. Open Workspace and handbook, adjust the timeline height or panel widths, then choose Saved workspaces and give the setup a name. Workspace settings are stored on this computer. Press F11 for fullscreen or Escape to leave Canvas only.
2. Select an unlocked vector drawing and open Library. Enable Replace selected artwork and click a thumbnail. The replacement fits inside the original bounds with its original aspect ratio. Existing clip effects, transforms and timing remain. Review any custom drawing path after replacing artwork. Use Undo to restore the original.
3. In Trace choose Centreline and Adaptive lighting for dark lines on shadowed paper. Adjust the ink threshold for pale strokes. Check joins and broad shapes before insertion. In Stroke studio try Natural pen, Technical line or Outline then paint. The presets change editable brush parameters.
4. In Hand, import a transparent PNG, then click the nib in the calibration image. Check left and right placement. Automatic side switching uses the drawing centre and can change sides during camera moves. Four photographic bases remain.
5. In Camera open Independent camera. Set a time, adjust the view and choose the easing for arrival at this key. Bézier exposes two control points. Save timed view commits the change. Enter an unused time and click Copy on an existing key to duplicate it. The map shows relative centres and bends. Overlapping positions share a marker. Use the list to recall individual views.
6. In Cast open Motion presets. Performance replaces joint keys with an editable sequence. Under Acting cues choose another object as a gaze target. For non-vector text select a system font and use Text reveal to set automatic or manual line direction. This progressively reveals shaped text. Trace handwriting separately for stroke animation.
7. In Audio enable Normalize exported mix. The optional −14, −16 and −23 LUFS choices use stereo K-weighting, 400 ms windows and two gates on the 44.1 kHz mix. Short clips use their available duration. Gain is limited to 4× and constrained by interpolated peaks. Check encoded results separately for broadcast compliance. Preview and individual stems remain unchanged.
8. In Export expand Board checks for timing, font and broken link warnings. Under Slides and editable artwork save an offline HTML storyboard. Open it locally in a browser. Frames and captions are embedded without scripts or linked dependencies. This is a navigable review document with still images. Treat it as a copy of your project content.

### Verification and scope

Run node mastering-test.cjs, node precision-test.cjs, node projects-test.cjs, node pace-test.cjs and node updates-test.cjs. Desktop tests include tenth-test.cjs, director-test.cjs, fourth-test.cjs and verify-library.cjs on disposable Electron profiles. Packaging needs dependencies and model files. The full installed app can run disconnected.

This release covers part of the proposed 10.0 roadmap. Remaining work includes the commissioned illustration and photographic hand collections, articulated fingers, advanced rigging, 670 directed motions, 500 individually designed templates, full docking, nested sequences, native-reviewed multilingual pen paths, broader AI and translation models, audio restoration and certified true-peak processing. Additional interchange formats, complete Omega effects, trusted signing, rollback, differential updates and ARM64 packaging remain open. Physical device tests, eight-hour sessions, sustained one-hour renders and an independent 55-person study still require validation.

## Historical notes for version 9

Use the current installation instructions above.


Offline whiteboard animation for Windows 10/11 x64.

Author **SB Luwang** · Publisher **Omega Offset Printers**

[Download the latest Windows release](https://github.com/pastemedia/Omega-Whiteboard-Animation-/releases/latest)

**Install InkTrail-9.0.0-Setup-x64.exe for the complete offline editor with five local models.** The portable ZIP includes the models. Compact supports local import of the extracted 9.0 Models ZIP. Ordinary launches disable online update checks. Use InkTrail with updates only if you want online checks.

- Plan shots with an independent camera track, cuts, curved moves, safe zones and 32 motion presets. Try a saved Cast presenter and generated camera cues in Script to storyboard.
- Explore eight new illustrations and twelve new lessons. The library includes 12,844 entries across scenes, icons, drawings and modular variations. Choose from 258 storyboard projects.
- Use twelve illustrated hand combinations with patterned cuffs. Add workwear and facial details to built-in characters. Estimate joints on upright SVG figures.
- Export a PowerPoint storyboard with shot stills, editable captions and notes. Collect original SVGs and timing metadata in a ZIP.
- Trim quiet audio edges and normalize the exported mix. Optionally probe HEVC and AV1 hardware encoders.
- Flat camera shots use a direct canvas renderer. Perspective shots retain the 3D renderer. Limit new queued frame storage and check saved projects for corruption.

Back up projects before upgrading. Finish existing queues first. Setup is self-signed and Windows may show an unknown-publisher warning. See SHA256SUMS-9.0.0.txt and README.md for verification, limits and remaining work.

### Getting started

1. Choose Simple and use the Library shortcuts for a title, script or narration. In Studio or Pro, save a character profile in Cast. In Studio → Script to storyboard choose a recurring presenter, timed camera and optional captions. For generated camera keys start with an empty board. The chosen presenter appears as a separate layer in each shot. Timing uses the script and nearby quiet intervals in the first voice track. Check the result for artwork overlaps and timing errors.
2. Select Camera and open Independent camera. Set the view, choose a time in seconds, then save. A key can cut immediately or glide with a bend. The first and last views hold beyond their keys. This track overrides per-drawing moves until disabled. It stays at absolute times when clips move. The two safe-zone guides appear only in the editor.
3. In Hand try Illustrated hand sets and cuff patterns. They use editable drawing presets and keep the selected side. Four existing photographic hands remain. In Cast try level stance on a walking character. Unlabelled joint estimation assumes a centred upright figure with separate paths. Named joints win. Review the estimate and set pivots manually where necessary.
4. In Audio use Trim quiet ends on a voice clip to trim around sound above −40 dB RMS. Check for quiet syllables and undo if necessary. Export normalization applies stereo-linked gain based on active-window RMS and interpolated peak estimates before encoding. It does not provide certified loudness metering. Preview and individual stems keep their own gain.
5. Under Export → Slides and editable artwork, PowerPoint preserves a still for each shot, editable caption boxes and speaker notes from overlapping subtitles. The vector source ZIP contains original SVG drawings and timeline.json. Open SVGs only from trusted sources. The archive is not a frame-by-frame rendering. Omega import also reads oval and diamond masks and simple fade-out durations. Verify imported animation before delivery.
6. For HEVC or AV1, enable hardware probing to try NVIDIA, Intel and AMD encoders before software encoding. Successful probes cannot guarantee a complete job. Turn off the option to retry on CPU. New cache limits apply per queued job to newly stored frames. Completed frames are verified before reuse.
7. Install the optional Explorer association to open local projects with InkTrail. New project and recovery archives store a CRC32 check for board.json. This detects accidental changes and cannot authenticate a file. Older projects can still be read. Back up originals separately. Portable profiles require a writable folder and --portable-profile. Safe mode and --offline take priority over --allow-updates.

### Testing and remaining work

Run node precision-test.cjs, node pace-test.cjs, node projects-test.cjs and node updates-test.cjs. On disposable Linux test profiles use the Electron launcher with ninth-test.cjs, media-test.cjs, fourth-test.cjs, verify-library.cjs, fifth-test.cjs and seventh-test.cjs. Windows CI covers setup, association registration, repair, 8.0 upgrade, offline speech, slides, exports and removal. Packaging needs dependencies and model downloads or local caches. The installed full editor runs without downloads.

This release implements part of the proposed 9.0 roadmap. Outstanding work includes 10,000 new commissioned drawings, 50 photographic hand sets, 670 directed motion sequences, 500 independently designed templates, articulated fingers, world-space foot locking, mesh deformation, complete workspace docking, nested compositions, cinematic depth effects, native-reviewed handwriting, broader offline language and direction models, advanced audio restoration, frame-by-frame SVG, layered PSD and OpenTimelineIO exchange, full Omega effects, trusted signing, incremental patches, automatic rollback and ARM64 packaging. A 55-person user study, physical pen and microphone testing, sustained one-hour exports and broad GPU and 4K testing remain outstanding.

## Historical notes for 8.0

Use the current installer and instructions above for version 9.0.

**Choose InkTrail-8.0.0-Setup-x64.exe for the full offline editor with five local models.** The portable ZIP includes the models too. For Compact, extract the separate 8.0 Models ZIP and import it locally. Ordinary launches now lock update checks even for upgraded profiles. Only use the Start menu shortcut **InkTrail with updates** if you want online updates.

- Switch between Simple, Studio and Professional toolbars. Bookmark camera positions, apply six moves and preview the camera centre path.
- Time drawing-hand visibility, change hand proportions and add pen contact shading. Reuse joint animation across characters and blend gestures. Import SVG parts with named joint layers.
- Match storyboard timing to text length and nearby pauses in recorded speech. Generate timed script captions and remove mains hum from audio tracks.
- Try six illustrated science projects. The offline catalogue has 12,836 entries including icons and modular variants, with 246 storyboard projects.
- Record personal handwriting against 14 sets of practice characters. Guides use fonts, and users supply the stroke order.
- Export HEVC or AV1 in MP4, ProRes 4444 in MOV and A4 PDF storyboard sheets. Existing H.264, GIF, PNG and WebM options remain. The new codecs run on CPU.

Back up projects before upgrading. Installers are self-signed and Windows may warn about an unknown publisher. Check SHA256SUMS-8.0.0.txt. See the README for scope and validation limits.

### Using 8.0

1. Use the selector above Select to simplify the toolbar or bring the production desk and monitor shortcuts into view. The workspace menu still controls panel layout. On small displays scroll the tool rail.
2. In Camera, expand Saved views and shot presets. Bookmark the current framing, recall it and press Set camera on a base clip. Presets replace that clip's movement keys. Undo restores the previous keys. The dashed path shows the camera centre across the transition, drawing and pause. Stationary zoom or tilt has a fixed centre.
3. Under Hand, set the percentage of a drawing and click Hide here or Show here. The project-wide Hidden setting takes precedence. Contact shading and silhouette scaling keep the pen tip fixed. Four photographic source hands remain available.
4. In Cast, load a layered SVG with group IDs such as Head, LeftShoulder, LeftElbow, RightHip and RightKnee. Both sides work. Hyphens, underscores and spaces are optional. Use Fixed for stationary children. InkTrail estimates pivots at limb tops and the bottom of the head for upright drawings. Check and reposition each pivot before animation. In Gesture library save keyed poses locally, reuse or blend them at equal weights, then apply to your character.
5. In Studio, build on an empty board with the first Voice track to fit a script to narration. Shots are weighted by text length. Cut points favour nearby low-energy intervals. Script captions use those shot times and append to existing captions, which can overlap. This is approximate timing. Check against speech before export. In Audio, hum removal filters the selected frequency and its first two overtones.
6. In Record your handwriting choose a practice script. Use Devanagari for Hindi or Marathi. Guides are sample characters and require local font coverage. Record joined words as complete samples, particularly for right-to-left scripts.
7. Save storyboard PDF uses the whole base lane, grouping adjacent drawings with the same scene name. Each page holds three end-of-shot images, times and review space. For MP4 queues, use H.264. New video codecs are single-job exports. ProRes files can be large. AV1 can be slow. Rendering caches layer order and groups texture sizes into 32-pixel increments during zoom.
8. Use --offline for a locked session, --portable-profile for local portable data, or --allow-updates for optional network update checks. Safe mode and --offline override --allow-updates. Finish old queued jobs before upgrading. Cached PNG frames are version-specific.

### Test and scope notes

Run node pace-test.cjs, node projects-test.cjs and node updates-test.cjs. On a disposable Electron test profile run eighth-test.cjs, media-test.cjs, fifth-test.cjs, fourth-test.cjs, verify-library.cjs and seventh-test.cjs with the test launcher. Windows CI tests installation, repair, upgrade from 7.0 and removal. Building from source requires cached or downloadable dependencies. Production editing and rendering work locally.

### Remaining 8.0 roadmap

This release covers part of the broader proposal. The six science illustrations share some landscape elements. It does not contain 10,000 new commissioned drawings, 50 photographic hand sets, 670 individually directed gestures, 500 individually reviewed templates, or native-reviewed handwriting packs. Open work includes articulated fingers, automatic rigging for unlabelled shapes, foot planting, fully dockable layouts, nested compositions, independent camera tracks, depth effects, richer offline direction, advanced audio restoration and true-peak mastering, SVG sequence output, trusted signing, delta updates and automatic rollback. Independent usability studies, physical pen and microphone checks, and sustained GPU, 4K and hour-long performance targets remain unverified.

## Historical notes for 7.0

The following sections document earlier releases. Use the 8.0 installation and update instructions above.

## New in 7.0

Windows 10/11 x64 · SB Luwang · Omega Offset Printers

Choose **InkTrail-7.0.0-Setup-x64.exe** for the complete offline editor with five bundled AI models. After installation, use **InkTrail Offline** to disable update checks, including preferences retained from earlier installations. The portable ZIP also includes all five models. The Compact installer supports a separately extracted 7.0 Models pack.

- Search illustrations by meaning and match English script lines to artwork using MiniLM locally. Explore 240 storyboards and 12,830 library entries, including ten new scene drawings, modular variations and icons.
- Use 18 drawing media, velocity and pressure response, per-path speed, centreline tracing, and a Meetei Mayek practice panel. Save multiple hand presets with 40 visible tool variants, 32 skin swatches, 50 sleeve colours and 15 grip settings.
- Rig SVG cutouts by assigning paths to joints and pivots. Key expressions and mouth shapes, direct gaze and add breathing to built-in characters.
- Open the separate program monitor, float the inspector, customize shortcuts, edit text on the board and drag clip edges to trim. Split animated clips, retime shot keys and follow motion paths with the camera.
- Import DOCX text and WebVTT cues. Shape audio with EQ, a limiter and separate fades. Prioritize MP4 jobs and reuse verified cached frames after interruption.
- Rerun Setup to repair installed files. Use --portable-profile to isolate data in a writable portable folder.

**Before upgrading**, back up projects. Some 7.0 features will be lost in older editors. Installers are self-signed and Windows may warn about an unknown publisher. Verify the download against SHA256SUMS-7.0.0.txt. Read README.md for limits and pending roadmap items.

### First steps in 7.0

1. Install full Setup or extract the entire portable ZIP. Use the **InkTrail Offline** Start shortcut or pass `--offline`. Normal startup retains any previous choice to enable updates. No account or server is required. For Compact, extract the matching Models archive and import the folder containing all five model directories in Workspace. If upgrading a partial set, use full Setup to install the current models.
2. Open **Workshop tours** for examples on printing, publishing, community services and Manipur. The 20 new scripts use shared framing patterns and ten new scene compositions. All catalog counts include variations. Verify regional details with local experts before teaching from an illustration.
3. In Library, type an English description and choose **Find related artwork**. The model compares your words with descriptions of bundled assets, not image pixels. Right-click a tile for a related category and keyword. In Studio, import a PPTX, DOCX, TXT or Markdown script, then choose **Match scenes by meaning** in Script to storyboard. Review the scene choices before publishing. Document import reads paragraph text only. This edition does not import Word or PowerPoint layout or embedded media.
4. Press Ctrl+K → Workspace tools. Enable large thumbnails, hover previews, rulers or a floating inspector. Assign Alt+number panel shortcuts. Open Program monitor to send a scaled preview to a separate window. It opens on another display when available. Close it with Alt+F4. Auto playback quality adjusts preview resolution according to render time. Exports always use the requested output size.
5. Double-click selected text on the board. Press Enter to commit, Shift+Enter for a line break or Escape to cancel. Under Record your handwriting, select a Meetei Mayek character, draw over the guide and record it. These guides are font shapes. Actual handwritten order comes from your recording.
6. For dark pen strokes on a white background, choose Trace → Centreline. It reduces connected ink to a skeleton and separates junctions. Review crossing strokes and adjust the dust filter for dots. The existing VTracer modes remain available for filled artwork. In Stroke studio → Vector nodes, choose a path and adjust its relative drawing speed. Total clip duration stays constant.
7. In Cast → Rig a layered SVG, load a character drawn in separate paths, choose a joint, click its paths and place a pivot. Assign elbows after shoulders and knees after hips. Use Skeleton sliders or gestures. Imported cutouts have rigid pieces and up to 600 paths. They use manual joint assignment and do not automatically gain the built-in facial rig. Use Acting cues on built-in characters to override lip shapes or look toward another object.
8. Drag the right edge of a clip to change duration. Hold Alt to bypass snapping. Right-click a clip for Production desk. Split supports simple and animated drawings with one cycle and no video or exit fade. The two parts sample the original motion and camera curves. Rejoin adjacent matching pieces before making individual edits. The camera follows a base-lane clip's local motion. The camera lane follows the base lane timing.
9. In Audio → Mastering, adjust low and high shelves, mid frequency, gain and Q. Independent fade times override linked fades. The limiter is a high-ratio compressor, so check the final track for peaks. SRT and WebVTT share a plain-text cue list. Cue styling and positioning are discarded.
10. Queue jobs are immutable MP4 snapshots. **Move first** changes priority. Lossless PNG frames and their SHA-256 digests are stored locally until the job succeeds or is removed. After a cancellation or restart, run the queue again. The encoder starts a fresh file and receives cached frames in sequence. Missing or damaged frames are redrawn. Caching stops on low profile quota. A long high-resolution project can consume significant storage. Keep independent project backups.

### Deployment and test scope

For silent installation, launch the installer with `/S` in the user's session. To repair, close InkTrail and rerun the same installer. The full installer restores bundled model files. For portable use, launch `InkTrail.exe --portable-profile --offline` from a writable folder. Keep InkTrailData private and back it up. Existing installed profiles remain separate. Use the previous release and backed-up projects for manual rollback.

Run `npm ci --prefix ai --ignore-scripts`, `python3 ai/download.py` and `node ai/index.cjs` after `npm run build` to generate the local search index for development. Regenerate it whenever illustration descriptions or IDs change. The packaging script performs these steps automatically. Downloads are pinned and verified during packaging. Runtime inference uses local files. MiniLM model credits and Apache 2.0 terms appear in assets/Notices.txt.

Run `bash runtest.sh seventh-test.cjs` and `bash runtest.sh media-test.cjs` on a disposable Linux profile with the models and index present. They cover interruption, damaged frame recovery, a second preview window, semantic matching, document import, SVG cutouts, centreline tracing, captions, audio and animated splits. The Windows workflow tests the packaged application, compact model import, repair, upgrade from 6.0 and removal. These are automated checks. They do not establish physical pen, GPU or multiple-monitor performance, one-hour project reliability or independent usability.

### Remaining roadmap

The larger art targets require original commissioned assets and review. Four photo hands remain. The 10,000-artwork expansion, 50 photo sets, independent character designs, fully articulated hand models, 670 individually authored motions, 500 individually directed templates and native-reviewed handwriting and pronunciation packs are outstanding. Other work includes automatic rigging and foot planting, full docking and nested compositions, motion blending, a more complete graph editor, richer semantic direction and voices, advanced audio restoration and punch-in, layered document and motion exchange, long-form rendering optimization, trusted publisher signing, incremental updates, automatic rollback, plugins and ARM64. No independent 55-person study has been performed.

## Historical release notes for 6.0

The following sections describe previous editions. Use the instructions above for 7.0.

## InkTrail Studio 6.0 Professional

Windows 10/11 x64 · SB Luwang · Omega Offset Printers

**Install InkTrail-7.0.0-Setup-x64.exe for the complete offline editor.** The portable ZIP includes the models too. Compact users can import the extracted Models ZIP from Workspace. Copy the files by USB for disconnected systems. Choose InkTrail Offline from Start to block in-app update checks even if previously enabled.

- Right-click a timeline clip for a floating production desk with preview, board map, markers, simple clip splitting and rejoining, ripple timing, position following, masks and motion cycles. Jump to shots on the camera lane.
- Draw with twelve media, corner-sensitive timing and pen pressure. Adjust vector nodes, share handwriting styles and save a calibrated hand preset.
- Try new grip and tool variations, two-hand prop controls, gesture presets and timed expressions. Ten new illustrated scenes and twenty Field stories bring the catalog to 12,820 entries and 220 storyboards.
- Import PowerPoint slide text, choose installed Windows voices and adjust pronunciation. Measure audio levels, trim quiet edges, compress tracks and make timed English word captions.
- Queue full-board MP4 snapshots on disk. Unfinished jobs restart from the beginning. Use Safe Mode to bypass stored preferences and try software rendering.

Back up older projects before editing. The installers carry self-signed build signatures. Windows may warn about an unknown publisher. Check the release SHA-256 list before installation. See README.md for supported formats, remaining roadmap work and test scope.

### Using 6.0

- Ctrl+K → Workspace includes Quick Create, Whiteboard, Character, Studio and Audio presets. Right-click a timeline clip or press Timeline to open the desk. Drag its title to reposition it. Click the map to pan. Scrub into a clip before cutting. Split is available for simple drawings without video, character rigs, motion keys, camera keys, exit fades or loops. Rejoin consecutive matching parts before changing their contents. Ripple trim changes duration and shifts later explicit starts on that lane. Position following adds the parent's animated translation. Markers are absolute times.
- Select an SVG → Stroke studio → Vector nodes. Pick a path, drag endpoints or control points and apply. The editor normalizes geometry and styles and exposes the first 600 points per path. Save a copy before flattening source SVG features. Stylus pressure is captured on new freehand paths. Grain and pressure work on single subpaths.
- In Hand, choose an illustrated profile for the 10 grip settings, 26 visible tool variants, 22 skin swatches and 30 sleeve colours. The 41 non-classic illustrated profiles share anatomy with adjusted proportions. Four photo cutouts remain fixed. Custom hands support local portrait matting with the models installed. Check finger edges and nib position after processing. Saving a preset replaces the local preset including the hand image. Handwriting import merges samples into a named style and replaces matching entries.
- Cast → Motion presets combines ten gestures and three intensities with existing actions. This replaces pose keys. Adjust tempo, head sway, props and expression timing before applying. Walk across frame replaces the motion path. The ten new scenes share cast and environment elements. Each Field story has an editable four-shot script with shared layouts.
- Studio imports PPTX paragraph text by numbered slide file, TXT and Markdown. It appends text to the draft and ignores formatting, images, macros, media and slide relationships. Story direction uses local topic synonyms and matching. Narration uses installed System.Speech voices. Use short scripts of up to 4,000 characters. Substitutions are literal, case sensitive and applied only for narration. Use separate tracks for different speakers.
- Audio → Mastering measures the original trimmed audio before effects. The RMS target uses a peak ceiling and a gain limit. Check levels after compression. Quiet-edge trimming preserves timeline alignment. English one-word captions use local Vosk timing.
- Export → Render queue stores project copies in the current user profile, including embedded media. Each batch writes a new output folder. Completed jobs leave the queue. Remove jobs manually to discard queued data. A cancelled or interrupted job must render again from frame one. Keep separate project backups.
- For managed deployments use per-user Setup /S and launch InkTrail.exe --offline or set INKTRAIL_OFFLINE=1. This locks in-app update checks. The ordinary shortcut preserves optional update settings. Safe Mode (--safe-mode) disables updates, bypasses library preferences and uses software WebGL. Preference changes in this mode are temporary. Close InkTrail and rerun full Setup to repair application files. Keep old installers and project copies for manual rollback.

### Scope and validation

Run bash runtest.sh sixth-test.cjs for offline locking, slide extraction, stroke and node changes, masks, cue creation, clip cuts, hand presets and a queued MP4 after reloading. Run the older suites below for compatibility. Windows CI exercises installation, models, voices, local rendering, upgrade from 5.0 and uninstall. Linux automation uses software graphics and simulated input. Physical GPUs, pens, microphones and independent user studies require separate testing.

Longer-term work includes independently reviewed artwork and handwriting libraries, more photographed hands, custom skeletal rigs and planted feet, nested timelines, full panel docking and second-display output, expanded semantic models and multilingual voices, advanced restoration and punch-in audio, more document and motion exchange formats, frame-level render checkpoints, ARM64, incremental patching, automatic rollback and trusted publisher signing. This release does not claim those targets.

## New in 5.0

**Choose Setup x64 for the complete offline editor.** The Portable ZIP also includes all four local model sets. Compact x64 omits the optional AI weights. To add them without going online, extract the Models ZIP and select its folder using Workspace → Import offline models. InkTrail checks the model files against bundled SHA-256 hashes. Online update checks remain optional.

- Storyboard gallery with 200 editable scripts, shared layouts, timed variants and portrait, square or widescreen framing. Build a storyboard from your own draft using local word matching.
- Cast pose canvas with draggable wrists and ankles, gaze and blinking, hand-held props and speaker assignment.
- Stroke effects, recorded handwriting samples and imported hand images with adjustable nib position. Ten new scene drawings and 320 cast variations.
- Light theme, workspace layouts, command search, layer folders and an offline handbook. Open Workspace with Ctrl+K.
- MP4, WebM, GIF, PNG sequences, alpha output, range export, WAV tracks, GPU checks and render pause/resume.

Back up existing projects before editing. Some new effects may be lost in older versions. See README.md for limits and development tests.

Both installers use self-signed build certificates. Windows may show an unknown-publisher warning. Check the SHA-256 values against this release. No public publisher verification is provided.

### Working offline

The full setup includes all local models. For Compact, point the importer at the folder containing flan-t5-small, modnet, trocr-small-handwritten and whisper-tiny. A clean Compact installation still supports drawing, recording, local speech cues and exporting. Use full Setup to repair an incomplete model installation. The automatic updater uses full Setup. For a disconnected computer, copy the verified installer by USB, close the editor and launch it locally.

### Production tips

- In Cast, set a key at 0%, move the time slider and drag a joint on the **Skeleton** pose canvas. Use Apply or Add character. New hand-held objects follow the wrist. Choose a Voice track by name to give characters different dialogue. Existing illustration props remain static.
- Choose a matching font and use Trace handwriting for automatic stroke estimates. For accurate pen order, record letters, syllables or a joined phrase with **Record your handwriting**. Save samples under a named style. The applied strokes travel with the project. The style library stays on this computer.
- **Stroke studio** applies to vector clips. Pressure and wobble operate on single-subpath strokes. The Pencil tool smooths freehand input. Imported transparent hand images use a user-adjustable tip and fixed pixels. The built-in photo set still contains four images.
- **Studio** appends shots using matching illustration names and fallback icons. Time to the first narration on an empty board. Review all matches, especially for non-English words. No cloud requests are needed.
- **Export** uses a time span between selected clips or scene endpoints. Other visible layers remain in the shot. PNG creates a new directory, GIF is silent at 15 fps and WebM uses VP9. Choose transparent output for WebM or PNG and check alpha support in the receiving editor. Batch jobs and Omega exports always render the complete board. Pause is in-session only. Audio cleanup gates low-level noise and limits peak gain.
- Ctrl+K opens command search, layout settings, diagnostics and help. F11 toggles fullscreen. Use Escape to exit Canvas only. Backups before overwrite share the bounded Recovery list. Keep independent backups of important projects.

### Verification

Run bash runtest.sh fifth-test.cjs on Linux after building for the workspace, handwriting, inverse kinematics and output tests. Set ELECTRON and XVFB to your local executable paths. The Windows workflow tests the compact installation with offline model import, full installation and a 4.0 upgrade. Hardware encoder support depends on the installed graphics driver. Independent creator studies and physical GPU benchmarking are still pending.

## New in 4.0

- Search **Storyboards** in Project home. Each of the 100 topics opens four camera shots with editable titles, drawings and timings. Five layout patterns are shared across the collection. Hover over a card to read the script. Save a copy before changing older projects.
- In **Cast → Skeleton**, key the starting pose at 0%, move the time slider, then rotate a shoulder, elbow, hip, knee or head. Angles interpolate over the clip duration. Upper joints move the connected limbs. Use **Apply** or **Add character**. Large angles can move limbs beyond the drawing bounds. Props are separate artwork and can lose contact with a moving hand.
- Import or record a voice clip. Select **Audio → Analyze lip sync** and enable voice sync on a Cast character. Rhubarb runs locally with its phonetic recognizer. Nine mouth shapes including rest cover the sound cues. Without analysis, characters still follow volume. Use one speaker at a time for best results.
- For handwriting, select a text clip, type a short phrase and choose a matching font. **Trace handwriting** converts shaped glyphs to editable strokes locally. Twelve Noto families include Meetei Mayek, Bengali, Devanagari, Arabic and Thai. Re-trace after editing. Review joins, dots and estimated pen order before export.
- Search **folio** for six individually illustrated characters and six scenes. Detailed vector hand profiles bend fingers and adjust barrel angle with stroke direction and lift. Photo hands still use fixed images.
- **Export → Try GPU encoding** probes NVIDIA, Intel and AMD H.264 support for the output size, falling back to CPU if no probe succeeds. Hardware availability depends on FFmpeg and the installed driver. If encoding fails after the probe, disable this option. WebGL 2 remains required.

### Testing and independent review

For development on Linux, extract the official Rhubarb 1.14.0 Linux ZIP under build/v4. Run bash runtest.sh fourth-test.cjs to check joints, mouth shapes, all storyboard projects, twelve scripts and a timed 90-frame software-rendered sequence. The optional speech fixture is in the upstream extras folder. Windows CI checks setup integrity, installation, upgrade, removal and the installed editor with its browser context offline.

For independent testing, recruit new and experienced creators. On a disconnected Windows machine, have each participant independently locate a template, replace a title in their language, animate a wave, synchronize a recorded sentence, save, reopen and export. Record completion, assistance, errors and time per task. Check the exported video for legibility, hand contact and mouth timing. Repeat export with CPU and supported GPU on the same project and report hardware, driver, wall time, peak memory and dropped frames. These are proposed human and hardware checks, not results.

## Updates in 2.1

Select **InkTrail About** in the top left. Use **Check for updates** for a one-time check and download, or enable automatic downloads at startup and daily. Automatic checks are off by default. The app compares the Windows setup file with the SHA-256 digest from GitHub Releases before offering installation and again before launch. This checks integrity and does not establish a Windows signing identity. Save your project before running Setup. Portable users can extract a new portable ZIP instead.

## Quick start

Close older instances and run InkTrail-7.0.0-Setup-x64.exe for a per-user install, or extract the entire portable ZIP and run InkTrail.exe. Keep the runtime DLLs and resources folder beside it. Setup is signed with an ephemeral self-signed Authenticode certificate. It carries no verified publisher identity or trusted timestamp. Expect possible Windows warnings. The portable build is unsigned. Check the SHA-256 hashes and use only packages you trust. No sign-in, network connection, separate FFmpeg install or system Node installation is required. Use a display at least 1060 × 720 logical pixels with WebGL 2 available.

## What's new in 3.0

- **Scenes** creates a new camera area with a title. Select its first clip before adding content. Reordering scenes changes the order of sequential clips. Overlays with explicit start times retain their timing. Layer arrows control stacking independently. Shift-click objects or layer names to select several. Group links movement and deletion. Padlocks block dragging and deletion. Hold Alt to bypass center guides.
- **Cast** builds reusable profiles. Edit the face, age, hair, clothes, skin, woven sash and wrap, activity and expression. Save profile stores a local preset. Apply updates a selected character. Walking and Talking have animated poses. Pointing, Sitting and the remaining poses are illustrations. Use Walk across to move a character. Mouth opening follows audible Voice volume, without phoneme recognition.
- **Hand** has four AI-generated photographic marker cutouts. The illustrated hands support custom colors, chalk, pencils, pens and markers. Wrist movement and grip are procedural. Set the board surface in Scenes. Choose whiteboard, blackboard, notebook or tinted glass.
- **Object → Edit drawing paths** lets you select, reorder and reverse SVG strokes. Custom reveal lets you paint a reveal route over a picture or drawing. Cover the whole image before the last frame. A route takes precedence over the original drawing sequence. Editing a text label rebuilds its geometry. Outline-first fills, animated pen lifts, reverse draw and erase are in Animation. Trace adds presets for scans, lettering and posters.
- **Camera** copies and pastes the current view and selected clip's keys. **Audio** lets you drag a range in a waveform and trim it in place. Music ducking follows the Voice tracks. **Export → Batch render projects** renders selected saved InkTrail boards to numbered MP4s in a fresh folder using each board's settings. Recent projects show the canvas thumbnail captured when saved in 3.0.
- **Studio** runs entirely on the local CPU. Draft a short English script with FLAN-T5 Small, read a cropped line of English handwriting with TrOCR, remove the background from a portrait with MODNet, or transcribe a loaded track with multilingual Whisper Tiny. The Windows speech synthesizer uses your installed default voice. Script input is limited to 450 characters and voice input to 4,000. Review output carefully. Small models can produce inaccurate, repetitive or unrelated text, especially for numbers, accents and less common languages. Review captions before replacing the existing list. The existing English Vosk tool is also available.
- The Sketchbook includes 6,000 modular compositions plus the earlier collection. The new set combines 50 character designs with poses and activities, 300 expression portraits, 600 scenes, 1,000 decorated objects, 500 business, 500 education, 400 health, 400 technology and 500 India and Northeast India illustrations. Designs share hand-authored paths, poses and props. The count includes variations of the same underlying drawings.

Save a separate copy before editing a 2.x project. Older editors may ignore 3.0 features. All four model sets are bundled with full Setup and Portable. No online AI account, server, Python or model download is required after installation.

## What's new in 2.2

- **Project home** opens at startup. Start a new project, choose Guided tutorial, open one of three templates or revisit up to eight recent files. The house button returns here. Escape goes back to your board.
- **Save, Discard or Cancel** appears before replacing an edited board or closing the editor. Cancelling Save As keeps your current work open. Discard leaves any named file unchanged and keeps a recovery copy.
- **Recovery history** lists local snapshots from the ten most recently edited sessions, up to five per session, plus the old 2.1 autosave if present. After 1.2 seconds without edits, the app stores a compressed board under the user data folder. New blank boards do not overwrite recovery. Restoring opens an unsaved copy. Use Ctrl+S to keep it as a project. Embedded audio and images can make these snapshots large. Recovery stays on this computer after uninstall.
- **Timeline** now has zoom buttons beside the playback clock. Hover over a clip or focus it with Tab for the name and duration. Press Enter to select it. Short clips prioritize the name over their thumbnail. The left toolbar fits the minimum display height.

Choose **Big ideas** for a four-clip demonstration and click **Preview**. Escape returns to editing. **Edit this view** keeps the current camera.

## What's new in 2.0

**Open Lift-off.inktrail** to try simultaneous writing, an animated rocket on V2 and a curved camera move on V1. Press Preview. Older InkTrail 1.x boards open directly. Save a separate 2.0 copy if you still use the older editor.

### Auto Trace Studio

Choose Trace on the left. Pick images, choose a folder for a batch, or select a bitmap on the board and choose Use selected image. Source images remain unchanged. VTracer 1.1.0 uses a bundled WebAssembly module and runs in a separate local worker.

- Line art uses centreline strokes. Start with a clean, high-contrast drawing. Adjust the ink threshold or choose adaptive lighting for scans. Minimize pen travel sorts the next nearest endpoints and reverses individual strokes when that shortens travel. Turn it off for original tracer order. It is a geometric approximation, limited to 3,000 paths for speed. It cannot recover the original artist's pen sequence.
- Colour poster creates layered, solid shapes. Adjust palette size and the white cutoff for background removal. Removing white fills also removes white details. Use a low colour count for simpler drawings. Filled paths retain their paint order.
- Adjust the long edge, smoothing and dust filter, then trace again to apply changes. Images are downsampled to a maximum of 2,048 pixels on the longest side. If a result is too complex, lower resolution and increase smoothing. Use smaller batches for large drawings.
- Preview the animation, add a drawing to the canvas, save all results to My library or export a standalone SVG or ZIP. InkTrail remembers per-stroke reversals as SVG metadata. Standard viewers show the same finished artwork.

### Motion and timing

Select a clip and choose **+ Track** to move it to another visual lane. V1 owns the camera. Higher lanes are composited on top. The selected clip starts at the playhead, or zero in edit mode. Visual track and Start fields allow precise placement. Clips on different lanes draw simultaneously. Follow previous clip sequences the clip after the end of its lane. Camera transitions apply between sequential V1 clips. Fixed starts take effect at the specified time. Drag a clip to another row or shift-drop for a fixed start. Objects stay drawn by default. Use Hide at clip end and Exit fade to remove them.

Use the Camera tab to save views and keyframes. Path bend is a signed percentage of the distance between camera positions. Set easing to Bézier and adjust both control points on the timing graph. Object and camera animation share the clip's easing. Draw strokes keep a steady path speed.

In Object motion choose a preset or set pose position to zero and save the initial pose. Reposition, rotate, scale or change opacity and save more poses at increasing percentages. Recall a pose to edit it. Save again at that percentage to replace it. Pose timing spans the effect duration. Preview to see the animation, including overlapping Draw effects.

### Offline sound and captions

Import several audio files in one operation or record successive takes. Each becomes a separate clip with a waveform. Click a waveform to locate its settings. Set the role to Voice for narration, Music for background music or Effects for other sounds. Set start, trim, duration, fade, pan, level, mute or solo. Enable ducking to reduce music under audible voice clips. Enhance speech applies low-frequency filtering, presence EQ and compression. It cannot fully remove background noise.

Auto captions runs an English Vosk model on one selected audio clip, respecting trim and start time. It replaces the current caption list. Review and correct recognition errors before exporting. You can also add captions manually, import subtitles in SRT format and export corrected SRT. Captions appear in playback and are burned into rendered video. Recognition does not require a connection or an API key.

### Omega Motion interchange

Export → Export Omega Motion writes a local .omotion ZIP with a standard edit.json manifest, one rendered MP4 video layer, separately mixed full-duration WAV stems for audible tracks and an editable board.json snapshot. Stems include the applied mix and timing. The snapshot includes the complete project, including muted material. Use MP4 alone when sharing only the finished film. Use standard 16:9, 9:16, 1:1, 4:5 or 2.4:1 dimensions. The archive has a 1 GB limit. WAV stems can be large.

Open project restores the original editable InkTrail snapshot if present. Use **Import Motion** to read the Omega timeline instead, including changes made after handoff. Native Omega projects use the same importer. The adapter reads ordinary text, supported images, videos and audio, basic transforms, timing and transform keys. Rendering is approximate. Advanced effects, grading, masks, nested sequences, speed ramps, generated scenes and detailed title styles are outside the interchange format supported here. Audio plays at its original speed. Video import depends on the local runtime codec support. A re-saved Omega archive may lose the embedded snapshot. Keep the original .inktrail file.

## Drawing and animation

- Search the local library by keyword or tag. Narrow the results by category and style. Hover over a tile to favourite it or preview its animation. Click to add at the view centre or drag onto the board.
- The 12,810-item catalog has 304 original line sketches and 6,320 modular compositions, 4,595 Tabler outline icons and 1,591 Microsoft flat emoji. Use Poses, Faces, Actions and Scenes to jump to the new sketch sets. Search a character name to see their related drawings. Switch on Black-and-white sketches before inserting an item to keep its line work and white fills. This setting affects new insertions only. Use the Sketch filter for the custom drawings. Extra offline packs can be ordinary folders of SVG files. **Folder** imports them into My library, organized by top-level folder name. **Import SVG** adds one or more files. Personal collections and favourites stay on this computer.
- Use plain SVGs with a viewBox, paths, geometric shapes, solid colours, transforms and inline presentation attributes. Convert text and symbols to paths first. Linked files, scripts, CSS classes, filters, clipping, gradient fills and embedded images are unsupported. Inspect the animation before export. Colour art traces boundaries then fills each shape. Use open strokes for the most natural writing.
- Text creates an editable label. Pen Sans and Pen Script trace available characters. Other fonts and unsupported scripts use a shaped reveal. Select the corresponding bundled Noto family for Hindi, Bengali or Meitei Mayek. Local fonts must also be installed on other machines. Allow font access if asked. Use Image for PNG, WebP or JPEG. Choose Pencil to draw and Select when finished.
- Drag objects to move, use corners to scale and the round top handle to rotate. Use the object panel to align relative to the unrotated frame, enter dimensions, flip, change stroke weight and colours or choose an effect. The grid button snaps moved centres to 40 world units. The grid overlay is a flat guide.
- The timeline flows left to right. Drag clips to reorder. Each clip includes a camera transition from the preceding drawing, effect duration and pause. Instant appears at once. Erase shows an object and removes it progressively. Separate paths converts a multi-path graphic to individual clips. Reorder these for custom stroke order or use reverse controls. This can change overlap, colour and timing. Use Undo to revert.
- The Hand tab previews project-wide settings. Choose a hand type, writing side, size and one of 32 tones or set a custom colour. Age and gender presets are illustrative styles. Choose skin colour independently. New profiles also offer sleeve colour, nail polish and wrist accessories. Older projects use the original Classic profile until you change it. Choose Hidden for stroke-only playback. Animated hands are original vector illustrations.

## Character sketchbook

Maya, Leo, Ira, Sam, Noor, Theo, Ana and Dev each have 12 poses, 10 activities and 10 facial portraits. Each pose and expression is a separate SVG. These are static illustrations animated by drawing the paths, with no skeletal motion or automatic face replacement.

The original 12 scenes cover school, work, reading, sport, gardening, art, awards, shopping, travel and a café. Each has a seven-second default draw time and can be retimed. For a scene-only project, start a new board, choose Scenes and click the illustration. The standalone SVG pack is optional. These items are already in the new app. To use the pack with version 1.0 extract it and import a category folder.

## Camera

Wheel to zoom at the pointer. Pan with the hand tool or drag empty space. The percentage resets the view and the expand icon frames all objects. There is no fixed board edge. Double-click a timeline clip to recall its starting camera.

Select a clip, open Camera and pan, zoom, roll, pitch or yaw to frame its starting position. Click **Set camera**. For movement during drawing, adjust the view again, enter a percentage of the drawing duration and save a keyframe. Saving at an existing percentage replaces it. Use 100% for the end pose. The camera holds the last pose until the next transition. Fit frames a selection face-on. Strong perspective can move parts of the board behind the camera. Reset restores the default view.

## Sound, files and export

- Use Record for the default microphone and Stop recording to finish. The built-in audio tracks support unprotected WAV, MP3, AAC and M4A where supported by the runtime. Use PCM WAV if decoding fails.
- Ctrl+S opens Save As. Open loads a project. Recovery history opens a list of local snapshots. Save a named project for long-term storage. Projects embed used artwork and audio. Installed fonts remain external.
- Space toggles playback, Escape exits preview, Ctrl+D duplicates, Delete removes, Ctrl+Z and Ctrl+Y undo and redo. The strip above the clips scrubs time. Timing readout is minutes, seconds and hundredths.
- Export selects the frame size and frame rate. Changing the aspect ratio immediately changes the framing. Check the preview before rendering. MP4 uses H.264, with AAC included when audio is present. A temporary folder beside the destination keeps an incomplete render separate until encoding succeeds. Keep the app open and allow adequate disk space. Large collections, long projects and 4K export can require substantial memory. The editor mixes audio in memory.

## Build from source

Use Node 24 and npm. Install dependencies with npm ci, then run npm run build. Run the resulting folder with Electron 39.2.3 (electron .) and FFmpeg on PATH for Linux development. The release source ZIP includes the English model. A Git checkout downloads and checks the model during the first build using bash, curl, unzip, sha256sum and tar. The Windows runtime expects ffmpeg.exe beside main.cjs. For local Studio development, run npm ci --prefix ai --ignore-scripts and python3 ai/download.py. The Windows packaging script stages the Windows dependencies and verifies all model downloads automatically. Source builds require internet access or a populated dependency and model cache. Run bash runtest.sh edition-test.cjs to exercise the new tools and batch rendering.

For Windows cross-packaging use Linux with bash, curl, gzip, unzip, zip, sha256sum, Python 3 and NSIS 3.11. Run npm run package from a clean source directory. The script verifies upstream archive hashes, creates a portable folder, and builds the installer, portable ZIP, source ZIP and checksum file under release. Run node gallery.cjs to regenerate the standalone character SVGs under build/Sketchbook. The wizard and application use the InkTrail pen icon. Install OpenSSL and osslsigncode for Setup signing. The build discards the temporary private key after verification.

Run node projects-test.cjs and node updates-test.cjs for offline storage and release checks. Run bash runtest.sh studio-test.cjs for project switching and recovery after restart. The release workflow uses a disposable Windows runner for a clean installation, upgrade from 6.0, editor smoke tests and uninstall. The Linux integration scripts use Playwright, an isolated X display and a simulated microphone. Set ELECTRON to the Electron executable, provide Xvfb and run bash runtest.sh, bash runtest.sh verify-library.cjs or bash runtest.sh sample.cjs. The test launcher disables Electron sandboxing for the isolated test process only. Use a disposable test environment. Outputs go to the temporary directory. On Windows verify installation, launching without a network, local fonts, physical microphone capture, preview, save/reopen, 4K output and uninstall before distribution.

## Credits

See resources/app/assets in the binary packages for font credits, artwork and dependency licences. The ffmpeg.exe encoder is a separate GPL application. The source ZIP contains InkTrail application sources and pinned dependency metadata. It does not include upstream Electron or FFmpeg source trees. Review the relevant redistribution requirements before republishing binaries.
