document.addEventListener('DOMContentLoaded', () => {
  // Register routes
  Router.add('#login', renderLogin);
  Router.add('#register', renderRegister);
  Router.add('#products', renderProductGrid);
  Router.add('#product/:id', renderProductDetail);
  Router.add('#orders', renderOrderList);
  Router.add('#order/:id', renderOrderDetail);
  Router.add('#profile', renderProfile);

  // Nav update
  updateNav();

  // Logout
  document.getElementById('logout-btn').addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  // Hamburger menu
  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('main-nav').classList.toggle('open');
  });

  document.querySelectorAll('#main-nav a').forEach(el => {
    el.addEventListener('click', () => {
      document.getElementById('main-nav').classList.remove('open');
    });
  });

  // Init router
  Router.init();
});
