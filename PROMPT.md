# Build Instructions — Video Section Creator

## Your Task

You are building a complete, production-quality web application from scratch. The full technical architecture, every component spec, every data model, every hook contract, and the entire rendering pipeline is documented in detail at:

**`~/workspace/video-section-creator/ARCHITECTURE.md`**

Read that file in its entirety before writing any code. It is the single source of truth. Do not deviate from it.

---

## What You Are Building

A fully client-side, browser-based video compositor. Users upload a video, define topic sections with timestamps, preview the result (video + animated sidebar), and export a polished MP4 — all without any backend or network calls. The sidebar mimics the Y Combinator podcast format: a dark vertical strip on the right listing section titles, with a smooth-sliding highlight on the active section.

Reference: https://www.youtube.com/watch?v=GBqrSMBsh5o

---

## How To Execute

Follow the 8 implementation phases defined in `ARCHITECTURE.md` **in exact order**. Each phase builds on the previous. Do not skip ahead.

### Phase 1: Project Scaffolding
- Create the Vite + React + TypeScript project at `~/workspace/video-section-creator/`
- Install every dependency listed in the Package Dependencies section (exact versions)
- Set up Tailwind CSS 4 with dark mode as default
- Initialize shadcn/ui with dark theme and zinc color palette
- Install every shadcn component listed: `button input dialog slider progress card separator scroll-area dropdown-menu tooltip badge label textarea popover alert`
- Import `@fontsource/inter` in `main.tsx`
- Create the `App.tsx` layout shell matching the UI Layout diagram in the doc
- Create all TypeScript types in `src/types/index.ts`
- Create sidebar style constants in `src/constants/sidebar.ts`
- **Verify**: `npm run dev` starts without errors and shows the dark layout shell

### Phase 2: State Management + Persistence
- Implement the full Zustand store matching the `ProjectStore` interface
- Implement IndexedDB helpers using `idb-keyval`
- Implement localStorage auto-save with 300ms debounce
- Implement the `useProjectPersistence` hook
- **Verify**: Can set project name, refresh the page, and see it persisted

### Phase 3: Video Upload + Clip Management
- Build `VideoUploader` with drag-drop and file picker
- Build `VideoClipCard` with thumbnail, filename, duration
- Build `VideoClipList` with `@dnd-kit/sortable` drag-to-reorder
- Implement thumbnail extraction (canvas capture of first frame)
- Wire everything to the Zustand store and IndexedDB
- **Verify**: Can drop an MP4, see its thumbnail, add multiple clips, reorder them, delete them, and everything persists on refresh

### Phase 4: Section Management
- Build `SectionForm` dialog (add and edit modes)
- Build `SectionItem` with drag handle, title, time display, edit/delete actions
- Build `SectionPanel` with "Add Section" button and the sortable list
- Implement time input parsing (`"1:30"` → 90 seconds, `"90"` → 90 seconds)
- Auto-sort sections by `startTime` on every change
- **Verify**: Can add 5 sections, edit them, reorder, delete, and they persist

### Phase 5: Preview System
- Build `PreviewPlayer` with correct aspect ratio container
- Implement `useVideoPlayback` hook (start with single clip, then extend to multi-clip playlist)
- Build `PlaybackControls` with play/pause, seek slider, time display
- Build `SidebarOverlay` using framer-motion for the animated highlight
- Implement `useActiveSectionIndex` hook
- Sync sidebar to video playback via `requestAnimationFrame`
- **Verify**: Can play a video, see the sidebar with all sections, highlight slides smoothly to the correct section at each timestamp, seeking works

