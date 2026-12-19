
const API_URL = "https://photo-gallery.dsadventures26.workers.dev/";

async function loadHomepagePhotos() {
  const gallery = document.getElementById("homepage-photo-gallery");

  try {
    const response = await fetch(`${API_URL}?limit=100`);

    if (!response.ok) {
      throw new Error("Unable to load photos");
    }

    const data = await response.json();

    // Display the first 10 photos returned by the API
    const photos = data.files.slice(0, 10);

    gallery.innerHTML = "";

    photos.forEach((photo) => {
      const item = document.createElement("div");
      item.className = "homepage-photo-item";

      const img = document.createElement("img");
      img.src = photo.url;
      img.alt = "Photo";
      img.loading = "lazy";

      item.appendChild(img);
      gallery.appendChild(item);
    });

  } catch (error) {
    console.error("Homepage photo gallery:", error);
  }
}

loadHomepagePhotos();
