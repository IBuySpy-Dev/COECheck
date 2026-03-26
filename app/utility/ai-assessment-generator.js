/**
 * AI Assessment Generator — mock service for generating assessment types from prompts.
 *
 * When USE_AI_FOUNDRY=true, delegates to Azure AI Foundry (stubbed).
 * Otherwise returns a deterministic mock assessment shaped by prompt keywords.
 */

const { v4: uuidv4 } = require('uuid');
const { logger } = require('./logger');

// ── Keyword → theme mapping ────────────────────────────────────────────────

const THEME_MAP = {
  security: {
    title: 'Security Posture Assessment',
    description: 'Evaluate your organization\'s security practices, vulnerability management, and compliance posture.',
    sections: [
      { title: 'Identity & Access Management', key: 'iam', questions: [
        'How are user identities provisioned and deprovisioned?',
        'What MFA policies are enforced across the organization?',
        'How is privileged access managed and audited?',
        'What is the process for access reviews and recertification?',
      ]},
      { title: 'Vulnerability Management', key: 'vuln-mgmt', questions: [
        'How frequently are vulnerability scans performed?',
        'What is the SLA for patching critical vulnerabilities?',
        'How are third-party dependencies monitored for CVEs?',
        'What tooling is used for static and dynamic analysis?',
      ]},
      { title: 'Incident Response', key: 'incident-response', questions: [
        'Is there a documented incident response plan?',
        'How often are incident response drills conducted?',
        'What is the mean time to detect (MTTD) for security incidents?',
        'How are post-incident reviews documented and tracked?',
      ]},
      { title: 'Data Protection', key: 'data-protection', questions: [
        'How is sensitive data classified and labeled?',
        'What encryption standards are applied at rest and in transit?',
        'How are data loss prevention (DLP) policies enforced?',
        'What is the backup and recovery strategy for critical data?',
      ]},
    ],
  },
  devops: {
    title: 'DevOps Maturity Assessment',
    description: 'Measure your team\'s DevOps practices across CI/CD, automation, monitoring, and culture.',
    sections: [
      { title: 'CI/CD Pipeline', key: 'cicd', questions: [
        'How automated is your build and deployment pipeline?',
        'What is your deployment frequency to production?',
        'How are rollbacks handled when deployments fail?',
        'What percentage of tests are automated in the pipeline?',
      ]},
      { title: 'Infrastructure as Code', key: 'iac', questions: [
        'What percentage of infrastructure is managed as code?',
        'How are infrastructure changes reviewed and approved?',
        'What tooling is used for IaC (Terraform, Bicep, etc.)?',
        'How are environment configurations kept consistent?',
      ]},
      { title: 'Monitoring & Observability', key: 'monitoring', questions: [
        'What metrics are tracked for application health?',
        'How are alerts configured and who responds to them?',
        'Is distributed tracing implemented across services?',
        'How are SLOs/SLIs defined and measured?',
      ]},
      { title: 'Culture & Collaboration', key: 'culture', questions: [
        'How are development and operations teams structured?',
        'What is the process for blameless post-mortems?',
        'How is knowledge shared across teams?',
        'What feedback loops exist between dev and ops?',
      ]},
    ],
  },
  cloud: {
    title: 'Cloud Adoption Assessment',
    description: 'Assess your organization\'s cloud strategy, architecture patterns, and operational readiness.',
    sections: [
      { title: 'Cloud Strategy', key: 'strategy', questions: [
        'What is the defined cloud adoption strategy?',
        'How are workloads evaluated for cloud migration?',
        'What is the multi-cloud or hybrid-cloud approach?',
        'How is cloud spend governed and optimized?',
      ]},
      { title: 'Architecture & Design', key: 'architecture', questions: [
        'How are cloud-native design patterns applied?',
        'What is the approach to microservices vs monoliths?',
        'How is resilience and high availability designed?',
        'What standards exist for API design and governance?',
      ]},
      { title: 'Operations & Governance', key: 'operations', questions: [
        'How are cloud resources tagged and organized?',
        'What policies enforce compliance and guardrails?',
        'How are cost anomalies detected and addressed?',
        'What disaster recovery procedures are in place?',
      ]},
    ],
  },
  default: {
    title: 'Practice Maturity Assessment',
    description: 'Evaluate your team\'s maturity across key engineering practices and identify improvement areas.',
    sections: [
      { title: 'Process & Methodology', key: 'process', questions: [
        'How are development methodologies selected and applied?',
        'What is the process for prioritizing work items?',
        'How are retrospectives conducted and action items tracked?',
        'What metrics are used to measure team velocity?',
      ]},
      { title: 'Quality Engineering', key: 'quality', questions: [
        'What is the automated test coverage percentage?',
        'How are code reviews conducted and enforced?',
        'What static analysis tools are part of the workflow?',
        'How is technical debt tracked and managed?',
      ]},
      { title: 'Knowledge Management', key: 'knowledge', questions: [
        'How is architectural documentation maintained?',
        'What onboarding process exists for new team members?',
        'How are design decisions recorded (ADRs, RFCs)?',
        'What knowledge sharing practices are in place?',
      ]},
    ],
  },
};

