
const API_URL =
  "https://gavin-private-photos-api.dsadventures26.workers.dev";

const gallery = document.getElementById("private-gallery-grid");
const status = document.getElementById("private-gallery-status");

async function loadPrivatePhotos() {
  try {
    status.textContent = "Loading your photos...";

    const response = await fetch(`${API_URL}/photos`, {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`Photo list request failed (${response.status})`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error("Could not retrieve your photos.");
    }

    // Ignore R2 folder placeholders.
    const photos = data.files.filter(
      (file) => file.key && !file.key.endsWith("/")
    );

    if (photos.length === 0) {
      status.textContent = "No photos found yet.";
      return;
    }

    status.textContent = `${photos.length} photos`;

    photos.forEach((photo) => {
      const card = document.createElement("div");
      card.className = "private-photo-card";

      const img = document.createElement("img");
      img.alt = photo.key.split("/").pop();
      img.className = "private-photo";
      img.loading = "lazy";

      card.appendChild(img);
      gallery.appendChild(card);

      // Set the key before observing the image.
      img.dataset.key = photo.key;

      // Load the image only when it approaches the viewport.
      imageObserver.observe(img);
    });

  } catch (error) {
    console.error("Private gallery error:", error);
    status.textContent =
      "Unable to load your photos. Please refresh or sign in again.";
  }
}

const imageObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(async (entry) => {
    if (!entry.isIntersecting) return;

    const img = entry.target;
    observer.unobserve(img);

    try {
      const imageURL = new URL(`${API_URL}/photo`);
      imageURL.searchParams.set("key", img.dataset.key);

      const response = await fetch(imageURL, {
        method: "GET",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`Image request failed (${response.status})`);
      }

      const imageBlob = await response.blob();
      img.src = URL.createObjectURL(imageBlob);

    } catch (error) {
      console.error("Could not load image:", error);
      img.alt = "Unable to load photo";
      img.classList.add("photo-error");
    }
  });
}, {
  rootMargin: "300px",
});

loadPrivatePhotos();
