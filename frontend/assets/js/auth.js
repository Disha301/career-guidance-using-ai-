/* CareerOS AI - Auth helpers and shared utilities */
window.API_BASE = '/api';

// ---- Token storage ----
const Auth = {
  getToken: () => localStorage.getItem('cos_token'),
  setToken: (t) => localStorage.setItem('cos_token', t),
  clear: () => {
    localStorage.removeItem('cos_token');
    localStorage.removeItem('cos_user');
  },
  getUser: () => {
    try { return JSON.parse(localStorage.getItem('cos_user') || 'null'); } catch { return null; }
  },
  setUser: (u) => localStorage.setItem('cos_user', JSON.stringify(u)),
  isAuthed: () => !!localStorage.getItem('cos_token'),
};
window.Auth = Auth;

// ---- API wrapper ----
async function api(path, opts = {}) {
  const headers = opts.headers || {};
  if (!(opts.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers,
    body: opts.body instanceof FormData ? opts.body : opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: 'include',
  });
  let data;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) data = await res.json();
  else data = await res.text();
  if (!res.ok) {
    const msg = (data && (data.message || data.error)) || 'Request failed';
    throw new Error(msg);
  }
  return data;
}
window.api = api;

// ---- Toast notifications ----
function ensureToastContainer() {
  let c = document.getElementById('toast-container');
  if (!c) {
    c = document.createElement('div');
    c.id = 'toast-container';
    document.body.appendChild(c);
  }
  return c;
}
function toast(message, type = 'info', duration = 3500) {
  const c = ensureToastContainer();
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  c.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 0.3s, transform 0.3s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(100%)';
    setTimeout(() => el.remove(), 300);
  }, duration);
}
window.toast = toast;

// ---- Loading overlay ----
function showLoading(msg = 'Loading...') {
  let el = document.getElementById('loading-overlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'loading-overlay';
    el.className = 'loading-overlay';
    el.innerHTML = `<div style="text-align:center;"><div class="spinner spinner-lg"></div><div style="margin-top:14px;color:var(--text-muted);font-size:13px;" id="loading-msg"></div></div>`;
    document.body.appendChild(el);
  }
  document.getElementById('loading-msg').textContent = msg;
  el.style.display = 'flex';
}
function hideLoading() {
  const el = document.getElementById('loading-overlay');
  if (el) el.style.display = 'none';
}
window.showLoading = showLoading;
window.hideLoading = hideLoading;

// ---- Page guard ----
function requireAuth() {
  if (!Auth.isAuthed()) {
    window.location.href = '/login.html';
    return false;
  }
  return true;
}
window.requireAuth = requireAuth;

// ---- Logout ----
async function logout() {
  try { await api('/auth/logout', { method: 'POST' }); } catch {}
  Auth.clear();
  window.location.href = '/login.html';
}
window.logout = logout;

// ---- Inject standard navbar on authed pages ----
function renderNavbar(active = '') {
  const nav = document.getElementById('navbar');
  if (!nav) return;
  const links = [
    { href: 'dashboard.html', label: 'Dashboard' },
    { href: 'assessment.html', label: 'Assessment' },
    { href: 'resume-history.html', label: 'Resumes' },
    { href: 'career-report.html', label: 'Career Report' },
    { href: 'roadmap.html', label: 'Roadmap' },
    { href: 'interview.html', label: 'Interview' },
    { href: 'progress.html', label: 'Progress' },
  ];
  const user = Auth.getUser();
  const isAdmin = user && user.role === 'admin';
  if (isAdmin) links.push({ href: 'admin.html', label: 'Admin' });
  nav.innerHTML = `
    <a href="/dashboard.html" class="logo">CareerOS AI</a>
    <nav>
      ${links
        .map(
          (l) =>
            `<a href="/${l.href}" class="${active === l.href ? 'active' : ''}">${l.label}</a>`
        )
        .join('')}
      <button class="btn btn-ghost btn-sm" onclick="logout()">Logout</button>
    </nav>`;
}
window.renderNavbar = renderNavbar;

// ---- Login/Register form handlers (used on login.html and register.html) ----
function bindAuthForms() {
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = loginForm.email.value.trim();
      const password = loginForm.password.value;
      const btn = loginForm.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'Signing in...';
      try {
        const data = await api('/auth/login', { method: 'POST', body: { email, password } });
        Auth.setToken(data.token);
        Auth.setUser(data.user);
        toast('Welcome back!', 'success');
        setTimeout(() => (window.location.href = '/dashboard.html'), 400);
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false; btn.textContent = 'Sign In';
      }
    });
  }
  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = regForm.name.value.trim();
      const email = regForm.email.value.trim();
      const password = regForm.password.value;
      if (password.length < 8) return toast('Password must be at least 8 characters', 'error');
      const btn = regForm.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'Creating account...';
      try {
        const data = await api('/auth/register', { method: 'POST', body: { name, email, password } });
        Auth.setToken(data.token);
        Auth.setUser(data.user);
        toast('Account created!', 'success');
        setTimeout(() => (window.location.href = '/dashboard.html'), 400);
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false; btn.textContent = 'Create Account';
      }
    });
  }
}
document.addEventListener('DOMContentLoaded', bindAuthForms);
