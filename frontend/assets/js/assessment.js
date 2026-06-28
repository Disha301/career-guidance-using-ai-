/* Assessment multi-step form */
document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;
  renderNavbar('assessment.html');

  const steps = Array.from(document.querySelectorAll('.step-content'));
  const stepIndicators = Array.from(document.querySelectorAll('.step'));
  const progressBar = document.getElementById('assess-progress');
  let current = 0;

  const data = {
    answers: {},
    interests: [],
    strengths: [],
    weaknesses: [],
    personalityTraits: [],
    careerGoals: [],
  };

  function showStep(i) {
    current = i;
    steps.forEach((s, idx) => s.classList.toggle('active', idx === i));
    stepIndicators.forEach((s, idx) => {
      s.classList.toggle('active', idx === i);
      s.classList.toggle('done', idx < i);
    });
    progressBar.style.width = `${((i + 1) / steps.length) * 100}%`;
    document.getElementById('prev-btn').disabled = i === 0;
    document.getElementById('next-btn').textContent = i === steps.length - 1 ? 'Submit' : 'Next →';
  }

  // === Tag inputs ===
  document.querySelectorAll('.tag-input').forEach((box) => {
    const field = box.dataset.field;
    const input = box.querySelector('input');
    function render() {
      box.querySelectorAll('.tag').forEach((t) => t.remove());
      data[field].forEach((val, idx) => {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.innerHTML = `${escapeHtml(val)} <span class="x" data-i="${idx}">×</span>`;
        tag.querySelector('.x').onclick = () => {
          data[field].splice(idx, 1);
          render();
        };
        box.insertBefore(tag, input);
      });
    }
    input.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ',') && input.value.trim()) {
        e.preventDefault();
        const v = input.value.trim().replace(/,$/, '');
        if (v && !data[field].includes(v)) data[field].push(v);
        input.value = '';
        render();
      } else if (e.key === 'Backspace' && !input.value && data[field].length) {
        data[field].pop();
        render();
      }
    });
    render();
  });

  // === Option cards (single & multi) ===
  document.querySelectorAll('.option-grid').forEach((grid) => {
    const field = grid.dataset.field;
    const multi = grid.dataset.multi === 'true';
    grid.querySelectorAll('.option-card').forEach((card) => {
      card.addEventListener('click', () => {
        const v = card.dataset.value;
        if (multi) {
          card.classList.toggle('selected');
          const list = Array.from(grid.querySelectorAll('.option-card.selected')).map(
            (c) => c.dataset.value
          );
          data.answers[field] = list;
        } else {
          grid.querySelectorAll('.option-card').forEach((c) => c.classList.remove('selected'));
          card.classList.add('selected');
          data.answers[field] = v;
        }
      });
    });
  });

  // === Scale buttons ===
  document.querySelectorAll('.scale').forEach((s) => {
    const field = s.dataset.field;
    s.querySelectorAll('.scale-btn').forEach((b) => {
      b.addEventListener('click', () => {
        s.querySelectorAll('.scale-btn').forEach((x) => x.classList.remove('selected'));
        b.classList.add('selected');
        data.answers[field] = parseInt(b.dataset.value);
      });
    });
  });

  // === Education / aspirations text fields ===
  document.querySelectorAll('[data-text-field]').forEach((inp) => {
    inp.addEventListener('input', () => {
      data.answers[inp.dataset.textField] = inp.value;
    });
  });

  // === Nav buttons ===
  document.getElementById('prev-btn').addEventListener('click', () => {
    if (current > 0) showStep(current - 1);
  });
  document.getElementById('next-btn').addEventListener('click', async () => {
    if (current < steps.length - 1) {
      showStep(current + 1);
    } else {
      // Submit
      showLoading('Saving your assessment...');
      try {
        const res = await api('/assessments', { method: 'POST', body: data });
        toast('Assessment saved!', 'success');
        // Save id and go to career report generation
        sessionStorage.setItem('latest_assessment_id', res.assessment._id);
        setTimeout(() => (window.location.href = '/career-report.html'), 600);
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        hideLoading();
      }
    }
  });

  showStep(0);
});
