
// FULL YEAR GALLERY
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

  const grid = document.createElement("div");
  grid.className = "photo-grid";

  // Determine the number of columns for this screen.
  const columnCount = window.innerWidth <= 768
    ? 2
    : window.innerWidth <= 992
      ? 3
      : 4;

  const columns = [];

  for (let i = 0; i < columnCount; i++) {
    const column = document.createElement("div");
    column.className = "photo-column";
    columns.push(column);
    grid.appendChild(column);
  }

  // Distribute photos evenly across columns.
  photos.forEach(photo => {
    const shortestColumn = columns.reduce(
      (shortest, column) =>
        column.children.length < shortest.children.length
          ? column
          : shortest
    );

    shortestColumn.appendChild(createPhoto(photo));
  });

  section.appendChild(backLink);
  section.appendChild(heading);
  section.appendChild(count);
  section.appendChild(grid);

  gallery.appendChild(section);
}
