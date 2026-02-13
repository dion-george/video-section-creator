# Technical Architecture — Video Section Creator

## Context

Build a fully client-side, browser-based tool that composites a main video with an animated topic sidebar (YC podcast style) and exports as MP4. No backend. No cloud. Everything runs locally in the browser. Target: Chromium-based browsers (Chrome, Edge, Arc).

**Project location:** `~/workspace/video-section-creator`

---

## Tech Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Framework | React 18 + TypeScript | Complex interactive UI with rich state |
| Build | Vite 6 | Fast dev server, native ESM, worker bundling |
| Styling | Tailwind CSS 4 | Utility-first, dark theme support |
| Components | shadcn/ui (Radix + Tailwind) | Clean, minimal, accessible |
| State | Zustand | Lightweight, no boilerplate, middleware for persistence |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable | Best React DnD library, accessible |
| Icons | lucide-react | Clean, consistent icon set |
| Video Demux | mp4box.js | Parse MP4/MOV containers, extract tracks |
| Video Encode | WebCodecs API (native) | H.264 encode/decode, no WASM needed |
| MP4 Mux | mp4-muxer | Lightweight MP4 muxer designed for WebCodecs |
| Persistence | idb-keyval (IndexedDB) | Simple key-value store for video blobs |
| Font | @fontsource/inter | Bundled font (no CDN/network calls) |
| Animations | framer-motion | Smooth sidebar animations in preview |

---

## Package Dependencies

```json
{
  "dependencies": {
    "react": "^18.3",
    "react-dom": "^18.3",
    "zustand": "^5",
    "@dnd-kit/core": "^6",
    "@dnd-kit/sortable": "^10",
    "@dnd-kit/utilities": "^3",
    "mp4box": "^0.5",
    "mp4-muxer": "^5",
    "idb-keyval": "^6",
    "lucide-react": "^0.460",
    "framer-motion": "^12",
    "@fontsource/inter": "^5",
    "clsx": "^2",
    "tailwind-merge": "^3",
    "class-variance-authority": "^0.7"
  },
  "devDependencies": {
    "typescript": "^5.7",
    "vite": "^6",
    "@vitejs/plugin-react": "^4",
    "tailwindcss": "^4",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "autoprefixer": "^10",
    "postcss": "^8"
  }
}
```

### shadcn/ui components to install

```
button input dialog slider progress card separator scroll-area
dropdown-menu tooltip badge label textarea popover alert
```

---

## Project Structure

