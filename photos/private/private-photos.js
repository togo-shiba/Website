
const API_URL = "https://private-api.gavin-lee.com";

const gallery = document.getElementById("private-gallery-grid");
const status = document.getElementById("private-gallery-status");

const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm", ".m4v"];

let mediaItems = [];
let currentIndex = 0;

// =========================================
// LIGHTBOX
// =========================================

const lightbox = document.createElement("div");
lightbox.className = "private-lightbox";

lightbox.innerHTML = `
  <button class="private-lightbox-close" aria-label="Close">&times;</button>
  <button class="private-lightbox-prev" aria-label="Previous">&#10094;</button>
  <div class="private-lightbox-content"></div>
  <button class="private-lightbox-next" aria-label="Next">&#10095;</button>
  <div class="private-lightbox-counter"></div>
`;

document.body.appendChild(lightbox);

const lightboxContent = lightbox.querySelector(".private-lightbox-content");
const counter = lightbox.querySelector(".private-lightbox-counter");

function isVideo(key) {
  const lowerKey = key.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lowerKey.endsWith(ext));
}

function getMediaURL(key) {
  const url = new URL(`${API_URL}/photo`);
  url.searchParams.set("key", key);
  return url.toString();
}

// =========================================
// SHOW MEDIA IN LIGHTBOX
// =========================================

function showMedia(index) {
  if (!mediaItems.length) return;

  currentIndex = (index + mediaItems.length) % mediaItems.length;

  const item = mediaItems[currentIndex];

  lightboxContent.replaceChildren();

  if (item.type === "video") {
    const video = document.createElement("video");
    video.src = getMediaURL(item.key);
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.crossOrigin = "use-credentials";

    lightboxContent.appendChild(video);

  } else if (item.url) {
    const image = document.createElement("img");
    image.src = item.url;
    image.alt = "";

    lightboxContent.appendChild(image);

  } else {
    return;
  }

  counter.textContent = `${currentIndex + 1} / ${mediaItems.length}`;

  lightbox.classList.add("active");
  document.body.classList.add("lightbox-open");
}

function closeLightbox() {
  lightbox.classList.remove("active");
  lightboxContent.replaceChildren();
  document.body.classList.remove("lightbox-open");
}

lightbox.querySelector(".private-lightbox-close")
  .addEventListener("click", closeLightbox);

lightbox.querySelector(".private-lightbox-prev")
  .addEventListener("click", () => showMedia(currentIndex - 1));

lightbox.querySelector(".private-lightbox-next")
  .addEventListener("click", () => showMedia(currentIndex + 1));

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (!lightbox.classList.contains("active")) return;

  if (event.key === "Escape") closeLightbox();
  if (event.key === "ArrowLeft") showMedia(currentIndex - 1);
  if (event.key === "ArrowRight") showMedia(currentIndex + 1);
});

// =========================================
// LAZY LOADING
// =========================================

const mediaObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      observer.unobserve(entry.target);
      loadMedia(entry.target);
    });
  },
  { rootMargin: "500px" }
);

// =========================================
// LOAD INDIVIDUAL MEDIA
// =========================================

async function loadMedia(card) {
  const key = card.dataset.key;
  const videoFile = card.dataset.type === "video";
  const mediaURL = getMediaURL(key);

  try {
    if (videoFile) {
      const video = document.createElement("video");

      video.className = "private-video";
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.crossOrigin = "use-credentials";
      video.src = mediaURL;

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
    const objectURL = URL.createObjectURL(blob);

    const image = document.createElement("img");

    image.className = "private-photo";
    image.alt = "";
    image.decoding = "async";

    image.addEventListener("load", () => {
      card.classList.remove("media-loading");
      image.classList.add("private-photo-loaded");
    });

    image.addEventListener("error", () => {
      card.classList.remove("media-loading");
      card.classList.add("media-error");
    });

    image.src = objectURL;

    // Clicking an image opens the lightbox.
    image.addEventListener("click", () => {
      const index = mediaItems.findIndex(
        (item) => item.key === key
      );

      if (index !== -1) showMedia(index);
    });

    const item = mediaItems.find((item) => item.key === key);
    if (item) item.url = objectURL;

    card.replaceChildren(image);

  } catch (error) {
    console.error("Could not load private media:", error);

    card.classList.remove("media-loading");
    card.classList.add("media-error");
  }
}

// =========================================
// LOAD PRIVATE GALLERY
// =========================================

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

    // Get files from API response.
    const files = data.files || [];

    // =========================================
    // SHUFFLE PHOTOS AND VIDEOS RANDOMLY
    // =========================================

    for (let i = files.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [files[i], files[j]] = [files[j], files[i]];
    }

    // Store shuffled media order for lightbox navigation.
    mediaItems = files.map((file) => ({
      key: file.key,
      type: isVideo(file.key) ? "video" : "image",
      url: null
    }));

    gallery.innerHTML = "";

    if (files.length === 0) {
      status.textContent = "No memories found yet.";
      return;
    }

    status.textContent = `${files.length} memories`;

    // Display photos and videos in shuffled order.
    files.forEach((file) => {
      const card = document.createElement("div");

      card.className = "private-photo-card media-loading";
      card.dataset.key = file.key;
      card.dataset.type = isVideo(file.key) ? "video" : "image";

      // Loading placeholder.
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
