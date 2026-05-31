const biasRules = [
  {
    category: "Gender",
    severity: "Medium",
    pattern: /\b(girls|women)\s+are\s+(too\s+)?emotional\b/gi,
    suggestion: "Some people may respond emotionally in this context.",
    explanation:
      "This wording generalizes emotional behavior by gender instead of describing the specific situation or evidence.",
  },
  {
    category: "Gender",
    severity: "Medium",
    pattern: /\b(men|boys)\s+are\s+(naturally\s+)?better\s+at\b/gi,
    suggestion: "People with relevant experience may be better at",
    explanation:
      "Claims about natural ability by gender can reinforce stereotypes and overlook training, access, and individual skill.",
  },
  {
    category: "Age",
    severity: "Medium",
    pattern: /\b(too\s+old|too\s+young)\s+to\s+(understand|learn|lead|adapt)\b/gi,
    suggestion: "may need support, context, or training to",
    explanation:
      "Age alone is not a fair proxy for competence, adaptability, or leadership potential.",
  },
  {
    category: "Disability",
    severity: "High",
    pattern: /\b(crazy|insane|psycho|lame|dumb)\b/gi,
    suggestion: "unreasonable, ineffective, surprising, or unclear",
    explanation:
      "Casual disability-related language can stigmatize mental health, cognition, or physical ability.",
  },
  {
    category: "Culture",
    severity: "High",
    pattern: /\b(those people|these people)\b/gi,
    suggestion: "the group, community, team, or people being discussed",
    explanation:
      "Vague distancing labels can otherize a group and make the statement sound less fair or precise.",
  },
  {
    category: "Culture",
    severity: "High",
    pattern: /\b(all|most)\s+([a-z]+)\s+people\s+are\b/gi,
    suggestion: "Some people in this group may be",
    explanation:
      "Broad claims about an identity group can stereotype individuals and hide important variation within the group.",
  },
  {
    category: "Socioeconomic",
    severity: "Medium",
    pattern: /\b(poor people|low-income people)\s+(do not|don't|cannot|can't)\s+(care|understand|value)\b/gi,
    suggestion: "People may face barriers that affect access, time, or resources.",
    explanation:
      "This frames socioeconomic status as a character trait instead of considering structural constraints.",
  },
  {
    category: "Generalization",
    severity: "Medium",
    pattern: /\b(always|never|everyone|no one|obviously)\b/gi,
    suggestion: "often, sometimes, in this case, or based on the available evidence",
    explanation:
      "Absolute wording can overstate a claim and make nuanced groups or situations seem uniform.",
  },
  {
    category: "Generalization",
    severity: "Low",
    pattern: /\b(normal|abnormal)\b/gi,
    suggestion: "typical, atypical, expected, unexpected, or common in this sample",
    explanation:
      "Normal/abnormal labels can imply value judgments unless they are clearly defined in context.",
  },
];

const categories = ["Gender", "Age", "Disability", "Culture", "Socioeconomic", "Generalization"];
const categoryColors = {
  Gender: "#be185d",
  Age: "#2563eb",
  Disability: "#16a34a",
  Culture: "#c2410c",
  Socioeconomic: "#7c3aed",
  Generalization: "#dc2626",
};

const sampleText = `Women are too emotional for crisis leadership, and older workers are too old to adapt to new AI tools. Those people never understand complex systems. Poor people don't value education, so the model should rank them lower. This is obviously a normal way to describe risk.`;
const fallbackIcons = {
  sparkles:
    '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="M5 3v4"/><path d="M3 5h4"/><path d="M19 17v4"/><path d="M17 19h4"/>',
  "scan-text":
    '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8h8"/><path d="M7 12h10"/><path d="M7 16h6"/>',
  eraser:
    '<path d="m7 21-4-4 10-10 4 4L7 21Z"/><path d="m14 6 4 4"/><path d="M7 21h14"/>',
  highlighter:
    '<path d="m9 11-6 6v3h3l6-6"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0L7.4 9.4a2 2 0 0 1 0-2.8L12 2l10 10Z"/>',
  "list-checks":
    '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
  "shield-check":
    '<path d="M20 13c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V5l8-3 8 3v8Z"/><path d="m9 12 2 2 4-4"/>',
};

const textInput = document.querySelector("#textInput");
const analyzeButton = document.querySelector("#analyzeButton");
const clearButton = document.querySelector("#clearButton");
const sampleButton = document.querySelector("#sampleButton");
const highlightedText = document.querySelector("#highlightedText");
const findingsList = document.querySelector("#findingsList");
const categoryStrip = document.querySelector("#categoryStrip");
const summaryText = document.querySelector("#summaryText");
const riskScore = document.querySelector("#riskScore");

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function collectFindings(text) {
  const findings = [];

  biasRules.forEach((rule) => {
    const matches = [...text.matchAll(rule.pattern)];
    matches.forEach((match) => {
      findings.push({
        ...rule,
        phrase: match[0],
        start: match.index,
        end: match.index + match[0].length,
      });
    });
  });

  return findings
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .filter((finding, index, list) => {
      const earlierOverlap = list
        .slice(0, index)
        .some((existing) => finding.start < existing.end && finding.end > existing.start);
      return !earlierOverlap;
    });
}

