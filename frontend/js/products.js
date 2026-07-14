function renderProductGrid() {
  const main = document.getElementById('content');
  main.innerHTML = `
    <h2 class="page-title">Browse Books</h2>
    <div class="product-grid" id="product-grid">
      <div class="loading">Loading books…</div>
    </div>
  `;

  loadProducts();
}

async function loadProducts() {
  const grid = document.getElementById('product-grid');
  try {
    const list = await API.products.list();
    if (!list || list.length === 0) {
      grid.innerHTML = '<div class="empty-state">No books yet. Click "Seed Demo Books" to add some!</div>';
      return;
    }
    grid.innerHTML = list.map(p => `
      <div class="product-card" data-id="${p.id}">
        <div class="product-cover" style="${p.coverImage ? `background-image:url('${p.coverImage}')` : ''}">${!p.coverImage ? '📖' : ''}</div>
        <div class="product-info">
          <h3>${escapeHtml(p.title)}</h3>
          <p class="author">${escapeHtml(p.author)}</p>
          <div class="meta">
            <span class="price">$${parseFloat(p.price).toFixed(2)}</span>
            <span class="stock-badge ${p.stock > 0 ? 'stock-in' : 'stock-out'}">
              ${p.stock > 0 ? 'In Stock' : 'Out of Stock'}
            </span>
          </div>
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('.product-card').forEach(el => {
      el.addEventListener('click', () => Router.navigate(`#product/${el.dataset.id}`));
    });
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">Error loading books: ${err.message}</div>`;
  }
}

function renderProductDetail(params) {
  const main = document.getElementById('content');
  main.innerHTML = `<div class="loading">Loading book details…</div>`;

  API.products.get(params.id).then(p => {
    main.innerHTML = `
      <a href="#products" class="back-link">← Back to Browse</a>
      <div class="product-detail" style="margin-top: 16px;">
        <div class="cover" style="${p.coverImage ? `background-image:url('${p.coverImage}')` : ''}">${!p.coverImage ? '📖' : ''}</div>
        <div class="info">
          <h1>${escapeHtml(p.title)}</h1>
          <p class="author-lg">by ${escapeHtml(p.author)}</p>
          <p class="price-lg">$${parseFloat(p.price).toFixed(2)}</p>
          <p class="stock">
            <span class="stock-badge ${p.stock > 0 ? 'stock-in' : 'stock-out'}">
              ${p.stock > 0 ? `${p.stock} in stock` : 'Out of Stock'}
            </span>
          </p>
          ${isLoggedIn() && p.stock > 0 ? `
            <div class="qty-selector">
              <label for="qty">Quantity:</label>
              <input type="number" id="qty" value="1" min="1" max="${p.stock}">
            </div>
            <button id="buy-btn" class="btn btn-primary">Buy Now</button>
          ` : isLoggedIn() && p.stock === 0 ? `
            <button class="btn btn-secondary" disabled>Out of Stock</button>
          ` : `
            <p><a href="#login">Sign in</a> to purchase this book.</p>
          `}
        </div>
      </div>
    `;

    const buyBtn = document.getElementById('buy-btn');
    if (buyBtn) {
      buyBtn.addEventListener('click', async () => {
        const qty = parseInt(document.getElementById('qty').value) || 1;
        try {
          const order = await API.orders.create({ productId: p.id, quantity: qty });
          Router.navigate(`#order/${order.id}`);
        } catch (err) {
          alert(err.message);
        }
      });
    }
  }).catch(err => {
    main.innerHTML = `<div class="empty-state">Book not found: ${err.message}</div>`;
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
