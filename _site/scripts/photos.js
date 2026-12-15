
const API_URL = "https://photo-gallery.dsadventures26.workers.dev/";
const PAGE_SIZE = 100;
const PREVIEW_COUNT = 18;

let allPhotos = null;
const yearCache = new Map();


// =========================================
// INITIALIZE PHOTO GALLERY
// =========================================

function initializePhotoGallery() {
  const gallery = document.getElementById("photo-gallery");

  if (!gallery) {
    console.error("Photo gallery element not found.");
    return;
  }

  loadGallery(gallery);

  window.addEventListener("popstate", () => {
    loadGallery(gallery);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializePhotoGallery);
} else {
  initializePhotoGallery();
}


// =========================================
// FETCH PHOTOS FROM CLOUDFLARE WORKER
// =========================================

async function fetchPhotos(year = null) {
  let photos = [];
  let cursor = null;
  let hasMore = true;

  while (hasMore) {
    const url = new URL(API_URL);

    url.searchParams.set("limit", PAGE_SIZE);

    if (year) {
      url.searchParams.set("year", year);
    }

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

    photos.push(...(data.files || []));

    cursor = data.nextCursor;
    hasMore = Boolean(data.hasMore && cursor);
  }

  return photos;
}


// =========================================
// GET PHOTOS FOR A SPECIFIC YEAR
// =========================================

async function getPhotosForYear(year) {
  if (allPhotos !== null) {
    return allPhotos.filter(
      photo => String(photo.year) === String(year)
    );
  }

  if (yearCache.has(year)) {
    return yearCache.get(year);
  }

  const photos = await fetchPhotos(year);

  yearCache.set(year, photos);

  return photos;
}


// =========================================
// RANDOM PHOTO SELECTION
// =========================================

function getRandomPhotos(photos, count) {
  const shuffled = [...photos];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i]
    ];
  }

  return shuffled.slice(0, count);
}


// =========================================
// CREATE PHOTO ELEMENT
// =========================================

function createPhoto(photo) {
  const item = document.createElement("div");
  item.className = "photo-item";

  const img = document.createElement("img");

  img.src = photo.url;
  img.alt = photo.name || "Gallery photo";

  img.loading = "eager";
  img.decoding = "async";

  img.addEventListener("click", () => {
    openLightbox(photo.url, img.alt);
  });

  item.appendChild(img);

  return item;
}


// =========================================
// WAIT FOR IMAGE DIMENSIONS
// =========================================