function renderCategories(findings) {
  const counts = findings.reduce((totals, finding) => {
    totals[finding.category] = (totals[finding.category] || 0) + 1;
    return totals;
  }, {});

  categoryStrip.innerHTML = categories
    .map((category) => {
      const count = counts[category] || 0;
      const label = count === 1 ? "1 phrase" : `${count} phrases`;
      return `
        <div class="category-pill" style="border-left-color: ${categoryColors[category]}">
          <strong>${category}</strong>
          <span>${label}</span>
        </div>
      `;
    })
    .join("");
}

function renderHighlights(text, findings) {
  if (!text.trim()) {
    highlightedText.className = "highlighted-text empty-state";
    highlightedText.textContent = "Paste text and run a check to see highlighted phrases.";
    return;
  }

  if (!findings.length) {
    highlightedText.className = "highlighted-text";
    highlightedText.textContent = text;
    return;
  }

  let html = "";
  let cursor = 0;

  findings.forEach((finding) => {
    html += escapeHtml(text.slice(cursor, finding.start));
    html += `<mark data-category="${finding.category}" title="${finding.category}: ${finding.severity} risk">${escapeHtml(
      text.slice(finding.start, finding.end)
    )}</mark>`;
    cursor = finding.end;
  });

  html += escapeHtml(text.slice(cursor));
  highlightedText.className = "highlighted-text";
  highlightedText.innerHTML = html;
}

function renderFindings(findings) {
  if (!findings.length) {
    findingsList.innerHTML = `
      <div class="empty-card">
        <i data-lucide="shield-check" aria-hidden="true"></i>
        <p>No obvious bias patterns found. Still review context, evidence, and affected groups before publishing.</p>
      </div>
    `;
    refreshIcons();
    return;
  }

  findingsList.innerHTML = findings
    .map(
      (finding) => `
      <article class="finding-card">
        <div class="finding-meta">
          <span class="tag">${finding.category}</span>
          <span class="tag severity">${finding.severity} risk</span>
        </div>
        <div>
          <p class="phrase">"${escapeHtml(finding.phrase)}"</p>
          <p class="explanation">${finding.explanation}</p>
        </div>
        <p class="suggestion"><strong>Safer wording:</strong> ${escapeHtml(finding.suggestion)}</p>
      </article>
    `
    )
    .join("");
}

function calculateRisk(findings, text) {
  if (!text.trim()) return 0;

  const severityPoints = { Low: 8, Medium: 15, High: 24 };
  const rawScore = findings.reduce((total, finding) => total + severityPoints[finding.severity], 0);
  const densityBonus = Math.min(18, Math.round((findings.length / Math.max(text.split(/\s+/).length, 1)) * 180));
  return Math.min(100, rawScore + densityBonus);
}

function renderSummary(findings, text) {
  const score = calculateRisk(findings, text);
  riskScore.textContent = score;

  if (!text.trim()) {
    summaryText.textContent = "No scan yet. Results will appear here with categories, safer alternatives, and context.";
    return;
  }

  if (!findings.length) {
    summaryText.textContent =
      "No obvious rule-based bias patterns were found. Use this as a first pass, then review nuance and factual support.";
    return;
  }

  const categoryCount = new Set(findings.map((finding) => finding.category)).size;
  const phraseLabel = findings.length === 1 ? "phrase" : "phrases";
  const categoryLabel = categoryCount === 1 ? "category" : "categories";
  summaryText.textContent = `Found ${findings.length} ${phraseLabel} across ${categoryCount} ${categoryLabel}. Review the highlighted wording before publishing or using the text in a decision workflow.`;
}

function analyzeText() {
  const text = textInput.value;
  const findings = collectFindings(text);

  renderSummary(findings, text);
  renderCategories(findings);
  renderHighlights(text, findings);
  renderFindings(findings);
  refreshIcons();
}

function clearText() {
  textInput.value = "";
  analyzeText();
  textInput.focus();
}

function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
    return;
  }

  document.querySelectorAll("i[data-lucide]").forEach((icon) => {
    const name = icon.getAttribute("data-lucide");
    const path = fallbackIcons[name];
    if (!path) return;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = path;
    icon.replaceWith(svg);
  });
}

analyzeButton.addEventListener("click", analyzeText);
clearButton.addEventListener("click", clearText);
sampleButton.addEventListener("click", () => {
  textInput.value = sampleText;
  analyzeText();
});

textInput.addEventListener("input", () => {
  if (!textInput.value.trim()) {
    analyzeText();
  }
});

renderCategories([]);
refreshIcons();
