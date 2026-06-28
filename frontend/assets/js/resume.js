/* Resume history + upload + compare */
document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  renderNavbar('resume-history.html');
  await loadResumes();

  const form = document.getElementById('upload-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = document.getElementById('resume-file').files[0];
    if (!file) return toast('Choose a PDF file', 'error');
    if (file.type !== 'application/pdf') return toast('Only PDF allowed', 'error');
    const fd = new FormData();
    fd.append('resume', file);
    showLoading('Uploading and analyzing resume...');
    try {
      await api('/resumes/upload', { method: 'POST', body: fd });
      toast('Resume uploaded and analyzed!', 'success');
      form.reset();
      await loadResumes();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  document.getElementById('compare-btn').addEventListener('click', compareResumes);
});

let allResumes = [];

async function loadResumes() {
  try {
    const { data } = await api('/resumes?limit=50');
    allResumes = data;
    const list = document.getElementById('resume-list');
    if (!data.length) {
      list.innerHTML = `<div class="empty">No resumes yet. Upload your first one above.</div>`;
    } else {
      list.innerHTML = data
        .map(
          (r, i) => `
        <div class="glass" style="margin-bottom:14px;">
          <div class="flex-between" style="margin-bottom:10px;">
            <div>
              <div class="title" style="font-weight:700;font-size:16px;">Resume ${data.length - i}: ${escapeHtml(r.originalFileName)}</div>
              <div class="meta text-muted" style="font-size:12px;">Uploaded ${new Date(r.uploadDate).toLocaleString()}</div>
            </div>
            <div class="flex gap-1">
              <a class="btn btn-sm btn-ghost" href="${API_BASE}/resumes/${r._id}/download" target="_blank">Download</a>
            </div>
          </div>
          <div class="grid grid-2" style="font-size:13px;">
            <div>
              <div class="text-muted" style="font-size:11px;text-transform:uppercase;margin-bottom:4px;">Skills (${r.extractedSkills?.length || 0})</div>
              <div>${(r.extractedSkills || []).slice(0, 12).map((s) => `<span class="badge badge-primary" style="margin:2px;">${escapeHtml(s)}</span>`).join('') || '<span class="text-muted">None</span>'}</div>
            </div>
            <div>
              <div class="text-muted" style="font-size:11px;text-transform:uppercase;margin-bottom:4px;">Experience (${r.extractedExperience?.length || 0})</div>
              ${(r.extractedExperience || []).slice(0, 3).map((e) => `<div>• ${escapeHtml(e.role || '')} @ ${escapeHtml(e.company || '')}</div>`).join('') || '<span class="text-muted">None</span>'}
            </div>
            <div>
              <div class="text-muted" style="font-size:11px;text-transform:uppercase;margin-bottom:4px;">Projects (${r.extractedProjects?.length || 0})</div>
              ${(r.extractedProjects || []).slice(0, 3).map((p) => `<div>• ${escapeHtml(p.name || '')}</div>`).join('') || '<span class="text-muted">None</span>'}
            </div>
            <div>
              <div class="text-muted" style="font-size:11px;text-transform:uppercase;margin-bottom:4px;">Education (${r.extractedEducation?.length || 0})</div>
              ${(r.extractedEducation || []).slice(0, 3).map((e) => `<div>• ${escapeHtml(e.degree || '')} ${e.institution ? '— ' + escapeHtml(e.institution) : ''}</div>`).join('') || '<span class="text-muted">None</span>'}
            </div>
          </div>
        </div>`
        )
        .join('');
    }
    // populate compare dropdowns
    ['cmp-a', 'cmp-b'].forEach((id) => {
      const sel = document.getElementById(id);
      sel.innerHTML = `<option value="">Select resume...</option>` + data.map((r, i) => `<option value="${r._id}">Resume ${data.length - i}: ${escapeHtml(r.originalFileName)}</option>`).join('');
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function compareResumes() {
  const a = document.getElementById('cmp-a').value;
  const b = document.getElementById('cmp-b').value;
  if (!a || !b) return toast('Select two resumes to compare', 'error');
  if (a === b) return toast('Pick two different resumes', 'error');
  showLoading('AI is comparing your resumes...');
  try {
    const { comparison } = await api('/resumes/compare', { method: 'POST', body: { resumeIdA: a, resumeIdB: b } });
    const r = document.getElementById('compare-result');
    r.innerHTML = `
      <div class="glass" style="margin-top:16px;">
        <h3 style="margin-bottom:12px;">Resume Comparison Report</h3>
        <div style="text-align:center;margin:12px 0;">
          <div style="font-size:42px;font-weight:800;background:linear-gradient(135deg,var(--primary),var(--accent));-webkit-background-clip:text;background-clip:text;color:transparent;">${comparison.improvementScore}/100</div>
          <div class="text-muted">Improvement Score</div>
        </div>
        <p style="margin-bottom:16px;">${escapeHtml(comparison.summary)}</p>
        <div class="grid grid-2">
          <div>
            <h4 style="color:var(--success);margin-bottom:8px;">+ New Skills</h4>
            <div>${(comparison.newSkills || []).map((s) => `<span class="badge badge-success" style="margin:2px;">${escapeHtml(s)}</span>`).join('') || '<span class="text-muted">None</span>'}</div>
          </div>
          <div>
            <h4 style="color:var(--danger);margin-bottom:8px;">- Removed Skills</h4>
            <div>${(comparison.removedSkills || []).map((s) => `<span class="badge badge-danger" style="margin:2px;">${escapeHtml(s)}</span>`).join('') || '<span class="text-muted">None</span>'}</div>
          </div>
          <div>
            <h4 style="margin-bottom:8px;">Experience Growth</h4>
            <p class="text-muted">${escapeHtml(comparison.experienceGrowth)}</p>
          </div>
          <div>
            <h4 style="margin-bottom:8px;">Project Growth</h4>
            <p class="text-muted">${escapeHtml(comparison.projectGrowth)}</p>
          </div>
        </div>
      </div>`;
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    hideLoading();
  }
}
