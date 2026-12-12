const maxSide = 512;

function frame(source: CanvasImageSource, width: number, height: number) {
  if (!width || !height) throw new Error("No readable picture in that file.");
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, maxSide / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Couldn’t read the image.");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", .72);
}

function mediaEvent(video: HTMLVideoElement, type: "loadeddata" | "seeked") {
  return new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => finish(false), 5000);
    const ready = () => finish(true);
    const failed = () => finish(false);
    function finish(ok: boolean) {
      clearTimeout(timeout);
      video.removeEventListener(type, ready);
      video.removeEventListener("error", failed);
      if (ok) resolve(); else reject(new Error("That clip couldn’t be read. Try an MP4 or a photo."));
    }
    video.addEventListener(type, ready);
    video.addEventListener("error", failed);
  });
}

export async function extractFrames(file: File) {
  if (!/^(?:image\/(?:jpeg|png|webp|gif|avif)|video\/(?:mp4|webm|quicktime))$/.test(file.type)) {
    throw new Error("Try a JPG, PNG, WebP, MP4 or WebM.");
  }
  if (file.size > 25 * 1024 * 1024) throw new Error("Keep each file under 25 MB.");
  if (file.type.startsWith("image/")) {
    const image = await createImageBitmap(file);
    try { return [frame(image, image.width, image.height)]; } finally { image.close(); }
  }
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.preload = "auto";
  try {
    const ready = mediaEvent(video, "loadeddata");
    video.src = url;
    await ready;
    if (!Number.isFinite(video.duration) || video.duration <= 0 || video.duration > 30) throw new Error("Pick a clip up to 30 seconds long.");
    const frames = [];
    for (const fraction of [.18, .50, .82]) {
      const seek = mediaEvent(video, "seeked");
      video.currentTime = video.duration * fraction;
      await seek;
      frames.push(frame(video, video.videoWidth, video.videoHeight));
    }
    return frames;
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
