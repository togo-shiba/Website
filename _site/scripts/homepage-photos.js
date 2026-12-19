
const API_URL = "https://photo-gallery.dsadventures26.workers.dev/";
const PHOTO_COUNT = 15;

// =========================================
// LOAD HOMEPAGE PHOTOS
// =========================================

async function loadHomepagePhotos() {
  const gallery = document.getElementById("homepage-photo-gallery");

  if (!gallery) return;

  try {
    const response = await fetch(`${API_URL}?limit=100`);

    if (!response.ok) {
      throw new Error("Unable to load photos");
    }

    const data = await response.json();

    if (!data.success || !data.files?.length) {
      gallery.innerHTML = "<p>No photos found.</p>";
      return;
    }

    // Randomly select photos.
    const shuffled = [...data.files].sort(() => Math.random() - 0.5);
    const photos = shuffled.slice(0, PHOTO_COUNT);

    gallery.replaceChildren();

    // Reuse the Photography page's masonry layout.
    await populateHomepageMasonry(gallery, photos);

  } catch (error) {
    console.error("Homepage photo gallery:", error);
    gallery.innerHTML = "<p>Unable to load photos.</p>";
  }
}


// =========================================
// DETERMINE COLUMN COUNT
// Same breakpoints as Photography page
// =========================================

function getHomepageColumnCount() {
  if (window.innerWidth <= 768) return 2;
  if (window.innerWidth <= 992) return 4;
  if (window.innerWidth <= 1200) return 5;

  return 6;
}


// =========================================
// WAIT FOR IMAGE DIMENSIONS
// =========================================

function getHomepageImageRatio(img) {
  return new Promise(resolve => {

    const finish = () => {
      if (img.naturalWidth && img.naturalHeight) {
        resolve({
          loaded: true,
          ratio: img.naturalHeight / img.naturalWidth
        });
      } else {
        resolve({
          loaded: false,
          ratio: 1
        });
      }
    };

    if (img.complete) {
      finish();
      return;
    }

    img.addEventListener("load", finish, { once: true });
    img.addEventListener("error", finish, { once: true });
  });
}


// =========================================
// CREATE PHOTO
// =========================================

function createHomepagePhoto(photo) {
  const item = document.createElement("div");
  item.className = "photo-item";

  const img = document.createElement("img");

  img.src = photo.url;
  img.alt = photo.name || "Gallery photo";
  img.loading = "eager";
  img.decoding = "async";

  // Reuse Photography page lightbox.
  img.addEventListener("click", () => {
    if (typeof openLightbox === "function") {
      openLightbox(img.src, img.alt);
    }
  });

  item.appendChild(img);

  return item;
}


// =========================================
// MASONRY LAYOUT
// Same algorithm as Photography page
// =========================================

async function populateHomepageMasonry(container, photos) {

  const grid = document.createElement("div");
  grid.className = "photo-masonry";

  const columnCount = getHomepageColumnCount();

  const columns = [];
  const columnHeights = [];

  for (let i = 0; i < columnCount; i++) {

    const column = document.createElement("div");
    column.className = "photo-column";

    columns.push(column);
    columnHeights.push(0);

    grid.appendChild(column);
  }

  container.appendChild(grid);

  const imageTasks = photos.map(async photo => {

    const item = createHomepagePhoto(photo);
    const img = item.querySelector("img");

    const result = await getHomepageImageRatio(img);

    if (!result.loaded) return;

    const shortestIndex = columnHeights.indexOf(
      Math.min(...columnHeights)
    );

    columns[shortestIndex].appendChild(item);

    columnHeights[shortestIndex] += result.ratio;
  });

  await Promise.all(imageTasks);
}


// =========================================
// INITIALIZE
// =========================================

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadHomepagePhotos);
} else {
  loadHomepagePhotos();
}
