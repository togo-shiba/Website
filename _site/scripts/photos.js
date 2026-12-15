
const API_URL = "https://photo-gallery.dsadventures26.workers.dev/";
const PAGE_SIZE = 100;

// Main gallery initialization
document.addEventListener("DOMContentLoaded", () => {
  const gallery = document.getElementById("photo-gallery");

  // Only run on pages containing the photo gallery
  if (!gallery) return;

  loadGallery(gallery);
});

// Retrieve all photos from the Worker API
async function fetchAllPhotos() {
  let photos = [];
  let cursor = null;
  let hasMore = true;

  while (hasMore) {
    const url = new URL(API_URL);

    url.searchParams.set("limit", PAGE_SIZE);

    if (cursor) {
      url.searchParams.set("cursor", cursor);
    }

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || "Unable to retrieve photos");
    }

    photos = photos.concat(data.files || []);

    cursor = data.nextCursor;
    hasMore = data.hasMore;
  }

  return photos;
}

// Group photos into year collections
function groupPhotosByYear(photos) {
  return photos.reduce((groups, photo) => {
    const year = photo.year || "Other";

    if (!groups[year]) {
      groups[year] = [];
    }

    groups[year].push(photo);

    return groups;
  }, {});
}

// Create the gallery
async function loadGallery(gallery) {
  gallery.innerHTML = '<p class="gallery-loading">Loading photos...</p>';

  try {
    const photos = await fetchAllPhotos();

    if (photos.length === 0) {
      gallery.innerHTML = "<p>No photos found.</p>";
      return;
    }

    const groupedPhotos = groupPhotosByYear(photos);

    gallery.innerHTML = "";

    // Display newest years first
    const years = Object.keys(groupedPhotos).sort(
      (a, b) => b.localeCompare(a)
    );

    years.forEach((year) => {
      const section = document.createElement("section");
      section.className = "photo-year";

      const heading = document.createElement("h2");
      heading.textContent = year;

      const grid = document.createElement("div");
      grid.className = "photo-grid";

      groupedPhotos[year].forEach((photo) => {
        const item = document.createElement("div");
        item.className = "photo-item";

        const img = document.createElement("img");

        img.src = photo.url;
        img.alt = photo.name || "Gallery photo";
        img.loading = "lazy";
        img.decoding = "async";

        // Preserve original proportions
        img.style.width = "100%";
        img.style.height = "auto";

        img.addEventListener("click", () => {
          openLightbox(photo.url, img.alt);
        });

        item.appendChild(img);
        grid.appendChild(item);
      });

      section.appendChild(heading);
      section.appendChild(grid);
      gallery.appendChild(section);
    });

  } catch (error) {
    console.error("Photo gallery error:", error);

    gallery.innerHTML = `
      <p class="gallery-error">
        Unable to load photos. Please try again later.
      </p>
    `;
  }
}

// Lightbox functionality
function openLightbox(imageUrl, altText) {
  let lightbox = document.getElementById("photo-lightbox");

  if (!lightbox) {
    lightbox = document.createElement("div");
    lightbox.id = "photo-lightbox";
    lightbox.className = "photo-lightbox";

    lightbox.innerHTML = `
      <button class="lightbox-close" aria-label="Close">&times;</button>
      <img class="lightbox-image" alt="">
    `;

    document.body.appendChild(lightbox);

    lightbox.addEventListener("click", (event) => {
      if (
        event.target === lightbox ||
        event.target.classList.contains("lightbox-close")
      ) {
        lightbox.classList.remove("active");
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        lightbox.classList.remove("active");
      }
    });
  }

  const image = lightbox.querySelector(".lightbox-image");

  image.src = imageUrl;
  image.alt = altText;

  lightbox.classList.add("active");
}