```
~/workspace/video-section-creator/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx                          # React entry point
│   ├── App.tsx                           # Root component, layout shell
│   ├── index.css                         # Tailwind imports, global styles
│   │
│   ├── types/
│   │   └── index.ts                      # All shared TypeScript types
│   │
│   ├── constants/
│   │   └── sidebar.ts                    # YC sidebar style constants
│   │
│   ├── stores/
│   │   └── project-store.ts              # Zustand store (project state)
│   │
│   ├── components/
│   │   ├── ui/                           # shadcn/ui components (auto-generated)
│   │   │
│   │   ├── layout/
│   │   │   ├── Header.tsx                # Top bar: project name, export button
│   │   │   └── EmptyState.tsx            # Landing state when no videos added
│   │   │
│   │   ├── video/
│   │   │   ├── VideoUploader.tsx          # Drag-drop + file picker for video upload
│   │   │   ├── VideoClipList.tsx          # Horizontal strip of video clips (reorderable)
│   │   │   └── VideoClipCard.tsx          # Individual clip thumbnail card
│   │   │
│   │   ├── sections/
│   │   │   ├── SectionPanel.tsx           # Right panel: section list + add button
│   │   │   ├── SectionItem.tsx            # Single section row (editable)
│   │   │   └── SectionForm.tsx            # Add/edit section dialog
│   │   │
│   │   ├── preview/
│   │   │   ├── PreviewPlayer.tsx          # Composite preview: video + sidebar overlay
│   │   │   ├── PlaybackControls.tsx       # Play/pause, seek slider, time display
│   │   │   └── SidebarOverlay.tsx         # HTML/CSS animated sidebar for preview
│   │   │
│   │   └── export/
│   │       ├── ExportDialog.tsx           # Export modal with settings + progress
│   │       └── RenderProgress.tsx         # Progress bar with ETA
│   │
│   ├── hooks/
│   │   ├── use-video-playback.ts          # Multi-clip playlist playback logic
│   │   ├── use-sidebar-animation.ts       # Track active section from currentTime
│   │   ├── use-project-persistence.ts     # Auto-save to IndexedDB/localStorage
│   │   └── use-export.ts                  # Main-thread export API wrapper
│   │
│   ├── lib/
│   │   ├── persistence/
│   │   │   ├── indexed-db.ts              # IndexedDB operations (video blob storage)
│   │   │   ├── local-storage.ts           # localStorage operations (project config)
│   │   │   └── import-export.ts           # JSON project export/import
│   │   │
│   │   ├── utils/
│   │   │   ├── time.ts                    # Time formatting (seconds ↔ mm:ss)
│   │   │   ├── cn.ts                      # clsx + tailwind-merge utility
│   │   │   ├── easing.ts                  # easeOutCubic for sidebar animation
│   │   │   └── video-thumbnail.ts         # Extract first frame as thumbnail
│   │   │
│   │   └── rendering/
│   │       ├── render-api.ts              # Main thread: worker management + callbacks
│   │       ├── render-worker.ts           # Web Worker entry point
│   │       ├── pipeline-controller.ts     # Orchestrates decode→composite→encode with backpressure
│   │       ├── demuxer.ts                 # mp4box.js wrapper for MP4/MOV demuxing
│   │       ├── video-decoder.ts           # VideoDecoder wrapper with frame queue
│   │       ├── frame-compositor.ts        # OffscreenCanvas compositing (video + sidebar)
│   │       ├── video-encoder.ts           # VideoEncoder wrapper (H.264)
│   │       ├── audio-pipeline.ts          # AudioDecoder → AudioEncoder (AAC)
│   │       ├── output-muxer.ts            # mp4-muxer wrapper
│   │       └── types.ts                   # Rendering-specific types (worker messages)
│   │
│   └── mp4box.d.ts                        # Type declarations for mp4box.js
```

---

## Data Models

```typescript
// src/types/index.ts

/** A single video clip added by the user */
interface VideoClip {
  id: string;                    // crypto.randomUUID()
  fileName: string;              // original file name
  fileSize: number;              // bytes
  duration: number;              // seconds
  width: number;                 // pixels
  height: number;                // pixels
  order: number;                 // position in clip sequence
  thumbnailUrl: string;          // blob URL of first-frame thumbnail
  blobKey: string;               // key in IndexedDB for the video blob
}

/** A section/topic that appears in the sidebar */
interface Section {
  id: string;                    // crypto.randomUUID()
  title: string;                 // required, e.g. "Liking Your Users"
  subtitle: string;              // optional, e.g. "Why empathy matters"
  startTime: number;             // seconds (when this section activates)
}

/** Complete project state */
interface Project {
  id: string;
  name: string;
  clips: VideoClip[];            // ordered by clip.order
  sections: Section[];           // ordered by section.startTime
  createdAt: number;             // Unix timestamp
  updatedAt: number;
}
```

---

## State Management (Zustand)

```typescript
// src/stores/project-store.ts

interface ProjectStore {
  // State
  project: Project;
  clipFiles: Map<string, File>;   // clipId → File object (in-memory, not persisted)

  // Clip actions
  addClip: (file: File) => Promise<void>;
  removeClip: (clipId: string) => void;
  reorderClips: (fromIndex: number, toIndex: number) => void;

  // Section actions
  addSection: (title: string, subtitle: string, startTime: number) => void;
  updateSection: (sectionId: string, updates: Partial<Section>) => void;
  removeSection: (sectionId: string) => void;
  reorderSections: () => void;   // auto-sort by startTime

  // Project actions
  setProjectName: (name: string) => void;
  resetProject: () => void;
  loadProject: () => Promise<void>;   // from IndexedDB/localStorage
  exportProjectConfig: () => string;  // JSON string
  importProjectConfig: (json: string) => Promise<void>;

  // Computed
  totalDuration: () => number;   // sum of all clip durations
}
```

