type Scene = { draw(progress: number): void; dispose(): void };

/** Keep the still visible until the first frame succeeds. Warm up one chapter ahead. */
export function prepareScene(root: HTMLElement, selector: string, create: (video: HTMLVideoElement) => Promise<Scene>) {
  const video = root.querySelector<HTMLVideoElement>(selector)!;
  const stage = video.closest<HTMLElement>(".st")!;
  let scene: Scene | undefined,
    closed = false,
    progress = 0;

  function draw(p: number) {
    progress = p;
    if (!scene || closed) return;
    try {
      scene.draw(p);
      stage.toggleAttribute("data-rendered", true);
    } catch {
      dispose();
    }
  }

  const observer = new MutationObserver(warm);
  function warm() {
    if (closed || !stage.classList.contains("st-near")) return;
    observer.disconnect();
    create(video)
      .then((result) => {
        if (closed) result?.dispose();
        else if (result) {
          scene = result;
          draw(progress);
        }
      })
      .catch(dispose);
  }
  function dispose() {
    closed = true;
    observer.disconnect();
    stage.removeAttribute("data-rendered");
    video.removeEventListener("error", dispose);
    scene?.dispose();
    scene = undefined;
  }
  if (!document.documentElement.hasAttribute("data-lite")) {
    observer.observe(stage, { attributes: true, attributeFilter: ["class"] });
    video.addEventListener("error", dispose);
    warm();
  }
  return { draw, dispose };
}
