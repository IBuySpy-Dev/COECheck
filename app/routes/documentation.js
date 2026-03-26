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

// Dynamic documentation resolver
function getDocumentationSources() {
  const sources = [];

  // Assessment-specific documentation
  const assessmentTypes = ["coecheck", "ghskills"];

  assessmentTypes.forEach((type) => {
    const docPath = path.join(__dirname, `../config/assessment-types/${type}/docs`);
    if (fs.existsSync(docPath)) {
      sources.push({
        type: type,
        path: docPath,
        priority: 1,
      });
    }
  });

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

/* GET help documentation */
router.get("/help", async function (req, res) {
  const sources = getDocumentationSources();

  if (sources.length === 0) {
    return res.status(500).json({
      error: "Documentation not configured",
      message:
        "Sorry, no documentation sources are available. Please contact your system administrator.",
    });
  }

  // Ensure marked is initialized
  const markedInstance = await initializeMarked();

  // Check if specific assessment type is requested
  const assessmentType = req.query.type;

  // Try to find assessment-specific documentation first
  if (assessmentType) {
    const specificSource = sources.find((s) => s.type === assessmentType);
    if (specificSource && specificSource.path) {
      const helpFile = path.join(specificSource.path, "help.md");
      if (fs.existsSync(helpFile)) {
        try {
          const content = fs.readFileSync(helpFile, "utf8");
          const html = markedInstance.parse(content);
          return res.json({
            content: html,
            source: `${assessmentType} assessment documentation`,
            type: assessmentType,
          });
        } catch (error) {
          logger.error('Error reading help documentation', withReq(req, {
            assessmentType,
            error: error.message,
            stack: error.stack
          }));
        }
      }
    }
  }

  // Find external URL source
  const externalSource = sources.find((s) => s.type === "external" && s.url);
  if (!externalSource || !externalSource.url) {
    return res.status(500).json({
      error: "Documentation not configured",
      message:
        "Sorry, the documentation URL is not configured. Please contact your system administrator.",
    });
  }

  // GET the Markdown file using axios
  try {
    const response = await axios.get(externalSource.url);
    // Parse Markdown content into HTML
    const parsedContent = markedInstance(response.data);

    // Return HTML
    res.send(parsedContent);
  } catch (error) {
    logger.error('Error fetching documentation', withReq(req, { error: error.message }));
    return res.status(500).json({
      error: "Failed to fetch documentation",
      message:
        "Sorry, there was an error fetching the documentation. Please try again later.",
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
