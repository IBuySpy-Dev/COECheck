var express = require("express");
var router = express.Router();
const path = require("path");
const fs = require("fs");
const axios = require("axios");
const { logger, withReq } = require('../utility/logger');

// Import marked dynamically since it's an ES module
let marked;
const initializeMarked = async () => {
  if (!marked) {
    const markedModule = await import("marked");
    marked = markedModule.marked;
  }
  return marked;
};

const BUILTIN_HELP_MARKDOWN = `# NextRung Help

Welcome to **NextRung**, the maturity assessment platform.

## Getting started

1. Open **Dashboard** to see assessments assigned to you.
2. Choose **New Assessment** to start a framework assessment.
3. Complete each section, then review scores and recommendations.
4. Admins can manage types and system settings from **Admin Console**.

## Need more?

If your organization publishes custom guides, they will appear here when configured.
Contact your platform administrator for training materials or support contacts.
`;

// Dynamic documentation resolver
function getDocumentationSources() {
  const sources = [];
  const typesRoot = path.join(__dirname, "../config/assessment-types");

  // Discover assessment-type docs folders dynamically
  try {
    if (fs.existsSync(typesRoot)) {
      for (const entry of fs.readdirSync(typesRoot, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const docPath = path.join(typesRoot, entry.name, "docs");
        if (fs.existsSync(docPath)) {
          sources.push({
            type: entry.name,
            path: docPath,
            priority: 1,
          });
        }
      }
    }
  } catch (err) {
    logger.warn("Failed to scan assessment-type docs", { error: err.message });
  }

  // Common documentation fallback
  const commonDocPath = path.join(
    __dirname,
    "../config/assessment-common/docs"
  );
  if (fs.existsSync(commonDocPath)) {
    sources.push({
      type: "common",
      path: commonDocPath,
      priority: 2,
    });
  }

  // Shared help markdown (not only /docs)
  const commonHelpPath = path.join(
    __dirname,
    "../config/assessment-common/help"
  );
  if (fs.existsSync(commonHelpPath)) {
    sources.push({
      type: "common-help",
      path: commonHelpPath,
      priority: 2,
    });
  }

  // External documentation URL (legacy)
  if (process.env.DOCUMENTATION_URL) {
    sources.push({
      type: "external",
      url: process.env.DOCUMENTATION_URL,
      priority: 3,
    });
  }

  return sources.sort((a, b) => a.priority - b.priority);
}

function findLocalHelpFile(sources, assessmentType) {
  const ordered = [];
  if (assessmentType) {
    const specific = sources.filter((s) => s.type === assessmentType && s.path);
    ordered.push(...specific);
  }
  ordered.push(...sources.filter((s) => s.path && !ordered.includes(s)));

  for (const source of ordered) {
    for (const name of ["help.md", "HELP.md", "index.md", "README.md"]) {
      const helpFile = path.join(source.path, name);
      if (fs.existsSync(helpFile)) {
        return { helpFile, source };
      }
    }
  }
  return null;
}

function plainMarkdownToHtml(markdown) {
  // Minimal safe fallback when the marked package cannot load
  const escaped = String(markdown || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .split(/\n\n+/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (/^#\s+/.test(trimmed)) {
        return `<h1>${trimmed.replace(/^#\s+/, "")}</h1>`;
      }
      if (/^##\s+/.test(trimmed)) {
        return `<h2>${trimmed.replace(/^##\s+/, "")}</h2>`;
      }
      return `<p>${trimmed.replace(/\n/g, "<br/>")}</p>`;
    })
    .join("\n");
}

async function renderHelpMarkdown(markdown, sourceLabel, type) {
  let html;
  try {
    const markedInstance = await initializeMarked();
    html = typeof markedInstance.parse === "function"
      ? markedInstance.parse(markdown)
      : markedInstance(markdown);
  } catch (err) {
    logger.warn("marked unavailable; using plain markdown fallback", {
      error: err.message,
    });
    html = plainMarkdownToHtml(markdown);
  }
  return {
    content: html,
    source: sourceLabel,
    type: type || "builtin",
  };
}

/* GET help documentation */
router.get("/help", async function (req, res) {
  try {
    const sources = getDocumentationSources();
    const assessmentType = req.query.type;

    // 1) Local markdown (type-specific or common)
    const local = findLocalHelpFile(sources, assessmentType);
    if (local) {
      try {
        const content = fs.readFileSync(local.helpFile, "utf8");
        const payload = await renderHelpMarkdown(
          content,
          `${local.source.type} documentation`,
          assessmentType || local.source.type
        );
        return res.json(payload);
      } catch (error) {
        logger.error("Error reading help documentation", withReq(req, {
          assessmentType,
          error: error.message,
          stack: error.stack,
        }));
      }
    }

    // 2) External URL when configured
    const externalSource = sources.find((s) => s.type === "external" && s.url);
    if (externalSource?.url) {
      try {
        const response = await axios.get(externalSource.url);
        const payload = await renderHelpMarkdown(
          String(response.data || ""),
          "external documentation",
          assessmentType || "external"
        );
        // Keep legacy consumers that expect raw HTML body working too
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        return res.json(payload);
      } catch (error) {
        logger.error("Error fetching external documentation", withReq(req, {
          error: error.message,
        }));
      }
    }

    // 3) Built-in graceful content — never 500 for missing config (#674)
    const payload = await renderHelpMarkdown(
      BUILTIN_HELP_MARKDOWN,
      "built-in help",
      assessmentType || "builtin"
    );
    return res.json(payload);
  } catch (error) {
    logger.error("Unhandled help documentation error", withReq(req, {
      error: error.message,
      stack: error.stack,
    }));
    // Last resort still 200 so Help Center shell does not hard-fail
    return res.status(200).json({
      content: "<p>Help content is temporarily unavailable. Please try again later.</p>",
      source: "fallback",
      type: "fallback",
    });
  }
});

/* GET assessment guides — returns assessment types with descriptions */
router.get("/guides", function (req, res) {
  const typesDir = path.join(__dirname, '../config/assessment-types');
  try {
    if (!fs.existsSync(typesDir)) {
      return res.json([]);
    }
    const entries = fs.readdirSync(typesDir, { withFileTypes: true })
      .filter(e => e.isDirectory())
      .map(e => e.name);

    const guides = [];
    for (const typeKey of entries) {
      // Try new-assessment-ui.json for display name & description
      const uiPath = path.join(typesDir, typeKey, 'ui', 'new-assessment-ui.json');
      const schemaPath = path.join(typesDir, typeKey, 'schemas', 'schema.json');

      let title = typeKey;
      let description = '';
      let categoryCount = 0;

      if (fs.existsSync(uiPath)) {
        try {
          const ui = JSON.parse(fs.readFileSync(uiPath, 'utf8'));
          if (ui.title) title = ui.title.replace(/^New\s+/, '').replace(/^Create a New\s+/, '');
          if (ui.description) description = ui.description;
        } catch (_) { /* ignore parse errors */ }
      }

      if (fs.existsSync(schemaPath)) {
        try {
          const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
          if (schema.values) categoryCount = Object.keys(schema.values).length;
          if (!description && schema.description) description = schema.description;
        } catch (_) { /* ignore parse errors */ }
      }

      guides.push({ typeKey, title, description, categoryCount });
    }

    res.json(guides);
  } catch (error) {
    logger.error('Error reading assessment guides', withReq(req, { error: error.message }));
    res.status(500).json({
      error: 'Failed to load guides',
      message: 'Sorry, there was an error loading assessment guides. Please try again later.',
    });
  }
});

/* GET getting-started content */
router.get("/getting-started", function (req, res) {
  const gsPath = path.join(__dirname, '../config/assessment-common/help/getting-started.json');
  try {
    if (!fs.existsSync(gsPath)) {
      return res.json([]);
    }
    const data = fs.readFileSync(gsPath, 'utf8');
    res.json(JSON.parse(data));
  } catch (error) {
    logger.error('Error reading getting-started content', withReq(req, { error: error.message }));
    res.status(500).json({
      error: 'Failed to load content',
      message: 'Sorry, there was an error loading help content. Please try again later.',
    });
  }
});

/* GET public FAQs */
router.get("/faqs", function (req, res) {
  const faqsPath = path.join(__dirname, '../config/dev-fallback/coecheck/data/faqs.json');
  try {
    if (!fs.existsSync(faqsPath)) {
      return res.json([]);
    }
    const data = fs.readFileSync(faqsPath, 'utf8');
    const faqs = JSON.parse(data).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    res.json(faqs);
  } catch (error) {
    logger.error('Error reading FAQs', withReq(req, { error: error.message }));
    res.status(500).json({
      error: 'Failed to load FAQs',
      message: 'Sorry, there was an error loading the FAQ content. Please try again later.',
    });
  }
});

module.exports = router;