**Persistence middleware:** Use Zustand's `subscribeWithSelector` to auto-save project metadata (sections, clip metadata, project name) to `localStorage` on every change. Video blobs are stored separately in IndexedDB via `idb-keyval`.

**Key:** `video-section-creator-project` in localStorage, `video-blobs-{clipId}` in IndexedDB.

---

## UI Layout

```
┌──────────────────────────────────────────────────────────────────┐
│  Header                                                          │
│  [Project Name (editable)]              [Import] [Export] [Render]│
├──────────────────────────────────────┬───────────────────────────┤
│                                      │                           │
│  Preview Player                      │  Section Panel            │
│  ┌──────────────────┬──────────┐     │  ┌───────────────────────┐│
│  │                  │ Sidebar  │     │  │ + Add Section         ││
│  │  <video>         │ Preview  │     │  ├───────────────────────┤│
│  │                  │ (HTML)   │     │  │ ☰ Introduction  00:00 ││
│  │                  │          │     │  │ ☰ Building MVP  01:30 ││
│  └──────────────────┴──────────┘     │  │ ☰ Growth        04:00 ││
│  ┌──────────────────────────────┐    │  │ ☰ Q&A           08:30 ││
│  │ ▶  ──●──────── 02:30/10:00  │    │  └───────────────────────┘│
│  └──────────────────────────────┘    │                           │
├──────────────────────────────────────┴───────────────────────────┤
│  Video Clips                                          [+ Add]    │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                         │
│  │ intro.mp4│ │ main.mp4 │ │ outro.mp4│  ← drag to reorder      │
│  │ 0:30     │ │ 12:00    │ │ 0:45     │                         │
│  └──────────┘ └──────────┘ └──────────┘                         │
└──────────────────────────────────────────────────────────────────┘
```

**Theme:** Dark mode (default shadcn dark theme). Background `#09090b`, surface `#18181b`, border `#27272a`. This matches professional video editing tools.

**Responsive behavior:** Not required (desktop-only per BRD). Minimum width: 1024px.

---

## Component Specifications

### 1. VideoUploader (`src/components/video/VideoUploader.tsx`)

- Renders a drag-and-drop zone when no clips exist (the EmptyState)
- Also renders a file picker button in the clips strip for adding more clips
- Accepts: `.mp4, .mov, .webm` via `accept` attribute
- On file drop/select:
  1. Validate file type (check MIME type and extension)
  2. Create a `<video>` element off-screen to read `duration`, `videoWidth`, `videoHeight`
  3. Extract first-frame thumbnail via canvas capture (`video.currentTime = 0.1`, then `canvas.toDataURL()`)
  4. Store file blob in IndexedDB via `idb-keyval.set(clipId, file)`
  5. Add clip metadata to Zustand store

### 2. VideoClipList (`src/components/video/VideoClipList.tsx`)

- Horizontal scrollable strip of `VideoClipCard` components
- Uses `@dnd-kit/sortable` for drag-to-reorder
- Each card shows: thumbnail, filename (truncated), duration
- Hover reveals a delete (X) button
- "+" button at the end opens file picker

### 3. SectionPanel (`src/components/sections/SectionPanel.tsx`)

- Vertical list of `SectionItem` components
- "Add Section" button at top opens `SectionForm` dialog
- Uses `@dnd-kit/sortable` for manual reorder (though sections auto-sort by startTime)
- Empty state: prompt text "Add your first section"

### 4. SectionItem (`src/components/sections/SectionItem.tsx`)

- Displays: drag handle, title, subtitle (if any), formatted start time (mm:ss)
- Click to edit inline OR open edit dialog
- Hover reveals edit (pencil) and delete (trash) icons
- Active section (based on current preview time) gets a subtle highlight

### 5. SectionForm (`src/components/sections/SectionForm.tsx`)

- shadcn Dialog with fields:
  - Title (Input, required)
  - Subtitle (Input, optional)
  - Start Time (Input, accepts `mm:ss` or raw seconds, with validation)
- Used for both "Add" and "Edit" modes

### 6. PreviewPlayer (`src/components/preview/PreviewPlayer.tsx`)

