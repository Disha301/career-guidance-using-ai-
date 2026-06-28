const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Generate a multi-section PDF report and save to disk.
 * Returns the absolute file path.
 */
function generateCareerReportPDF({ user, report, assessment, roadmap, interviews, resume }) {
  return new Promise((resolve, reject) => {
    const filename = `career-report-${user._id}-${Date.now()}.pdf`;
    const outputDir = path.join(__dirname, '..', 'uploads', 'generated-reports');
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    const filePath = path.join(outputDir, filename);

    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Color palette
    const PRIMARY = '#6366f1';
    const ACCENT = '#22d3ee';
    const TEXT = '#1f2937';
    const MUTED = '#6b7280';

    // Header
    doc
      .fillColor(PRIMARY)
      .fontSize(28)
      .font('Helvetica-Bold')
      .text('CareerOS AI', { align: 'left' });
    doc
      .fillColor(MUTED)
      .fontSize(10)
      .font('Helvetica')
      .text(`Generated: ${new Date().toLocaleString()}`, { align: 'left' });
    doc.moveDown(1);

    // Career Profile
    section(doc, 'Career Profile', PRIMARY);
    keyValue(doc, 'Name', user.name);
    keyValue(doc, 'Email', user.email);
    keyValue(doc, 'Member Since', new Date(user.createdAt).toLocaleDateString());
    if (resume) {
      keyValue(doc, 'Latest Resume', resume.originalFileName);
      keyValue(doc, 'Skills', (resume.extractedSkills || []).slice(0, 15).join(', ') || 'N/A');
    }
    doc.moveDown(0.8);

    // Assessment Summary
    section(doc, 'Assessment Summary', PRIMARY);
    if (assessment) {
      keyValue(doc, 'Assessment Date', new Date(assessment.assessmentDate).toLocaleDateString());
      keyValue(doc, 'Interests', (assessment.interests || []).join(', ') || 'N/A');
      keyValue(doc, 'Strengths', (assessment.strengths || []).join(', ') || 'N/A');
      keyValue(doc, 'Personality', (assessment.personalityTraits || []).join(', ') || 'N/A');
      keyValue(doc, 'Career Goals', (assessment.careerGoals || []).join(', ') || 'N/A');
    } else {
      doc.fillColor(MUTED).fontSize(11).text('No assessment available yet.');
    }
    doc.moveDown(0.8);

    // Career Recommendations
    section(doc, 'Career Recommendations', PRIMARY);
    if (report && report.recommendations && report.recommendations.length) {
      report.recommendations.forEach((rec, i) => {
        doc
          .fillColor(ACCENT)
          .fontSize(13)
          .font('Helvetica-Bold')
          .text(`${i + 1}. ${rec.role} — Score: ${rec.score}/100`);
        doc
          .fillColor(TEXT)
          .fontSize(10)
          .font('Helvetica')
          .text(rec.explanation || '', { align: 'justify' });
        doc
          .fillColor(MUTED)
          .fontSize(9)
          .text(
            `Growth: ${rec.growthPotential || 'N/A'}  |  Demand: ${rec.industryDemand || 'N/A'}  |  Difficulty: ${rec.learningDifficulty || 'N/A'}`
          );
        doc.moveDown(0.5);
      });
    } else {
      doc.fillColor(MUTED).fontSize(11).text('No recommendations generated yet.');
    }
    doc.moveDown(0.5);

    // Skill Gap Analysis
    section(doc, 'Skill Gap Analysis', PRIMARY);
    if (report && report.skillGaps && report.skillGaps.length) {
      report.skillGaps.forEach((gap) => {
        doc
          .fillColor(TEXT)
          .fontSize(11)
          .font('Helvetica-Bold')
          .text(`• ${gap.skill} (${gap.importance || 'N/A'})`);
        doc.fillColor(MUTED).fontSize(10).font('Helvetica').text(gap.reason || '');
        doc.moveDown(0.3);
      });
    } else {
      doc.fillColor(MUTED).fontSize(11).text('No skill gaps analysis available.');
    }
    doc.moveDown(0.5);

    // Roadmap
    doc.addPage();
    section(doc, '6-Month Learning Roadmap', PRIMARY);
    if (roadmap && roadmap.roadmapData) {
      keyValue(doc, 'Target Role', roadmap.targetRole);
      for (let i = 1; i <= 6; i++) {
        const m = roadmap.roadmapData[`month${i}`];
        if (!m) continue;
        doc
          .fillColor(ACCENT)
          .fontSize(13)
          .font('Helvetica-Bold')
          .text(m.title || `Month ${i}`);
        if (m.topics && m.topics.length) {
          doc.fillColor(TEXT).fontSize(10).font('Helvetica-Bold').text('Topics:');
          m.topics.forEach((t) => doc.font('Helvetica').text(`  • ${t}`));
        }
        if (m.projects && m.projects.length) {
          doc.font('Helvetica-Bold').text('Projects:');
          m.projects.forEach((p) => doc.font('Helvetica').text(`  • ${p}`));
        }
        if (m.milestones && m.milestones.length) {
          doc.font('Helvetica-Bold').text('Milestones:');
          m.milestones.forEach((ms) => doc.font('Helvetica').text(`  ✓ ${ms}`));
        }
        doc.moveDown(0.6);
      }
    } else {
      doc.fillColor(MUTED).fontSize(11).text('No roadmap generated yet.');
    }

    // Interview Readiness
    doc.addPage();
    section(doc, 'Interview Readiness', PRIMARY);
    if (interviews && interviews.length) {
      const avg =
        Math.round(
          interviews.reduce((s, i) => s + (i.score || 0), 0) / interviews.length
        ) || 0;
      keyValue(doc, 'Total Interviews', String(interviews.length));
      keyValue(doc, 'Average Score', `${avg}/100`);
      doc.moveDown(0.5);
      interviews.slice(0, 5).forEach((iv, i) => {
        doc
          .fillColor(TEXT)
          .fontSize(11)
          .font('Helvetica-Bold')
          .text(`${i + 1}. ${iv.targetRole} (${iv.difficulty}) — ${iv.score || 0}/100`);
        doc
          .fillColor(MUTED)
          .fontSize(9)
          .font('Helvetica')
          .text(`Date: ${new Date(iv.interviewDate).toLocaleDateString()}`);
        doc.moveDown(0.3);
      });
    } else {
      doc.fillColor(MUTED).fontSize(11).text('No mock interviews completed yet.');
    }

    // Progress Summary
    doc.moveDown(1);
    section(doc, 'Progress Summary', PRIMARY);
    if (report && report.aiSummary) {
      doc.fillColor(TEXT).fontSize(11).font('Helvetica').text(report.aiSummary, { align: 'justify' });
    } else {
      doc.fillColor(MUTED).fontSize(11).text('Complete more assessments and interviews to see progress insights.');
    }

    // Footer on every page
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc
        .fillColor(MUTED)
        .fontSize(8)
        .text(
          `CareerOS AI  |  Page ${i + 1} of ${range.count}  |  Generated for ${user.email}`,
          50,
          doc.page.height - 30,
          { align: 'center', width: doc.page.width - 100 }
        );
    }

    doc.end();
    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
  });
}

function section(doc, title, color) {
  doc
    .moveDown(0.5)
    .fillColor(color)
    .fontSize(16)
    .font('Helvetica-Bold')
    .text(title);
  doc
    .moveTo(doc.x, doc.y)
    .lineTo(doc.x + 495, doc.y)
    .strokeColor(color)
    .lineWidth(1)
    .stroke();
  doc.moveDown(0.4);
}

function keyValue(doc, key, value) {
  doc
    .fillColor('#374151')
    .fontSize(10)
    .font('Helvetica-Bold')
    .text(`${key}: `, { continued: true })
    .font('Helvetica')
    .fillColor('#1f2937')
    .text(value || 'N/A');
}

module.exports = { generateCareerReportPDF };
