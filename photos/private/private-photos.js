
const API_URL = "https://private-api.gavin-lee.com";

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

      // Open enlarged photo when clicked
      img.addEventListener("click", () => {
        if (img.src && img.dataset.loaded === "true") {
          openPrivateLightbox(img.src, img.alt);
        }
      });

      card.appendChild(img);
      gallery.appendChild(card);

      img.dataset.key = photo.key;
      imageObserver.observe(img);
    });

  } catch (error) {
    console.error("Private gallery error:", error);
    status.textContent =
      "Unable to load your photos. Please refresh or sign in again.";
  }
}

// =========================================
// LAZY IMAGE LOADING
// =========================================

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
      const objectURL = URL.createObjectURL(imageBlob);

      img.src = objectURL;
      img.dataset.loaded = "true";

    } catch (error) {
      console.error("Could not load image:", error);
      img.alt = "Unable to load photo";
      img.classList.add("photo-error");
    }
  });
}, {
  rootMargin: "300px",
});

// =========================================
// PRIVATE PHOTO LIGHTBOX
// =========================================

function openPrivateLightbox(imageUrl, altText) {
  let lightbox = document.getElementById("private-photo-lightbox");

  if (!lightbox) {
    lightbox = document.createElement("div");

    lightbox.id = "private-photo-lightbox";
    lightbox.className = "private-photo-lightbox";

    lightbox.innerHTML = `
      <button
        class="private-lightbox-close"
        aria-label="Close enlarged photo"
      >&times;</button>
      <img class="private-lightbox-image" alt="">
    `;

    document.body.appendChild(lightbox);

    // Close when clicking background or close button
    lightbox.addEventListener("click", (event) => {
      if (
        event.target === lightbox ||
        event.target.classList.contains("private-lightbox-close")
      ) {
        closePrivateLightbox();
      }
    });

    // Close with Escape
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closePrivateLightbox();
      }
    });
  }

  const image = lightbox.querySelector(".private-lightbox-image");

  image.src = imageUrl;
  image.alt = altText;

  lightbox.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closePrivateLightbox() {
  const lightbox = document.getElementById("private-photo-lightbox");

  if (lightbox) {
    lightbox.classList.remove("active");
    document.body.style.overflow = "";
  }
}

// =========================================
// INITIALIZE
// =========================================

loadPrivatePhotos();