- Container with correct aspect ratio (video width + sidebar width : video height)
- Contains: `<video>` element (left 75%) + `SidebarOverlay` (right 25%)
- Manages video element ref, passed to `useVideoPlayback` hook
- Includes `PlaybackControls` below

### 7. SidebarOverlay (`src/components/preview/SidebarOverlay.tsx`)

- Pure HTML/CSS rendering of the sidebar (NOT canvas — canvas is only for export)
- Dark semi-transparent background (`rgba(20, 20, 20, 0.95)`)
- Lists all section titles vertically, evenly spaced
- Animated highlight: white rounded rectangle behind active section
  - Uses `framer-motion`'s `motion.div` with `layout` animation for smooth sliding
  - `transition: { type: "tween", ease: [0.33, 1, 0.68, 1], duration: 0.4 }` (ease-out cubic)
- Active title: `text-white font-semibold`
- Inactive titles: `text-white/40`
- Subtitle: smaller text below title, `text-white/70` when active
- Font: Inter, sizes proportional to container height

### 8. PlaybackControls (`src/components/preview/PlaybackControls.tsx`)

- Play/Pause toggle button (lucide `Play` / `Pause` icons)
- Seek slider (shadcn Slider, range 0 to totalDuration)
- Current time display: `mm:ss / mm:ss`
- Updates via `requestAnimationFrame` loop synced to `video.currentTime`

### 9. ExportDialog (`src/components/export/ExportDialog.tsx`)

- shadcn Dialog triggered by "Render" button in header
- Shows: output resolution (auto-calculated, read-only), estimated file size
- "Start Export" button begins rendering
- During render: shows `RenderProgress` component
- On complete: "Download MP4" button triggers blob download
- Cancel button available during render

### 10. RenderProgress (`src/components/export/RenderProgress.tsx`)

- shadcn Progress bar (0-100%)
- Text: "Rendering... 45% — Estimated 2:30 remaining"
- Shows current phase: "Processing clip 1 of 3" or "Finalizing..."

---

## Hooks

### `useVideoPlayback` (`src/hooks/use-video-playback.ts`)

Manages multi-clip sequential playback:

```
Input: clipFiles Map, clips array (ordered), videoRef
Output: { isPlaying, currentTime, totalDuration, play, pause, seek }
```

- Maintains a "global time" (0 to sum of all clip durations)
- Maps global time → which clip + local time within that clip
- When one clip ends, loads next clip's blob URL into `<video>` and continues
- `seek(globalTime)` → calculate target clip + local offset, set `video.src` if needed, set `video.currentTime`
- Uses `requestAnimationFrame` to emit `currentTime` updates (for sidebar sync)

### `useActiveSectionIndex` (`src/hooks/use-sidebar-animation.ts`)

```
Input: sections array, currentTime (number)
Output: activeIndex (number)
```

- Binary search on sections by startTime to find active section
- Last section stays active until video ends
- Returns -1 if currentTime is before first section's startTime

### `useProjectPersistence` (`src/hooks/use-project-persistence.ts`)

- On mount: load project from localStorage + video blobs from IndexedDB
- On store change: debounced auto-save to localStorage (300ms)
- Video blobs saved to IndexedDB immediately on upload
- Provides: `exportToJson()`, `importFromJson(json)` functions

### `useExport` (`src/hooks/use-export.ts`)

```
Input: project, clipFiles
Output: { startExport, cancelExport, progress, isRendering, resultBlob, error }
```

- Creates Web Worker via `new Worker(new URL('../lib/rendering/render-worker.ts', import.meta.url), { type: 'module' })`
- Sends `start` message with render config + file references
- Listens for `progress`, `complete`, `error` messages
- On complete: creates Blob from ArrayBuffer, stores as `resultBlob`
- On cancel: sends `cancel` message, terminates worker

---

## YC Sidebar Style Constants

