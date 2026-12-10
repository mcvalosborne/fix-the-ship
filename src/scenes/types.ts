import type { ReadyChapter, Scene } from "../engine/chapter.ts";

export interface SceneProps<S extends Scene = Scene> {
  chapter: ReadyChapter;
  scene: S;
  onNext: () => void;
}
