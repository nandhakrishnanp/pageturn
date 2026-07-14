function isLoggedIn() {
  return !!localStorage.getItem('token');
}

function requireAuth() {
  if (!isLoggedIn()) {
    Router.navigate('#login');
    return false;
  }
  return true;
}

function logout() {
  localStorage.removeItem('token');
  updateNav();
  Router.navigate('#products');
}

function updateNav() {
  const loggedIn = isLoggedIn();
  document.querySelectorAll('.auth-link').forEach(el => el.style.display = loggedIn ? '' : 'none');
  document.querySelectorAll('.guest-link').forEach(el => el.style.display = loggedIn ? 'none' : '');
}

function renderLogin() {
  if (isLoggedIn()) { Router.navigate('#products'); return; }
  const main = document.getElementById('content');
  main.innerHTML = `
    <div class="card form-card">
      <h2>Welcome Back</h2>
      <form id="login-form">
        <div class="form-group">
          <label for="login-email">Email</label>
          <input type="email" id="login-email" placeholder="you@example.com" required>
        </div>
        <div class="form-group">
          <label for="login-password">Password</label>
          <input type="password" id="login-password" placeholder="Enter your password" required>
        </div>
        <button type="submit" class="btn btn-primary">Sign In</button>
        <p id="login-error" class="form-error"></p>
      </form>
      <p class="form-footer">Don't have an account? <a href="#register">Register</a></p>
    </div>
  `;

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    errEl.textContent = '';
    try {
      const data = await API.auth.login({
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value,
      });
      localStorage.setItem('token', data.token);
      updateNav();
      Router.navigate('#products');
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
}

function renderRegister() {
  if (isLoggedIn()) { Router.navigate('#products'); return; }
  const main = document.getElementById('content');
  main.innerHTML = `
    <div class="card form-card">
      <h2>Join PageTurn</h2>
      <form id="register-form">
        <div class="form-group">
          <label for="reg-name">Name</label>
          <input type="text" id="reg-name" placeholder="Your full name" required>
        </div>
        <div class="form-group">
          <label for="reg-email">Email</label>
          <input type="email" id="reg-email" placeholder="you@example.com" required>
        </div>
        <div class="form-group">
          <label for="reg-password">Password</label>
          <input type="password" id="reg-password" placeholder="Create a password" required>
        </div>
        <button type="submit" class="btn btn-primary">Create Account</button>
        <p id="reg-error" class="form-error"></p>
      </form>
      <p class="form-footer">Already have an account? <a href="#login">Sign In</a></p>
    </div>
  `;

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('reg-error');
    errEl.textContent = '';
    try {
      const data = await API.auth.register({
        name: document.getElementById('reg-name').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value,
      });
      localStorage.setItem('token', data.token);
      updateNav();
      Router.navigate('#products');
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
}
