/* Progress dashboard with charts */
document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  renderNavbar('progress.html');

  try {
    const [{ overview }, { charts }] = await Promise.all([
      api('/progress/overview'),
      api('/progress/charts'),
    ]);
    renderOverview(overview);
    renderCharts(charts);
  } catch (err) {
    toast(err.message, 'error');
  }
});

function renderOverview(o) {
  document.getElementById('p-resumes').textContent = o.resumeCount;
  document.getElementById('p-assessments').textContent = o.assessmentCount;
  document.getElementById('p-interviews').textContent = o.interviewCount;
  document.getElementById('p-readiness').textContent = `${o.readiness}%`;
  document.getElementById('p-avg').textContent = `${o.avgInterview}%`;
}

function chartOptions(extra = {}) {
  const grid = { color: 'rgba(255,255,255,0.08)' };
  const ticks = { color: '#9aa3b8', font: { family: 'Inter' } };
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#e6e9f2' } } },
    scales: { x: { grid, ticks }, y: { grid, ticks, beginAtZero: true } },
    ...extra,
  };
}

function renderCharts(c) {
  // Interview scores line chart
  const iv = c.interviewSeries || [];
  new Chart(document.getElementById('chart-interview'), {
    type: 'line',
    data: {
      labels: iv.map((x) => x.label),
      datasets: [
        {
          label: 'Interview Score',
          data: iv.map((x) => x.score),
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99,102,241,0.2)',
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#22d3ee',
        },
      ],
    },
    options: chartOptions(),
  });

  // Skill growth
  const sg = c.skillGrowth || [];
  new Chart(document.getElementById('chart-skills'), {
    type: 'bar',
    data: {
      labels: sg.map((x) => x.label),
      datasets: [
        {
          label: 'Skills per Resume',
          data: sg.map((x) => x.count),
          backgroundColor: 'rgba(34,211,238,0.5)',
          borderColor: '#22d3ee',
          borderWidth: 1,
        },
      ],
    },
    options: chartOptions(),
  });

  // Roadmap progress doughnut
  const pct = c.roadmapPercent || 0;
  new Chart(document.getElementById('chart-roadmap'), {
    type: 'doughnut',
    data: {
      labels: ['Completed', 'Remaining'],
      datasets: [
        {
          data: [pct, 100 - pct],
          backgroundColor: ['#10b981', 'rgba(255,255,255,0.08)'],
          borderColor: 'transparent',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: { legend: { labels: { color: '#e6e9f2' } } },
    },
  });

  // Assessment timeline
  const at = c.assessmentTimeline || [];
  // Aggregate count per date
  const counts = {};
  at.forEach((a) => { counts[a.label] = (counts[a.label] || 0) + 1; });
  const labels = Object.keys(counts);
  const values = Object.values(counts);
  new Chart(document.getElementById('chart-assessment'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Assessments',
          data: values,
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139,92,246,0.2)',
          fill: true,
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    },
    options: chartOptions(),
  });
}