```typescript
// src/constants/sidebar.ts

export const SIDEBAR_STYLE = {
  /** Sidebar width as fraction of total output width */
  widthRatio: 0.25,

  /** Background color of sidebar strip */
  backgroundColor: 'rgba(17, 17, 17, 0.95)',

  /** Highlight box styles */
  highlight: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 8,          // px
    paddingX: 16,             // px (scaled to output resolution)
    paddingY: 8,
  },

  /** Typography */
  title: {
    fontFamily: 'Inter, sans-serif',
    fontWeight: 600,
    color: '#FFFFFF',
    inactiveColor: 'rgba(255, 255, 255, 0.35)',
    /** Font size as fraction of sidebar width */
    sizeRatio: 0.065,
  },

  subtitle: {
    fontWeight: 400,
    activeColor: 'rgba(255, 255, 255, 0.65)',
    inactiveColor: 'rgba(255, 255, 255, 0.2)',
    /** Font size as fraction of sidebar width */
    sizeRatio: 0.045,
  },

  /** Animation */
  transition: {
    durationSec: 0.4,
    easing: 'easeOutCubic',   // f(t) = 1 - (1-t)^3
  },

  /** Vertical layout */
  verticalPaddingRatio: 0.05,  // top/bottom padding as fraction of height
} as const;
```

---

## Rendering Pipeline (Export)

The export pipeline runs entirely in a **Web Worker** to avoid blocking the UI. It processes video frame-by-frame in a streaming fashion (decode → composite → encode) with backpressure to handle 1-hour videos without running out of memory.

### Architecture

```
┌─────────────┐    ┌─────────────┐    ┌───────────────────┐    ┌─────────────┐    ┌────────────┐
│  MP4Demuxer │───→│VideoDecoder │───→│ FrameCompositor   │───→│VideoEncoder │───→│ OutputMuxer│
│ (mp4box.js) │    │ (WebCodecs) │    │ (OffscreenCanvas) │    │ (WebCodecs) │    │(mp4-muxer) │
└─────────────┘    └─────────────┘    └───────────────────┘    └─────────────┘    └────────────┘
       │                                                                                 ↑
       │           ┌──────────────┐    ┌──────────────┐                                  │
       └──────────→│AudioDecoder  │───→│AudioEncoder  │──────────────────────────────────┘
                   │ (WebCodecs)  │    │ (AAC output) │
                   └──────────────┘    └──────────────┘
```

### Output Dimensions

The output frame is **wider** than the input to accommodate the sidebar without cropping:

```
outputWidth  = Math.ceil(inputVideoWidth / 0.75)   // rounded up to nearest even number
outputHeight = inputVideoHeight                      // same as input (rounded to even)
videoAreaWidth  = inputVideoWidth
sidebarWidth    = outputWidth - videoAreaWidth
```

Example: 1920x1080 input → 2560x1080 output (1920 video + 640 sidebar).

### Pipeline Flow (per clip)

1. **Demux** — `MP4Demuxer` reads the file in 512KB chunks via `File.slice()`, feeds to mp4box.js. On `onReady`, extract video/audio track configs including codec description bytes (avcC/hvcC box for video, esds for AAC audio). On `onSamples`, receive encoded sample batches.

2. **Decode Video** — Convert mp4box samples to `EncodedVideoChunk` objects (convert timestamps from timescale-relative to microseconds: `timestampUs = 1e6 * sample.cts / timescale`). Feed to `VideoDecoder`. Collect decoded `VideoFrame` objects in a bounded queue (max 3).

3. **Composite** — For each decoded frame: draw onto `OffscreenCanvas` at left 75%, render sidebar at right 25%. Sidebar rendering: dark background fill, calculate highlight position using `easeOutCubic` interpolation, draw section titles (active = white bold, inactive = dimmed), draw subtitle if present. Create new `VideoFrame` from canvas. **Close the decoded frame immediately.**

4. **Encode Video** — Feed composited `VideoFrame` to `VideoEncoder` (H.264 High Profile, `avc1.640028`). Force keyframe every 2 seconds. **Close the composited frame immediately.**

5. **Handle Audio** — Feed encoded audio samples from demuxer to `AudioDecoder` → `AudioEncoder` (AAC-LC, `mp4a.40.2`, 128kbps). Close `AudioData` objects immediately after encoding.

