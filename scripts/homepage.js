
const API_URL = "https://photo-gallery.dsadventures26.workers.dev/";

async function loadHomepagePhotos() {
  const container = document.getElementById("homepage-photos");

  if (!container) return;

  try {
    const url = new URL(API_URL);
    url.searchParams.set("limit", "100");

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || "Unable to retrieve photos");
    }

    if (!data.files || data.files.length === 0) {
      container.textContent = "No photos found.";
      return;
    }

    // Display the first six photos returned by the API.
    const photos = data.files.slice(0, 6);

    container.replaceChildren();

    photos.forEach(photo => {
      const img = document.createElement("img");

      img.src = photo.url;
      img.alt = photo.name || "Photography";
      img.loading = "lazy";

      container.appendChild(img);
    });

  } catch (error) {
    console.error("Homepage photo error:", error);
    container.textContent = "Unable to load photos.";
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadHomepagePhotos);
} else {
  loadHomepagePhotos();
}
