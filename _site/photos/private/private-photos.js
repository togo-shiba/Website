
const API_URL = "https://private-api.gavin-lee.com";

const gallery = document.getElementById("private-gallery-grid");
const status = document.getElementById("private-gallery-status");

const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm", ".m4v"];

function isVideo(key) {
  const lowerKey = key.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lowerKey.endsWith(ext));
}

// Observe media cards and load them only when they're near the viewport.
const mediaObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      observer.unobserve(entry.target);
      loadMedia(entry.target);
    });
  },
  {
    rootMargin: "500px",
  }
);

async function loadMedia(card) {
  const key = card.dataset.key;
  const videoFile = card.dataset.type === "video";

  const mediaURL = new URL(`${API_URL}/photo`);
  mediaURL.searchParams.set("key", key);

  try {
    if (videoFile) {
      const video = document.createElement("video");

      video.className = "private-video";
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.crossOrigin = "use-credentials";
      video.src = mediaURL.toString();

      video.addEventListener("loadedmetadata", () => {
        card.classList.remove("media-loading");
      });

      video.addEventListener("error", () => {
        card.classList.remove("media-loading");
        card.classList.add("media-error");
      });

      card.replaceChildren(video);
      return;
    }

    const response = await fetch(mediaURL, {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`Photo request failed (${response.status})`);
    }

    const blob = await response.blob();
    const image = document.createElement("img");

    image.className = "private-photo";
    image.alt = "";
    image.decoding = "async";

    image.src = URL.createObjectURL(blob);

    image.addEventListener("load", () => {
      card.classList.remove("media-loading");
    });

    image.addEventListener("error", () => {
      card.classList.remove("media-loading");
      card.classList.add("media-error");
    });

    card.replaceChildren(image);

  } catch (error) {
    console.error("Could not load private media:", error);

    card.classList.remove("media-loading");
    card.classList.add("media-error");
  }
}

async function loadPrivateGallery() {
  try {
    status.textContent = "Loading your collection...";

    const response = await fetch(`${API_URL}/photos`, {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`Gallery request failed (${response.status})`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error("Could not retrieve your collection.");
    }

    const files = data.files.filter(
      (file) => file.key && !file.key.endsWith("/")
    );

    gallery.innerHTML = "";

    if (files.length === 0) {
      status.textContent = "No memories found yet.";
      return;
    }

    status.textContent = `${files.length} memories`;

    files.forEach((file) => {
      const card = document.createElement("div");

      card.className = "private-photo-card media-loading";
      card.dataset.key = file.key;
      card.dataset.type = isVideo(file.key) ? "video" : "image";

      // Empty placeholder: no filenames are displayed.
      const placeholder = document.createElement("div");
      placeholder.className = "private-media-placeholder";
      placeholder.setAttribute("aria-hidden", "true");

      card.appendChild(placeholder);
      gallery.appendChild(card);

      mediaObserver.observe(card);
    });

  } catch (error) {
    console.error("Private gallery error:", error);

    status.textContent =
      "Unable to load your collection. Please refresh or sign in again.";
  }
}

loadPrivateGallery();
