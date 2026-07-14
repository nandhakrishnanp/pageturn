function renderOrderList() {
  if (!requireAuth()) return;
  const main = document.getElementById('content');
  main.innerHTML = `<div class="loading">Loading orders…</div>`;

  API.orders.list().then(list => {
    if (!list || list.length === 0) {
      main.innerHTML = `
        <h2 class="page-title">My Orders</h2>
        <div class="empty-state">
          <p>No orders yet. <a href="#products">Start browsing books!</a></p>
        </div>
      `;
      return;
    }
    main.innerHTML = `
      <h2 class="page-title">My Orders</h2>
      <div class="orders-list">
        ${list.map(o => `
          <div class="order-row" data-id="${o.id}">
            <span class="order-id">#${o.id}</span>
            <span class="order-date">${new Date(o.createdAt).toLocaleDateString()}</span>
            <span class="order-total">$${parseFloat(o.total).toFixed(2)}</span>
            <span class="status-badge status-${o.status}">${o.status}</span>
          </div>
        `).join('')}
      </div>
    `;

    document.querySelectorAll('.order-row').forEach(el => {
      el.addEventListener('click', () => Router.navigate(`#order/${el.dataset.id}`));
    });
  }).catch(err => {
    main.innerHTML = `<div class="empty-state">Error: ${err.message}</div>`;
  });
}

function renderOrderDetail(params) {
  const main = document.getElementById('content');
  main.innerHTML = `<div class="loading">Loading order…</div>`;

  API.orders.get(params.id).then(o => {
    main.innerHTML = `
      <a href="#orders" class="back-link">← Back to Orders</a>
      <div class="order-detail card" style="margin-top: 16px;">
        <div class="order-header">
          <h2>Order #${o.id}</h2>
          <div class="order-meta">
            <span>${new Date(o.createdAt).toLocaleDateString()}</span>
            <span class="status-badge status-${o.status}">${o.status}</span>
          </div>
        </div>
        <div class="order-line">
          <span>Product #${o.productId} × ${o.quantity}</span>
          <span>$${parseFloat(o.total).toFixed(2)}</span>
        </div>
        <div class="order-line" style="font-weight: 600; font-size: 1.1rem;">
          <span>Total</span>
          <span>$${parseFloat(o.total).toFixed(2)}</span>
        </div>
      </div>
    `;
  }).catch(err => {
    main.innerHTML = `<div class="empty-state">Order not found: ${err.message}</div>`;
  });
}
