const FRAMES = 240; // Keep FRAMES and FPS in step with scripts/bake-desk.mjs.
const FPS = 30;

/**
 * The planning desk, pre-rendered from the 3D scene in ./desk and scrubbed by the scroll:
 * drawing it live ran at about 30 fps on integrated graphics.
 */
export async function createDeskVideo(video: HTMLVideoElement) {
  // shortcut: picked once per visit; a rotated phone crops its clip until the next load.
  const aspect = innerWidth / innerHeight;
  const clip = aspect > 1.3 ? "wide" : aspect > 0.75 ? "square" : "tall";
  const response = await fetch(`/landing/desk/${clip}.mp4`);
  if (!response.ok) throw new Error(`Desk clip: ${response.status}`);
  // Wholly in memory, so a seek never waits for the network.
  const url = URL.createObjectURL(await response.blob());
  let frame = 0;
  let shown = -1;

  // One seek at a time, always to the newest position: queued seeks are what makes scrubbing stutter.
  function seek() {
    if (video.seeking || shown === frame) return;
    shown = frame;
    video.currentTime = (frame + 0.5) / FPS;
  }
  function dispose() {
    video.removeEventListener("seeked", seek);
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }

  try {
    await new Promise((resolve, reject) => {
      video.addEventListener("loadeddata", resolve, { once: true });
      video.addEventListener("error", reject, { once: true });
      video.src = url;
      video.load();
    });
  } catch (error) {
    dispose();
    throw error;
  }
  // iOS paints seeks only once the video has played.
  await video.play().catch(() => {});
  video.pause();
  video.addEventListener("seeked", seek);
  return {
    draw(p: number) {
      frame = Math.round(Math.min(1, Math.max(0, p)) * (FRAMES - 1));
      seek();
    },
    dispose,
  };
}