const KEYWORD_TO_THEME = {
  security: 'security', secure: 'security', vulnerability: 'security', compliance: 'security',
  cybersecurity: 'security', infosec: 'security', 'zero trust': 'security', penetration: 'security',
  devops: 'devops', cicd: 'devops', 'ci/cd': 'devops', pipeline: 'devops',
  deployment: 'devops', automation: 'devops', sre: 'devops', reliability: 'devops',
  cloud: 'cloud', azure: 'cloud', aws: 'cloud', gcp: 'cloud',
  migration: 'cloud', kubernetes: 'cloud', containers: 'cloud', serverless: 'cloud',
};

// ── Rubric level generators ────────────────────────────────────────────────

function generateRubricLevels(levelCount) {
  const allLevels = [
    { level: 1, label: 'Initial',      description: 'Ad-hoc processes with no formal standards or documentation.' },
    { level: 2, label: 'Developing',   description: 'Some processes defined but inconsistently applied across teams.' },
    { level: 3, label: 'Defined',      description: 'Standardized processes documented and followed organization-wide.' },
    { level: 4, label: 'Managed',      description: 'Processes measured with KPIs and continuously improved based on data.' },
    { level: 5, label: 'Optimizing',   description: 'Industry-leading practices with continuous innovation and automation.' },
  ];
  return allLevels.slice(0, Math.min(levelCount, 5));
}

// ── Theme detection ────────────────────────────────────────────────────────

function detectTheme(prompt) {
  const lower = (prompt || '').toLowerCase();
  for (const [keyword, theme] of Object.entries(KEYWORD_TO_THEME)) {
    if (lower.includes(keyword)) {
      return theme;
    }
  }
  return 'default';
}

// ── Mock generator ─────────────────────────────────────────────────────────

function buildMockAssessment(prompt, options = {}) {
  const {
    sectionCount = 3,
    questionsPerSection = 4,
    rubricLevels = 5,
  } = options;

  const theme = detectTheme(prompt);
  const template = THEME_MAP[theme];
  const rubric = generateRubricLevels(rubricLevels);
  const now = new Date().toISOString();

  // Trim or repeat sections to match requested count
  let sections = template.sections.slice(0, sectionCount);
  while (sections.length < sectionCount) {
    const idx = sections.length;
    sections.push({
      title: `Additional Section ${idx + 1}`,
      key: `additional-${idx + 1}`,
      questions: template.sections[0].questions.slice(0, questionsPerSection),
    });
  }

  // Shape each section into schema format
  sections = sections.map((sec, sIdx) => {
    const questions = sec.questions.slice(0, questionsPerSection).map((qText, qIdx) => ({
      id: uuidv4(),
      key: `q${sIdx + 1}-${qIdx + 1}`,
      text: qText,
      description: '',
      weight: 1,
      rubricLevels: rubric.map(r => ({
        level: r.level,
        label: r.label,
        description: r.description,
      })),
    }));

    // Pad with additional questions if we need more
    while (questions.length < questionsPerSection) {
      const qIdx = questions.length;
      questions.push({
        id: uuidv4(),
        key: `q${sIdx + 1}-${qIdx + 1}`,
        text: `How mature is this practice area? (${qIdx + 1})`,
        description: '',
        weight: 1,
        rubricLevels: rubric.map(r => ({
          level: r.level,
          label: r.label,
          description: r.description,
        })),
      });
    }

    return {
      id: uuidv4(),
      key: sec.key,
      title: sec.title,
      description: `Evaluate practices related to ${sec.title.toLowerCase()}.`,
      weight: 1,
      questions,
    };
  });

  const typeKey = `ai-generated-${Date.now()}`;

  return {
    id: uuidv4(),
    typeKey,
    title: template.title,
    name: template.title,
    description: template.description,
    status: 'draft',
    version: '1.0.0',
    isActive: false,
    isDefault: false,
    metadata: {
      author: 'AI Generator',
      createdAt: now,
      updatedAt: now,
      generatedFrom: prompt,
      theme,
    },
    settings: {
      allowPartialCompletion: true,
      showProgressBar: true,
      requireComments: false,
    },
    sections,
    schemaDefinition: { sections },
  };
}

// ── Public API ──────────────────────────────────────────────────────────────

async function generateAssessment(prompt, options = {}) {
  const useAI = process.env.USE_AI_FOUNDRY === 'true';

  if (useAI) {
    // TODO: Integrate with Azure AI Foundry endpoint
    // const endpoint = process.env.AI_FOUNDRY_ENDPOINT;
    // const apiKey   = process.env.AI_FOUNDRY_KEY;
    // Call the AI model, parse response, return structured assessment
    logger.warn('USE_AI_FOUNDRY is enabled but real AI integration is not yet implemented — falling back to mock');
  }

  // Simulate processing delay (200-600ms)
  const delay = 200 + Math.floor(Math.random() * 400);
  await new Promise(resolve => setTimeout(resolve, delay));

  const startTime = Date.now();
  const assessment = buildMockAssessment(prompt, options);
  const generationTime = Date.now() - startTime + delay;

  return {
    assessment,
    generationTime,
    tokensUsed: Math.floor(800 + Math.random() * 1200),
    model: useAI ? 'azure-ai-foundry' : 'mock-generator',
    theme: assessment.metadata.theme,
  };
}

module.exports = {
  generateAssessment,
  detectTheme,
  buildMockAssessment,
  generateRubricLevels,
  THEME_MAP,
};
