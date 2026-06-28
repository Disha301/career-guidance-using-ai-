/* Admin dashboard */
document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  renderNavbar('admin.html');

  try {
    const me = await api('/auth/me');
    if (me.user.role !== 'admin') {
      document.getElementById('admin-container').innerHTML = `<div class="glass" style="text-align:center;"><h2>Access Denied</h2><p class="text-muted">Admin access required. Promote your user role in MongoDB to access this page.</p></div>`;
      return;
    }
    const { stats } = await api('/admin/stats');
    renderStats(stats);

    const { data: users } = await api('/admin/users?limit=50');
    renderUsers(users);
  } catch (err) {
    toast(err.message, 'error');
  }
});

function renderStats(s) {
  document.getElementById('a-users').textContent = s.totalUsers;
  document.getElementById('a-resumes').textContent = s.totalResumes;
  document.getElementById('a-assessments').textContent = s.totalAssessments;
  document.getElementById('a-interviews').textContent = s.totalInterviews;
  document.getElementById('a-avg').textContent = `${s.avgInterview}%`;
  document.getElementById('a-reports').textContent = s.totalReports;

  // Popular careers
  const pc = document.getElementById('a-popular');
  if (s.popularCareers && s.popularCareers.length) {
    new Chart(pc, {
      type: 'bar',
      data: {
        labels: s.popularCareers.map((x) => x._id),
        datasets: [{
          label: 'Recommendations',
          data: s.popularCareers.map((x) => x.count),
          backgroundColor: 'rgba(99,102,241,0.6)',
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#e6e9f2' } } },
        scales: {
          x: { ticks: { color: '#9aa3b8' }, grid: { color: 'rgba(255,255,255,0.08)' } },
          y: { ticks: { color: '#9aa3b8' }, grid: { color: 'rgba(255,255,255,0.08)' } },
        },
      },
    });
  } else {
    pc.outerHTML = '<div class="empty">No data yet.</div>';
  }

  const sg = document.getElementById('a-gaps');
  if (s.topSkillGaps && s.topSkillGaps.length) {
    sg.innerHTML = s.topSkillGaps
      .map((g) => `<div class="list-item"><span>${escapeHtml(g._id || 'Unknown')}</span><span class="badge badge-warning">${g.count}</span></div>`)
      .join('');
  } else {
    sg.innerHTML = '<div class="empty">No data yet.</div>';
  }
}

function renderUsers(users) {
  const tb = document.getElementById('a-users-table');
  tb.innerHTML = users
    .map(
      (u) => `<tr>
        <td>${escapeHtml(u.name)}</td>
        <td>${escapeHtml(u.email)}</td>
        <td><span class="badge ${u.role === 'admin' ? 'badge-success' : ''}">${u.role}</span></td>
        <td>${new Date(u.createdAt).toLocaleDateString()}</td>
        <td>${u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : '—'}</td>
      </tr>`
    )
    .join('');
}
