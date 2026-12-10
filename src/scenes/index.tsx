import type { ReadyChapter, Scene } from "../engine/chapter.ts";
import { Debrief } from "./Debrief.tsx";
import { Diagnose } from "./Diagnose.tsx";
import { FixAndTest } from "./FixAndTest.tsx";
import { Inspect } from "./Inspect.tsx";
import { Symptom } from "./Symptom.tsx";

export function SceneView(props: {
  chapter: ReadyChapter;
  scene: Scene;
  onNext: () => void;
}) {
  const { scene, ...rest } = props;
  switch (scene.beat) {
    case "symptom":
      return <Symptom scene={scene} {...rest} />;
    case "inspect":
      return <Inspect scene={scene} {...rest} />;
    case "diagnose":
      return <Diagnose scene={scene} {...rest} />;
    case "fix":
      return <FixAndTest scene={scene} {...rest} />;
    case "debrief":
      return <Debrief scene={scene} {...rest} />;
  }
}
