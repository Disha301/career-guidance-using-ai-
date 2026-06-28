/* Mock Interview page */
document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  renderNavbar('interview.html');

  document.getElementById('start-iv').addEventListener('click', startInterview);
  await loadHistory();
});

let interview = null;
let qIndex = 0;
const answers = {};

async function startInterview() {
  const targetRole = document.getElementById('iv-role').value.trim();
  const difficulty = document.getElementById('iv-diff').value;
  if (!targetRole) return toast('Enter a target role', 'error');
  showLoading('AI is generating personalized interview questions...');
  try {
    const res = await api('/interviews/generate', {
      method: 'POST',
      body: { targetRole, difficulty },
    });
    interview = res.interview;
    qIndex = 0;
    document.getElementById('iv-setup').classList.add('hidden');
    document.getElementById('iv-session').classList.remove('hidden');
    renderQuestion();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderQuestion() {
  const q = interview.questions[qIndex];
  const total = interview.questions.length;
  document.getElementById('iv-progress-text').textContent = `Question ${qIndex + 1} of ${total}`;
  document.getElementById('iv-progress-bar').style.width = `${((qIndex + 1) / total) * 100}%`;
  document.getElementById('iv-qtype').textContent = q.type || 'general';
  document.getElementById('iv-qtext').textContent = q.question;
  const ta = document.getElementById('iv-answer');
  ta.value = answers[qIndex] || '';
  ta.focus();
  document.getElementById('iv-prev').disabled = qIndex === 0;
  document.getElementById('iv-next').textContent =
    qIndex === total - 1 ? 'Submit Interview' : 'Next →';
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('iv-prev').addEventListener('click', () => {
    answers[qIndex] = document.getElementById('iv-answer').value;
    if (qIndex > 0) {
      qIndex--;
      renderQuestion();
    }
  });
  document.getElementById('iv-next').addEventListener('click', async () => {
    answers[qIndex] = document.getElementById('iv-answer').value;
    if (qIndex < interview.questions.length - 1) {
      qIndex++;
      renderQuestion();
    } else {
      await submitAnswers();
    }
  });
});

async function submitAnswers() {
  const ansArr = interview.questions.map((_, idx) => ({
    questionIndex: idx,
    answer: answers[idx] || '',
  }));
  showLoading('AI is evaluating your answers...');
  try {
    const { interview: updated } = await api(`/interviews/${interview._id}/submit`, {
      method: 'POST',
      body: { answers: ansArr },
    });
    document.getElementById('iv-session').classList.add('hidden');
    renderFeedback(updated);
    await loadHistory();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderFeedback(iv) {
  const el = document.getElementById('iv-feedback');
  el.classList.remove('hidden');
  const pct = iv.score || 0;
  el.innerHTML = `
    <div class="glass">
      <h2 style="text-align:center;margin-bottom:8px;">Interview Complete!</h2>
      <p class="text-center text-muted" style="margin-bottom:18px;">${escapeHtml(iv.targetRole)} • ${iv.difficulty}</p>
      <div class="iv-score-circle" style="--p: ${pct * 3.6}deg;">
        <div class="score">${pct}</div>
      </div>
      <p class="text-center text-muted">Overall Score</p>
      ${iv.aiFeedback
        .map((f, i) => {
          const q = iv.questions[i] || {};
          const ans = iv.answers.find((a) => a.questionIndex === i)?.answer || '';
          return `
        <div class="glass" style="margin-top:18px;">
          <span class="badge badge-primary" style="margin-bottom:8px;">${escapeHtml(q.type || '')}</span>
          <h4 style="margin-bottom:8px;">Q${i + 1}: ${escapeHtml(q.question || '')}</h4>
          <div style="font-size:13px;background:rgba(0,0,0,0.3);padding:10px;border-radius:8px;margin-bottom:12px;">
            <strong>Your Answer:</strong> ${escapeHtml(ans) || '<em>No answer</em>'}
          </div>
          <div class="iv-criteria">
            <div class="iv-crit"><div class="lbl">Technical</div><div class="val">${f.technicalAccuracy || 0}</div></div>
            <div class="iv-crit"><div class="lbl">Communication</div><div class="val">${f.communication || 0}</div></div>
            <div class="iv-crit"><div class="lbl">Confidence</div><div class="val">${f.confidence || 0}</div></div>
            <div class="iv-crit"><div class="lbl">Completeness</div><div class="val">${f.completeness || 0}</div></div>
            <div class="iv-crit"><div class="lbl">Problem Solving</div><div class="val">${f.problemSolving || 0}</div></div>
          </div>
          <div class="grid grid-3">
            <div><h5 style="color:var(--success);margin-bottom:4px;">Strengths</h5><ul style="padding-left:18px;font-size:13px;">${(f.strengths || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>
            <div><h5 style="color:var(--warning);margin-bottom:4px;">Weaknesses</h5><ul style="padding-left:18px;font-size:13px;">${(f.weaknesses || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>
            <div><h5 style="color:var(--accent);margin-bottom:4px;">Suggestions</h5><ul style="padding-left:18px;font-size:13px;">${(f.suggestions || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>
          </div>
        </div>`;
        })
        .join('')}
      <div style="text-align:center;margin-top:20px;">
        <button class="btn btn-primary" onclick="location.reload()">Take Another Interview</button>
      </div>
    </div>`;
}

async function loadHistory() {
  try {
    const { data } = await api('/interviews?limit=10');
    const el = document.getElementById('iv-history');
    if (!data.length) {
      el.innerHTML = '<div class="empty">No past interviews yet.</div>';
      return;
    }
    el.innerHTML = data
      .map(
        (iv) => `
      <div class="list-item">
        <div>
          <div class="title">${escapeHtml(iv.targetRole)} <span class="badge">${iv.difficulty}</span></div>
          <div class="meta">${new Date(iv.interviewDate).toLocaleString()} • ${iv.questions.length} questions</div>
        </div>
        <div style="font-size:24px;font-weight:800;color:var(--accent);">${iv.score || 0}</div>
      </div>`
      )
      .join('');
  } catch (err) {
    console.warn(err);
  }
}
