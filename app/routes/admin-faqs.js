const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const FAQ_FILE = path.join(__dirname, '../config/dev-fallback/coecheck/data/faqs.json');

function readFaqs() {
  try {
    return JSON.parse(fs.readFileSync(FAQ_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeFaqs(faqs) {
  fs.writeFileSync(FAQ_FILE, JSON.stringify(faqs, null, 2), 'utf8');
}

// GET /api/faqs — public, returns all FAQs sorted by order
router.get('/', (_req, res) => {
  const faqs = readFaqs().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  res.json(faqs);
});

// POST /api/faqs — admin only, create a new FAQ
router.post('/', (req, res) => {
  const { id, q, a } = req.body;
  if (!q || !a) return res.status(400).json({ error: 'Question (q) and answer (a) are required' });

  const faqs = readFaqs();
  const faqId = id || q.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').substring(0, 50);

  if (faqs.find(f => f.id === faqId)) {
    return res.status(409).json({ error: 'FAQ with this ID already exists' });
  }

  const maxOrder = faqs.reduce((max, f) => Math.max(max, f.order ?? 0), -1);
  const newFaq = { id: faqId, q, a, order: maxOrder + 1 };
  faqs.push(newFaq);
  writeFaqs(faqs);
  res.status(201).json(newFaq);
});

// PUT /api/faqs/:id — admin only, update a FAQ
router.put('/:id', (req, res) => {
  const faqs = readFaqs();
  const idx = faqs.findIndex(f => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'FAQ not found' });

  const { q, a, order } = req.body;
  if (q) faqs[idx].q = q;
  if (a) faqs[idx].a = a;
  if (order !== undefined) faqs[idx].order = order;

  writeFaqs(faqs);
  res.json(faqs[idx]);
});

// DELETE /api/faqs/:id — admin only, delete a FAQ
router.delete('/:id', (req, res) => {
  let faqs = readFaqs();
  const idx = faqs.findIndex(f => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'FAQ not found' });

  faqs.splice(idx, 1);
  writeFaqs(faqs);
  res.json({ success: true });
});

// PUT /api/faqs — admin only, bulk reorder
router.put('/', (req, res) => {
  const { faqs } = req.body;
  if (!Array.isArray(faqs)) return res.status(400).json({ error: 'faqs array required' });
  writeFaqs(faqs);
  res.json(faqs);
});

module.exports = router;