6. **Mux** — `VideoEncoder` and `AudioEncoder` output callbacks feed chunks directly to `mp4-muxer`. Use `ArrayBufferTarget` for videos under 20 min. For longer videos, use `FileSystemWritableFileStreamTarget` (requires `showSaveFilePicker` from main thread).

7. **Finalize** — Flush encoder, finalize muxer, transfer `ArrayBuffer` to main thread via `postMessage` with transferable, create `Blob`, trigger download.

### Backpressure Strategy

Pull-based: the encoder queue size throttles compositing, which throttles decoding, which throttles demuxing.

```
if pendingVideoSamples.length > 200  → demuxer.stop()
if videoDecoder.decodeQueueSize > 5  → demuxer.stop()
if videoEncoder.encodeQueueSize >= 5 → await (yield via setTimeout(1ms) loop)
When queues drain                    → demuxer.resume()
```

### Memory Budget (peak, excluding muxer output)

| Resource | Max items | Size each | Budget |
|----------|-----------|-----------|--------|
| Pending encoded samples | 200 | ~50KB | ~10MB |
| Decoded VideoFrames | 3 | ~8MB (1080p RGBA) | ~24MB |
| Composited frame | 1 | ~11MB (2560x1080) | ~11MB |
| Encoder internal queue | 5 | GPU-managed | ~0 CPU |
| **Total** | | | **~45MB** |

### Multiple Clips

Process clips **sequentially**. Maintain a `cumulativeTimestampOffsetUs` that starts at 0 and increases by each clip's duration. Apply this offset to both video and audio timestamps. The `VideoEncoder` and muxer are initialized once and shared across all clips. Each clip creates its own `MP4Demuxer`, `VideoDecoder`, and `AudioPipeline` instances, which are disposed after that clip is processed.

### Worker Communication Protocol

```typescript
// Main → Worker
{ type: 'start', config: RenderConfig }
{ type: 'cancel' }

// Worker → Main
{ type: 'progress', phase, percent, framesProcessed, totalFramesEstimate, elapsedMs }
{ type: 'complete', buffer: ArrayBuffer }   // buffer is Transferable
{ type: 'error', stage: string, message: string }
```

### Font Loading in Worker

Use the `FontFace` API to load Inter font from the bundled `@fontsource/inter` package:

```typescript
const font = new FontFace('Inter', 'url(/path/to/inter-latin-600-normal.woff2)', { weight: '600' });
await font.load();
(self as any).fonts.add(font);
```

The Vite build will produce a hashed URL for the font file. Import the font URL using `import interFontUrl from '@fontsource/inter/files/inter-latin-600-normal.woff2'` and pass it to the worker via the start message.

### Key mp4box.js API Notes

- `appendBuffer(buf)` requires `(buf as any).fileStart = byteOffset` to be set
- `onReady(info)` fires when moov box is parsed; `info.videoTracks[0]` and `info.audioTracks[0]`
- `setExtractionOptions(trackId, user, { nbSamples: 50 })` controls batch size
- `onSamples(trackId, user, samples)` delivers encoded sample batches
- Codec description: navigate `file.getTrackById(id).mdia.minf.stbl.stsd.entries[0].avcC` (or `.hvcC`, `.vpcC`, `.av1C`), serialize with `MP4Box.DataStream`, skip 8-byte box header
- `start()` / `stop()` control sample extraction (for backpressure)

### Input Format Handling

- **MP4/MOV**: Handled by mp4box.js (both use ISO BMFF container)
- **WebM**: NOT supported by mp4box.js. For initial release, reject WebM files with a clear error message ("Please convert to MP4 first"). Add WebM support later via `web-demuxer` library.

---

## Preview System

The preview system is **completely separate** from the export pipeline. It uses native HTML elements for performance:

- **Video**: Standard `<video>` element with blob URL. Native hardware-accelerated playback.
- **Sidebar**: HTML/CSS overlay using `framer-motion` for smooth highlight animation.
- **Sync**: `requestAnimationFrame` loop reads `video.currentTime`, updates global time, determines active section, and triggers sidebar animation.

The preview looks identical to the final export because both use the same sidebar style constants, same layout ratios (75/25), and same easing function.

### Multi-Clip Preview Playback

