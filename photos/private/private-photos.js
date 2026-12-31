
const API_URL = "https://private-api.gavin-lee.com";

const gallery = document.getElementById("private-gallery-grid");
const status = document.getElementById("private-gallery-status");

const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm", ".m4v", ".ogg"];

let mediaItems = [];
let currentIndex = 0;

// =========================================
// MEDIA HELPERS
// =========================================

function isVideo(key) {
  const lowerKey = key.toLowerCase();
  return VIDEO_EXTENSIONS.some(ext => lowerKey.endsWith(ext));
}

function getMediaURL(key) {
  const url = new URL(`${API_URL}/photo`);
  url.searchParams.set("key", key);
  return url.toString();
}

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

function showMedia(index) {
  if (!mediaItems.length) return;

  currentIndex = (index + mediaItems.length) % mediaItems.length;

  const item = mediaItems[currentIndex];
  const mediaURL = getMediaURL(item.key);

  lightboxContent.replaceChildren();

  if (item.type === "video") {
    const video = document.createElement("video");

    video.src = mediaURL;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");

    lightboxContent.appendChild(video);
  } else {
    const image = document.createElement("img");

    image.src = mediaURL;
    image.alt = "";

    lightboxContent.appendChild(image);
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

lightbox.addEventListener("click", event => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", event => {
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
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      observer.unobserve(entry.target);
      loadMedia(entry.target);
    });
  },
  {
    rootMargin: "500px"
  }
);

// =========================================
// LOAD INDIVIDUAL MEDIA
// =========================================

function loadMedia(card) {
  const key = card.dataset.key;
  const videoFile = card.dataset.type === "video";
  const mediaURL = getMediaURL(key);

  if (videoFile) {
    const video = document.createElement("video");

    video.className = "private-video";
    video.controls = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.preload = "metadata";
    video.src = mediaURL;

    video.addEventListener("loadedmetadata", () => {
      card.classList.remove("media-loading");
    });

    video.addEventListener("error", () => {
      console.error("Video failed to load:", key);
      card.classList.remove("media-loading");
      card.classList.add("media-error");
    });

    card.replaceChildren(video);
    return;
  }

  const image = new Image();

  image.className = "private-photo";
  image.alt = "";
  image.decoding = "async";

  image.onload = () => {
    card.replaceChildren(image);
    card.classList.remove("media-loading");
    card.classList.remove("media-error");
    image.classList.add("private-photo-loaded");
  };

  image.onerror = () => {
    console.error("Image failed to load:", key);
    card.classList.remove("media-loading");
    card.classList.add("media-error");
  };

  image.addEventListener("click", () => {
    const index = mediaItems.findIndex(item => item.key === key);

    if (index !== -1) {
      showMedia(index);
    }
  });

  image.src = mediaURL;
}

// =========================================
// LOAD PRIVATE GALLERY
// =========================================

async function loadPrivateGallery() {
  if (!gallery || !status) {
    console.error("Private gallery elements not found.");
    return;
  }

  try {
    status.textContent = "Loading your collection...";

    console.log("Starting private gallery request...");
    console.log("API URL:", API_URL);
    console.log("Website origin:", window.location.origin);

    const response = await fetch(`${API_URL}/photos`, {
      method: "GET",
      credentials: "include",
      cache: "no-store"
    });

    console.log("Gallery response status:", response.status);
    console.log("Gallery response type:", response.type);
    console.log("Gallery response URL:", response.url);

    if (!response.ok) {
      throw new Error(`Gallery request failed (${response.status})`);
    }

    const data = await response.json();

    console.log("Gallery API success:", data.success);
    console.log("Number of files:", data.files?.length);

    if (!data.success) {
      throw new Error("Could not retrieve your collection.");
    }

    const files = data.files || [];

    // SHUFFLE FILES

    for (let i = files.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [files[i], files[j]] = [files[j], files[i]];
    }

    mediaItems = files.map(file => ({
      key: file.key,
      type: isVideo(file.key) ? "video" : "image"
    }));

    gallery.replaceChildren();

    if (files.length === 0) {
      status.textContent = "No memories found yet.";
      return;
    }

    status.textContent = `${files.length} memories`;

    // CREATE PLACEHOLDERS

    files.forEach(file => {
      const card = document.createElement("div");

      card.className = "private-photo-card media-loading";
      card.dataset.key = file.key;
      card.dataset.type = isVideo(file.key) ? "video" : "image";

      const placeholder = document.createElement("div");

      placeholder.className = "private-media-placeholder";
      placeholder.setAttribute("aria-hidden", "true");

      card.appendChild(placeholder);
      gallery.appendChild(card);

      mediaObserver.observe(card);
    });

    console.log("Private gallery initialized successfully.");

  } catch (error) {
    console.error("Private gallery error:", error);
    console.error("Error name:", error.name);
    console.error("Error message:", error.message);

    status.textContent = `Gallery error: ${error.message}`;
  }
}

// =========================================
// START
// =========================================

loadPrivateGallery();
