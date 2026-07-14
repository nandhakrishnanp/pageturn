function renderProfile() {
  if (!requireAuth()) return;
  const main = document.getElementById('content');

  function showProfileForm(profile) {
    main.innerHTML = `
      <div class="card profile-card">
        <h2>My Profile</h2>
        <form id="profile-form">
          <div class="form-group">
            <label for="prof-name">Full Name</label>
            <input type="text" id="prof-name" value="${escapeHtml(profile.fullName || '')}" placeholder="Your name">
          </div>
          <div class="form-group">
            <label for="prof-address">Address</label>
            <input type="text" id="prof-address" value="${escapeHtml(profile.address || '')}" placeholder="Your address">
          </div>
          <div class="form-group">
            <label for="prof-phone">Phone</label>
            <input type="text" id="prof-phone" value="${escapeHtml(profile.phone || '')}" placeholder="Your phone">
          </div>
          <button type="submit" class="btn btn-primary">Save Changes</button>
          <p id="prof-msg" class="form-success"></p>
        </form>
        ${profile.userId ? `<div class="profile-actions"><button id="prof-delete" class="btn btn-danger">Delete Profile</button></div>` : ''}
      </div>
    `;

    document.getElementById('profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('prof-msg');
      msg.textContent = '';
      msg.className = 'form-success';
      try {
        await API.users.upsert({
          fullName: document.getElementById('prof-name').value,
          address: document.getElementById('prof-address').value,
          phone: document.getElementById('prof-phone').value,
        });
        msg.textContent = 'Profile saved!';
      } catch (err) {
        msg.className = 'form-error';
        msg.textContent = err.message;
      }
    });

    const delBtn = document.getElementById('prof-delete');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        if (!confirm('Delete your profile? This cannot be undone.')) return;
        try {
          await API.users.delete();
          Router.navigate('#products');
        } catch (err) {
          alert(err.message);
        }
      });
    }
  }

  main.innerHTML = `<div class="loading">Loading profile…</div>`;
  API.users.getProfile()
    .then(profile => showProfileForm(profile))
    .catch(() => showProfileForm({}));
}