The `useVideoPlayback` hook manages a playlist:

1. Compute `clipBoundaries[]` — cumulative start times: `[0, clip1.duration, clip1.duration + clip2.duration, ...]`
2. On `play()`: start playing current clip's `<video>`
3. On `video.ended` event: load next clip, continue
4. On `seek(globalTime)`: find which clip contains that time, calculate local offset, switch `video.src` if needed, set `video.currentTime`
5. `requestAnimationFrame` loop: read `video.currentTime` + clip offset → update `globalCurrentTime` state

---

## Persistence Layer

### Video Blobs (IndexedDB via idb-keyval)

```typescript
import { get, set, del } from 'idb-keyval';

// Store video file
await set(`video-blob-${clip.id}`, file);

// Retrieve video file
const file = await get(`video-blob-${clip.id}`);

// Delete video file
await del(`video-blob-${clip.id}`);
```

### Project Config (localStorage)

```typescript
const PROJECT_KEY = 'vsc-project';

// Save (called by Zustand middleware on state change, debounced 300ms)
localStorage.setItem(PROJECT_KEY, JSON.stringify({
  id: project.id,
  name: project.name,
  clips: project.clips,        // metadata only, not File objects
  sections: project.sections,
  createdAt: project.createdAt,
  updatedAt: Date.now(),
}));

// Load (called on app startup)
const saved = JSON.parse(localStorage.getItem(PROJECT_KEY) || 'null');
```

### JSON Export/Import

Export: serialize project config (same as localStorage format) as a pretty-printed JSON file, trigger download via `<a>` blob URL.

Import: parse JSON, validate schema, store in Zustand + localStorage. Video files are NOT included in JSON export (too large). After import, user must re-add video files. Show a clear message about this.

---

## Implementation Phases

Execute in this order. Each phase builds on the previous.

### Phase 1: Project Scaffolding

1. `npm create vite@latest video-section-creator -- --template react-ts`
2. Install all dependencies listed above
3. Configure Tailwind CSS 4 with dark theme as default
4. Initialize shadcn/ui (`npx shadcn@latest init`) — set dark theme, zinc color palette
5. Add shadcn components: button, input, dialog, slider, progress, card, scroll-area, separator, dropdown-menu, tooltip, label, textarea, popover, badge, alert
6. Import `@fontsource/inter` in `main.tsx`
7. Set up basic `App.tsx` layout shell with the 3-zone grid (preview | sections | clips)
8. Create all type definitions in `src/types/index.ts`
9. Create sidebar constants in `src/constants/sidebar.ts`

### Phase 2: State Management + Persistence

1. Implement Zustand store (`project-store.ts`) with all actions
2. Implement IndexedDB helpers (`indexed-db.ts`)
3. Implement localStorage helpers (`local-storage.ts`)
4. Implement `useProjectPersistence` hook with auto-save
5. Test: data survives page reload

### Phase 3: Video Upload + Clip Management

1. Build `VideoUploader` (drag-drop zone + file picker)
2. Build `VideoClipCard` (thumbnail, name, duration)
3. Build `VideoClipList` with `@dnd-kit/sortable` reordering
4. Implement thumbnail extraction utility
5. Wire to Zustand store + IndexedDB persistence
6. Test: upload videos, reorder clips, delete clips, data persists

### Phase 4: Section Management

1. Build `SectionForm` dialog (add/edit)
2. Build `SectionItem` (display + inline actions)
3. Build `SectionPanel` with add button and sortable list
4. Implement time input parsing (`"1:30"` → `90`, `"90"` → `90`)
5. Auto-sort sections by startTime on any change
6. Wire to Zustand store
7. Test: add/edit/delete/reorder sections

### Phase 5: Preview System

1. Build `PreviewPlayer` container with correct aspect ratio
2. Implement `useVideoPlayback` hook (single clip first, then multi-clip)
3. Build `PlaybackControls` (play/pause, seek slider, time display)
4. Build `SidebarOverlay` with framer-motion animated highlight
5. Implement `useActiveSectionIndex` hook
6. Wire sidebar animation to video currentTime via rAF loop
7. Test: play video with sidebar, sections highlight correctly, seek works

