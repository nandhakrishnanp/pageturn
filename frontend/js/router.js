const Router = {
  routes: {},

  add(pattern, handler) {
    this.routes[pattern] = handler;
  },

  navigate(hash) {
    if (!hash || hash === '#') hash = '#products';
    window.location.hash = hash;
  },

  getParams(pattern, hash) {
    const patternParts = pattern.split('/');
    const hashParts = hash.split('/');
    if (patternParts.length !== hashParts.length) return null;
    const params = {};
    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        params[patternParts[i].slice(1)] = hashParts[i];
      } else if (patternParts[i] !== hashParts[i]) {
        return null;
      }
    }
    return params;
  },

  resolve() {
    const hash = window.location.hash || '#products';
    for (const [pattern, handler] of Object.entries(this.routes)) {
      if (pattern === hash) {
        handler({});
        return;
      }
      const params = this.getParams(pattern, hash);
      if (params) {
        handler(params);
        return;
      }
    }
    this.navigate('#products');
  },

  init() {
    window.addEventListener('hashchange', () => this.resolve());
    this.resolve();
  },
};
