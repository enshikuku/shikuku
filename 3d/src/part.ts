import type { Light, PerspectiveCamera, Scene, Vector3 } from 'three';

export type Frame = { t: number; time: number; dt: number; on: boolean };
/** A real HTML control that lies over something in the scene. */
export type Hot = { id: string; from: number; to: number; corners: () => Vector3[] };
/** One set of the world. It has its own time, in seconds. */
export type Part = {
  scene: Scene;
  camera: PerspectiveCamera;
  fit(aspect: number): void;
  /** Puts the camera where it is at this moment. */
  look(t: number): void;
  update(f: Frame): void;
  hot: Hot[];
  shadow?: Light;
  signalAt(t: number): Vector3 | null;
  /** Things the visitor can do here. Returns false when it is busy. */
  act: Record<string, () => unknown>;
  /** True while a device is still doing what the visitor asked. */
  busy?: () => boolean;
  /** The trip left this set: everything in it starts again next time. */
  leave?: () => void;
  /** How loud its machines hum, 0 to 1. */
  hum?: () => number;
  /** True when no words are still appearing. */
  quiet?: () => boolean;
};

