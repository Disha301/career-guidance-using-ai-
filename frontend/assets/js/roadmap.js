/* Roadmap page */
document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  renderNavbar('roadmap.html');

  document.getElementById('generate-roadmap-btn').addEventListener('click', generateRoadmap);
  await loadLatestRoadmap();
});

let currentRoadmap = null;
let currentProgress = null;

async function loadLatestRoadmap() {
  try {
    const { data } = await api('/roadmaps?limit=1');
    if (data.length) {
      const { roadmap, progress } = await api(`/roadmaps/${data[0]._id}`);
      currentRoadmap = roadmap;
      currentProgress = progress;
      renderRoadmap(roadmap, progress);
    }
  } catch (err) {
    console.warn(err);
  }
}

async function generateRoadmap() {
  const targetRole = document.getElementById('roadmap-role').value.trim();
  if (!targetRole) return toast('Enter a target role', 'error');
  showLoading('AI is building your 6-month roadmap...');
  try {
    const { roadmap } = await api('/roadmaps/generate', { method: 'POST', body: { targetRole } });
    currentRoadmap = roadmap;
    currentProgress = { completedMilestones: [] };
    toast('Roadmap generated!', 'success');
    renderRoadmap(roadmap, currentProgress);
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderRoadmap(roadmap, progress) {
  const completed = new Set(progress?.completedMilestones || []);
  const c = document.getElementById('roadmap-container');
  let totalMs = 0;
  let html = `<div class="glass" style="margin-bottom:18px;">
    <div class="flex-between" style="flex-wrap:wrap;">
      <div>
        <h2>${escapeHtml(roadmap.targetRole)} Roadmap</h2>
        <div class="text-muted" style="font-size:13px;">Generated ${new Date(roadmap.generatedDate).toLocaleString()}</div>
      </div>
      <div style="text-align:right;">
        <div class="text-muted" style="font-size:12px;">Progress</div>
        <div id="rm-progress-num" style="font-size:24px;font-weight:800;">0%</div>
      </div>
    </div>
    <div class="progress" style="margin-top:10px;"><div class="progress-bar" id="rm-progress-bar" style="width:0%;"></div></div>
  </div>`;

  for (let i = 1; i <= 6; i++) {
    const m = roadmap.roadmapData[`month${i}`];
    if (!m) continue;
    const milestones = m.milestones || [];
    totalMs += milestones.length;
    html += `
    <div class="glass" style="margin-bottom:14px;">
      <h3 style="margin-bottom:10px;">${escapeHtml(m.title || 'Month ' + i)}</h3>
      <div class="grid grid-2">
        <div>
          <h4 style="font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Topics</h4>
          <ul style="padding-left:18px;">${(m.topics || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
          <h4 style="font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;">Projects</h4>
          <ul style="padding-left:18px;">${(m.projects || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
        </div>
        <div>
          <h4 style="font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Resources</h4>
          <ul style="padding-left:18px;">${(m.resources || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
          <h4 style="font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin:14px 0 6px;">Milestones</h4>
          ${milestones
            .map((ms) => {
              const id = `m${i}-${btoa(unescape(encodeURIComponent(ms))).replace(/=/g,'')}`;
              const isDone = completed.has(ms);
              return `<label style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px;cursor:pointer;">
                <input type="checkbox" data-milestone="${escapeHtml(ms)}" ${isDone ? 'checked' : ''} style="width:auto;margin-top:3px;">
                <span style="${isDone ? 'text-decoration:line-through;color:var(--text-muted);' : ''}">${escapeHtml(ms)}</span>
              </label>`;
            })
            .join('')}
        </div>
      </div>
    </div>`;
  }
  c.innerHTML = html;

  // Wire checkboxes
  c.querySelectorAll('input[type=checkbox]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const ms = cb.dataset.milestone;
      try {
        await api(`/roadmaps/${roadmap._id}/progress`, {
          method: 'PATCH',
          body: { milestone: ms, completed: cb.checked },
        });
        if (cb.checked) cb.nextElementSibling.style.cssText = 'text-decoration:line-through;color:var(--text-muted);';
        else cb.nextElementSibling.style.cssText = '';
        updateProgressBar();
      } catch (err) {
        toast(err.message, 'error');
        cb.checked = !cb.checked;
      }
    });
  });

  function updateProgressBar() {
    const done = c.querySelectorAll('input[type=checkbox]:checked').length;
    const pct = totalMs ? Math.round((done / totalMs) * 100) : 0;
    document.getElementById('rm-progress-num').textContent = `${pct}%`;
    document.getElementById('rm-progress-bar').style.width = `${pct}%`;
  }
  updateProgressBar();
}
