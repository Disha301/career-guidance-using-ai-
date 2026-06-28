/* Career Report page */
document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  renderNavbar('career-report.html');

  document.getElementById('generate-btn').addEventListener('click', generateReport);
  document.getElementById('skill-gap-btn').addEventListener('click', runSkillGap);

  await loadLatestReport();
  await loadAssessmentDropdown();
});

async function loadAssessmentDropdown() {
  try {
    const { data } = await api('/assessments?limit=20');
    const sel = document.getElementById('assessment-select');
    if (!data.length) {
      sel.innerHTML = `<option value="">No assessments — take one first</option>`;
      return;
    }
    sel.innerHTML = data
      .map(
        (a) =>
          `<option value="${a._id}">Assessment from ${new Date(a.assessmentDate).toLocaleString()}</option>`
      )
      .join('');
    const stored = sessionStorage.getItem('latest_assessment_id');
    if (stored) sel.value = stored;
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadLatestReport() {
  try {
    const { data } = await api('/reports?limit=1');
    if (data.length) renderReport(data[0]);
  } catch (err) {
    console.warn(err);
  }
}

async function generateReport() {
  const assessmentId = document.getElementById('assessment-select').value;
  const careerGoal = document.getElementById('career-goal').value.trim();
  if (!assessmentId) return toast('Choose an assessment', 'error');
  showLoading('AI is analyzing your profile...');
  try {
    const { report } = await api('/reports/generate', {
      method: 'POST',
      body: { assessmentId, careerGoal },
    });
    toast('Career report generated!', 'success');
    renderReport(report);
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderReport(report) {
  const c = document.getElementById('report-container');
  const recs = report.recommendations || [];
  const gaps = report.skillGaps || [];
  c.innerHTML = `
    <div class="glass" style="margin-bottom:18px;">
      <h2 style="margin-bottom:12px;">Your AI Career Report</h2>
      <p class="text-muted" style="margin-bottom:6px;font-size:13px;">Generated ${new Date(report.reportDate).toLocaleString()}${report.careerGoal ? ' • Target: ' + escapeHtml(report.careerGoal) : ''}</p>
      <p>${escapeHtml(report.aiSummary || '')}</p>
      <div style="margin-top:14px;">
        <a class="btn btn-primary" href="${API_BASE}/reports/${report._id}/pdf" target="_blank">⬇ Download PDF Report</a>
      </div>
    </div>

    <h3 class="section-title">Top Career Matches</h3>
    <div class="grid grid-2">
      ${recs
        .map(
          (r) => `
        <div class="glass">
          <div class="flex-between" style="margin-bottom:6px;">
            <h3 style="font-size:18px;">${escapeHtml(r.role)}</h3>
            <span class="badge badge-primary">${r.score || 0}/100</span>
          </div>
          <p class="text-muted" style="font-size:13px;margin-bottom:10px;">${escapeHtml(r.explanation || '')}</p>
          <div class="flex gap-1" style="flex-wrap:wrap;">
            <span class="badge">Growth: ${escapeHtml(r.growthPotential || '—')}</span>
            <span class="badge">Demand: ${escapeHtml(r.industryDemand || '—')}</span>
            <span class="badge">Difficulty: ${escapeHtml(r.learningDifficulty || '—')}</span>
          </div>
        </div>`
        )
        .join('')}
    </div>

    <h3 class="section-title">Skill Gap Analysis</h3>
    <div class="glass">
      ${
        gaps.length
          ? gaps
              .map(
                (g) => `
        <div style="padding:12px 0;border-bottom:1px solid var(--border);">
          <div class="flex-between">
            <strong>${escapeHtml(g.skill)}</strong>
            <span class="badge badge-warning">${escapeHtml(g.importance || '')}</span>
          </div>
          <div class="text-muted" style="font-size:13px;margin-top:4px;">${escapeHtml(g.reason || '')}</div>
        </div>`
              )
              .join('')
          : '<div class="empty">No skill gaps identified.</div>'
      }
    </div>
  `;
  c.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function runSkillGap() {
  const targetRole = document.getElementById('target-role').value.trim();
  if (!targetRole) return toast('Enter a target role', 'error');
  showLoading('Running AI skill gap analysis...');
  try {
    const { analysis } = await api('/reports/skill-gap', { method: 'POST', body: { targetRole } });
    const c = document.getElementById('skill-gap-result');
    c.innerHTML = `
      <div class="glass" style="margin-top:16px;">
        <h3 style="margin-bottom:12px;">Skill Gap → ${escapeHtml(targetRole)}</h3>
        <h4 style="margin-bottom:8px;">Missing Skills</h4>
        ${analysis.missingSkills.map((s) => `<div style="margin-bottom:8px;"><strong>${escapeHtml(s.skill)}</strong> <span class="badge badge-warning">${escapeHtml(s.importance)}</span><div class="text-muted" style="font-size:13px;">${escapeHtml(s.reason)}</div></div>`).join('')}

        <h4 style="margin-top:16px;margin-bottom:8px;">Important Technologies</h4>
        <div>${analysis.importantTechnologies.map((t) => `<span class="badge badge-primary" style="margin:2px;">${escapeHtml(t)}</span>`).join('')}</div>

        <h4 style="margin-top:16px;margin-bottom:8px;">Certifications Needed</h4>
        <ul style="padding-left:20px;">${analysis.certificationsNeeded.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>

        <h4 style="margin-top:16px;margin-bottom:8px;">Project Ideas</h4>
        <ul style="padding-left:20px;">${analysis.projectsNeeded.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>

        <h4 style="margin-top:16px;margin-bottom:8px;">Interview Topics</h4>
        <ul style="padding-left:20px;">${analysis.interviewTopics.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
      </div>`;
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    hideLoading();
  }
}