function getImageRatio(img) {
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
// DETERMINE COLUMN COUNT
// =========================================

function getColumnCount() {
  if (window.innerWidth <= 768) return 2;
  if (window.innerWidth <= 992) return 4;
  if (window.innerWidth <= 1200) return 5;

  return 6;
}


// =========================================
// INTELLIGENT MASONRY LAYOUT
// =========================================

async function populateMasonryGrid(container, photos) {
  const grid = document.createElement("div");
  grid.className = "photo-masonry";

  const columnCount = getColumnCount();

  const columns = [];
  const columnHeights = [];

  // Create the columns.
  for (let i = 0; i < columnCount; i++) {
    const column = document.createElement("div");

    column.className = "photo-column";

    columns.push(column);
    columnHeights.push(0);

    grid.appendChild(column);
  }

  // Add the grid to the page.
  container.appendChild(grid);

  // Load each image and place it in the shortest column.
  const imageTasks = photos.map(async photo => {
    const item = createPhoto(photo);
    const img = item.querySelector("img");

    const result = await getImageRatio(img);

    // Skip images that failed to load.
    if (!result.loaded) return;

    // Find the column with the least accumulated height.
    const shortestIndex = columnHeights.indexOf(
      Math.min(...columnHeights)
    );

    // Add the image to that column.
    columns[shortestIndex].appendChild(item);

    // Track its relative height.
    columnHeights[shortestIndex] += result.ratio;
  });

  await Promise.all(imageTasks);
}


// =========================================
// MAIN GALLERY ROUTER
// =========================================

async function loadGallery(gallery) {
  const params = new URLSearchParams(window.location.search);
  const selectedYear = params.get("year");

  gallery.innerHTML =
    '<p class="gallery-loading">Loading photos...</p>';

  try {
    if (selectedYear) {
      await renderYearGallery(gallery, selectedYear);
    } else {
      await renderYearOverview(gallery);
    }
  } catch (error) {
    console.error("Photo gallery error:", error);

    gallery.innerHTML = `
      <p class="gallery-error">
        Unable to load photos. Please try again later.
      </p>
    `;
  }
}


// =========================================
// YEAR OVERVIEW
// =========================================

async function renderYearOverview(gallery) {
  if (allPhotos === null) {
    allPhotos = await fetchPhotos();
  }

  if (allPhotos.length === 0) {
    gallery.innerHTML = "<p>No photos found.</p>";
    return;
  }

  // Group photos by year automatically.
  const groupedPhotos = allPhotos.reduce((groups, photo) => {
    const year = String(photo.year || "Other");

    if (!groups[year]) {
      groups[year] = [];
    }

    groups[year].push(photo);

    return groups;
  }, {});

  const years = Object.keys(groupedPhotos).sort(
    (a, b) => b.localeCompare(a)
  );

  gallery.replaceChildren();

  // Create a section for every year.
  for (const year of years) {
    const section = document.createElement("section");
    section.className = "photo-year-preview";

    const heading = document.createElement("h2");
    const link = document.createElement("a");

    link.href = `?year=${encodeURIComponent(year)}`;
    link.textContent = year;

    link.addEventListener("click", event => {
      event.preventDefault();
      navigateToYear(year);
    });

    heading.appendChild(link);

    const previewPhotos = getRandomPhotos(
      groupedPhotos[year],
      PREVIEW_COUNT
    );

    // Create the masonry preview.
    await populateMasonryGrid(section, previewPhotos);

    const viewAll = document.createElement("a");

    viewAll.href = `?year=${encodeURIComponent(year)}`;
    viewAll.className = "photo-view-all";
    viewAll.textContent = `View all ${year} →`;

    viewAll.addEventListener("click", event => {
      event.preventDefault();
      navigateToYear(year);
    });

    section.insertBefore(heading, section.firstChild);
    section.appendChild(viewAll);

    gallery.appendChild(section);
  }
}


// =========================================
// FULL YEAR GALLERY
// =========================================

async function renderYearGallery(gallery, year) {
  const photos = await getPhotosForYear(year);

  if (photos.length === 0) {
    gallery.innerHTML = "<p>No photos found for this year.</p>";
    return;
  }

  gallery.replaceChildren();

  const section = document.createElement("section");
  section.className = "photo-year";

  const backLink = document.createElement("a");

  backLink.href = window.location.pathname;
  backLink.className = "photo-back-link";
  backLink.textContent = "← All years";

  backLink.addEventListener("click", event => {
    event.preventDefault();
    navigateToOverview();
  });

  const heading = document.createElement("h1");
  heading.textContent = year;

  const count = document.createElement("p");
  count.className = "photo-count";
  count.textContent = `${photos.length} photos`;

  section.appendChild(backLink);
  section.appendChild(heading);
  section.appendChild(count);

  gallery.appendChild(section);

  // Use the same masonry layout as the year overview.
  await populateMasonryGrid(section, photos);
}


// =========================================
// PAGE NAVIGATION
// =========================================

function navigateToYear(year) {
  const url = new URL(window.location.href);

  url.searchParams.set("year", year);

  window.history.pushState({}, "", url);

  const gallery = document.getElementById("photo-gallery");

  loadGallery(gallery);
}


function navigateToOverview() {
  const url = new URL(window.location.href);

  url.searchParams.delete("year");

  window.history.pushState({}, "", url);

  const gallery = document.getElementById("photo-gallery");

  loadGallery(gallery);
}


// =========================================
// LIGHTBOX
// =========================================

function openLightbox(imageUrl, altText) {
  let lightbox = document.getElementById("photo-lightbox");

  if (!lightbox) {
    lightbox = document.createElement("div");

    lightbox.id = "photo-lightbox";
    lightbox.className = "photo-lightbox";

    lightbox.innerHTML = `
      <button class="lightbox-close"
        aria-label="Close">&times;</button>
      <img class="lightbox-image" alt="">
    `;

    document.body.appendChild(lightbox);

    lightbox.addEventListener("click", event => {
      if (
        event.target === lightbox ||
        event.target.classList.contains("lightbox-close")
      ) {
        lightbox.classList.remove("active");
      }
    });

    document.addEventListener("keydown", event => {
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
