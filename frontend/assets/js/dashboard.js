/* Dashboard page logic */
document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  renderNavbar('dashboard.html');

  try {
    const me = await api('/auth/me');
    Auth.setUser(me.user);
    document.getElementById('welcome').textContent = `Hi, ${me.user.name} 👋`;
  } catch (e) {
    logout();
    return;
  }

  try {
    const { overview } = await api('/progress/overview');
    document.getElementById('stat-resumes').textContent = overview.resumeCount;
    document.getElementById('stat-assessments').textContent = overview.assessmentCount;
    document.getElementById('stat-interviews').textContent = overview.interviewCount;
    document.getElementById('stat-avg').textContent = `${overview.avgInterview}%`;

    // Readiness ring
    const ring = document.getElementById('ring-progress');
    if (ring) {
      const circumference = 2 * Math.PI * 54;
      ring.style.strokeDasharray = `${circumference}`;
      ring.style.strokeDashoffset = `${circumference - (overview.readiness / 100) * circumference}`;
    }
    document.getElementById('ring-text').textContent = overview.readiness;

    // Latest resume
    const lr = document.getElementById('latest-resume');
    if (lr) {
      if (overview.latestResume) {
        lr.innerHTML = `
          <div class="list-item">
            <div>
              <div class="title">${escapeHtml(overview.latestResume.originalFileName)}</div>
              <div class="meta">Uploaded ${new Date(overview.latestResume.uploadDate).toLocaleDateString()} • ${overview.latestResume.extractedSkills?.length || 0} skills</div>
            </div>
            <a href="/resume-history.html" class="btn btn-sm btn-ghost">View</a>
          </div>`;
      } else {
        lr.innerHTML = `<div class="empty">No resume uploaded yet. <a href="/resume-history.html">Upload one</a></div>`;
      }
    }

    // Latest assessment
    const la = document.getElementById('latest-assessment');
    if (la) {
      if (overview.latestAssessment) {
        la.innerHTML = `
          <div class="list-item">
            <div>
              <div class="title">Assessment Complete</div>
              <div class="meta">${new Date(overview.latestAssessment.assessmentDate).toLocaleString()} • ${overview.latestAssessment.interests?.length || 0} interests, ${overview.latestAssessment.strengths?.length || 0} strengths</div>
            </div>
            <a href="/assessment.html" class="btn btn-sm btn-ghost">Retake</a>
          </div>`;
      } else {
        la.innerHTML = `<div class="empty">No assessment yet. <a href="/assessment.html">Take assessment</a></div>`;
      }
    }
  } catch (err) {
    toast(err.message, 'error');
  }
});

function escapeHtml(s) {
  return (s || '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}
window.escapeHtml = escapeHtml;