### Phase 6: Export Pipeline
- This is the hardest phase. Follow the Rendering Pipeline section of the architecture doc precisely.
- Create all rendering types in `src/lib/rendering/types.ts`
- Implement each pipeline module in order: `demuxer.ts` → `video-decoder.ts` → `frame-compositor.ts` → `video-encoder.ts` → `audio-pipeline.ts` → `output-muxer.ts` → `pipeline-controller.ts`
- Implement `render-worker.ts` (Web Worker entry point)
- Implement `render-api.ts` (main thread wrapper)
- Configure Vite for worker bundling (`worker: { format: 'es' }`)
- Create `src/mp4box.d.ts` type declarations for mp4box.js
- Pay extreme attention to:
  - **VideoFrame.close()** — every decoded and composited frame MUST be closed immediately after use, or memory will leak
  - **Backpressure** — follow the exact strategy in the doc (demuxer stop/resume, encoder queue limits)
  - **Timestamp conversion** — mp4box uses timescale-relative units, WebCodecs uses microseconds: `timestampUs = 1e6 * sample.cts / timescale`
  - **mp4box.js buffer.fileStart** — every ArrayBuffer passed to `appendBuffer` must have `(buf as any).fileStart = byteOffset`
  - **Codec description extraction** — navigate `file.getTrackById(id).mdia.minf.stbl.stsd.entries[0].avcC`, serialize with DataStream, skip 8-byte header
- **Verify**: Can export a 30-second MP4 with sections composited, audio preserved, file downloads successfully

### Phase 7: Export UI
- Build `RenderProgress` component with progress bar and ETA
- Build `ExportDialog` with start/cancel/download states
- Implement `useExport` hook connecting UI to the Web Worker
- Trigger download via `URL.createObjectURL(blob)` + programmatic `<a>` click
- **Verify**: Full export flow works end-to-end — click Render, see progress, download MP4, play it back

### Phase 8: Multi-Clip Export + Polish
- Extend `pipeline-controller.ts` for sequential clip processing with `cumulativeTimestampOffsetUs`
- Handle clips with different resolutions (scale to first clip's dimensions)
- Build JSON project export/import functionality
- Add error handling for: invalid files, unsupported codecs, WebM rejection with clear message
- Add loading states and empty states throughout
- Add keyboard shortcuts: Space (play/pause), Left/Right arrows (seek ±5s)
- Final visual polish: consistent spacing, smooth hover transitions, proper focus states
- **Verify**: Run through the full manual testing checklist at the bottom of the architecture doc

---

## Critical Rules

1. **Read `ARCHITECTURE.md` fully before writing any code.** Every question you might have is answered there.

2. **Follow the file structure exactly.** Every file path is specified in the Project Structure section. Do not rename, reorganize, or add unnecessary files.

3. **Dark theme only.** The entire UI uses the shadcn dark theme (background `#09090b`, surface `#18181b`, border `#27272a`). No light mode.

4. **Zero network calls.** No CDN imports, no analytics, no external API calls. The font is bundled via `@fontsource/inter`. Everything is local.

5. **Memory discipline in the export pipeline.** Close every `VideoFrame` and `AudioData` immediately after use. Follow the backpressure strategy exactly. This is the difference between the app working on a 5-second clip and working on a 1-hour video.

6. **Preview and export use different rendering paths.** Preview = HTML `<video>` + CSS/framer-motion sidebar overlay. Export = OffscreenCanvas compositing + WebCodecs encoding in a Web Worker. Both use the same style constants and easing function so they look identical.

7. **After each phase, verify it works before moving to the next.** Each phase has a verification step. Do not proceed if the current phase is broken.

8. **Keep the code clean and minimal.** No over-engineering, no unnecessary abstractions, no premature optimization. Write straightforward, readable TypeScript.

---

## Definition of Done

The application is complete when a user can:

1. Open the app in Chrome
2. Drop in a video file
3. Add 5–10 section titles with timestamps
4. Preview the video with animated sidebar in the browser
5. Click "Render" and download a polished MP4 with the sidebar composited
6. Close the tab, reopen it, and find their project exactly as they left it

All within 10 minutes, with zero technical knowledge required. The UI should feel professional, clean, and fast — like a well-made tool, not a prototype.
