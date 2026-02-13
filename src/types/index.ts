/** A single video clip added by the user */
export interface VideoClip {
  id: string;
  fileName: string;
  fileSize: number;
  duration: number;
  width: number;
  height: number;
  order: number;
  thumbnailUrl: string;
}

/** A section/topic that appears in the sidebar */
export interface Section {
  id: string;
  title: string;
  subtitle: string;
  startTime: number;
}

/** Complete project state */
export interface Project {
  id: string;
  name: string;
  clips: VideoClip[];
  sections: Section[];
  createdAt: number;
  updatedAt: number;
}
