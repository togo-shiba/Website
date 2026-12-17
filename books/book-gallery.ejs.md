
````{=html}
<div class="book-gallery">

<% for (const item of items) { %>

  <a class="book-item" href="<%- item.path %>">

    <div class="book-cover">
      <img
        src="<%- item.image %>"
        alt="<%- item['image-alt'] || item.title %>"
        loading="lazy"
      />
    </div>

    <div class="book-info">
      <h3><%- item.title %></h3>

      <% if (item.author) { %>
        <p class="book-author"><%- item.author %></p>
      <% } %>

      <% if (item.rating !== undefined && item.rating !== null) { %>
        <p class="book-rating">★ <%- item.rating %> / 5</p>
      <% } %>

      <% if (item.status) { %>
        <span class="book-status"><%- item.status %></span>
      <% } %>
    </div>

  </a>

<% } %>

</div>
````