### Phase 6: Export Pipeline

1. Create `src/lib/rendering/types.ts` — all rendering types and worker message interfaces
2. Implement `demuxer.ts` — mp4box.js wrapper with chunked reading, codec description extraction
3. Implement `video-decoder.ts` — VideoDecoder wrapper with frame queue and backpressure
4. Implement `frame-compositor.ts` — OffscreenCanvas compositing (video + sidebar)
5. Implement `video-encoder.ts` — VideoEncoder wrapper (H.264)
6. Implement `audio-pipeline.ts` — AudioDecoder → AudioEncoder
7. Implement `output-muxer.ts` — mp4-muxer wrapper
8. Implement `pipeline-controller.ts` — full pipeline orchestration with backpressure
9. Implement `render-worker.ts` — Web Worker entry point
10. Implement `render-api.ts` — main thread wrapper
11. Configure `vite.config.ts` for worker bundling (`worker: { format: 'es' }`)
12. Test: export a 30-second single clip with sections

### Phase 7: Export UI

1. Build `RenderProgress` component
2. Build `ExportDialog` with start/cancel/download
3. Implement `useExport` hook connecting UI to worker
4. Add download trigger (`URL.createObjectURL(blob)` + `<a>` click)
5. Test: full export flow, progress updates, download works

### Phase 8: Multi-Clip Export + Polish

1. Extend pipeline-controller for sequential clip processing with timestamp offsets
2. Handle clips with different resolutions (scale to first clip's dimensions)
3. Implement JSON project export/import
4. Add error handling: invalid files, unsupported codecs, WebM rejection message
5. Add loading states, empty states, edge case handling
6. Add keyboard shortcuts: Space (play/pause), Left/Right (seek ±5s)
7. Final visual polish: spacing, transitions, hover states

---

## Edge Cases to Handle

| Case | Handling |
|------|----------|
| No video uploaded | Show drag-drop empty state |
| No sections defined | Render video without sidebar (or show "Add sections" prompt) |
| Section startTime > video duration | Allow it but dim in UI, never activates |
| Two sections with same startTime | Allow but sort is stable, warn user |
| Very long section titles | Truncate with ellipsis in sidebar, use `ctx.fillText` maxWidth |
| 20+ sections | Auto-scale font size: `fontSize = min(defaultSize, sidebarHeight / (sectionCount * 2.5))` |
| Clips with different resolutions | Scale to first clip's dimensions using canvas drawImage |
| Video with no audio track | Skip audio pipeline entirely, mux video-only MP4 |
| WebM input | Reject with clear error: "WebM not yet supported. Please convert to MP4." |
| Very large file (>4GB) | Warn user; IndexedDB may struggle. Recommend shorter clips. |
| Browser tab closed during export | Worker terminates; no cleanup needed. Progress lost. |
| Export cancelled | Send 'cancel' message to worker, terminate worker, dispose resources |

---

## Verification Plan

### Manual Testing Checklist

1. **Upload**: Drop an MP4 file → appears in clip strip with thumbnail and duration
2. **Multiple clips**: Add 3 clips → reorder via drag-drop → order persists after refresh
3. **Sections**: Add 5 sections with different timestamps → appear sorted in panel
4. **Preview**: Play video → sidebar shows, highlight slides to correct section at each timestamp
5. **Seek**: Drag seek slider → video and sidebar both jump to correct position
6. **Export**: Click Render → progress bar advances → MP4 downloads
7. **Export verify**: Open exported MP4 → video plays with sidebar composited, audio intact
8. **Persistence**: Add clips + sections → close tab → reopen → everything restored
9. **JSON export/import**: Export config → reset project → import config → sections restored
10. **Edge**: Upload video with no audio → export succeeds (video-only MP4)
11. **Edge**: Add 15 sections → font auto-scales to fit in sidebar
12. **Edge**: Upload a MOV file → works correctly
13. **Performance**: Upload a 30-minute video → export completes without crashing, memory stays under 500MB

### Automated Testing (optional, if time permits)

- Unit tests for: time formatting utils, easing functions, output dimension calculation, section sort logic
- Integration test for Zustand store: add/remove/reorder clips and sections
