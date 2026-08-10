/**
 * AI Foundry Service Layer
 * 
 * Abstraction for Azure OpenAI API interaction.
 * In development: uses mock responses
 * In production: integrates with real Azure OpenAI endpoint
 * 
 * @module app/services/ai-foundry-service
 */

// Fallback logger if middleware not available (for service isolation)
const logger = (() => {
  try {
    return require('../middleware/logger');
  } catch {
    return {
      info: (msg, data) => console.log(`[INFO] ${msg}`, data || ''),
      debug: (msg, data) => console.debug(`[DEBUG] ${msg}`, data || ''),
      error: (msg, data) => console.error(`[ERROR] ${msg}`, data || '')
    };
  }
})();

/**
 * AI Foundry Service
 * Handles assessment generation and prompt execution
 */
class AIFoundryService {
  constructor(config = {}) {
    this.endpoint = config.endpoint || process.env.AZURE_OPENAI_ENDPOINT;
    this.apiKey = config.apiKey || process.env.AZURE_OPENAI_API_KEY;
    this.deploymentId = config.deploymentId || process.env.AZURE_OPENAI_DEPLOYMENT_ID || 'gpt-4o';
    this.modelVersion = config.modelVersion || 'gpt-4o';
    this.apiVersion = config.apiVersion || process.env.AZURE_OPENAI_API_VERSION || '2024-10-21';
    const miFlag = config.useManagedIdentity ?? process.env.AZURE_OPENAI_USE_MANAGED_IDENTITY;
    this.useManagedIdentity =
      miFlag === true ||
      miFlag === 'true' ||
      miFlag === '1' ||
      (!this.apiKey && !!this.endpoint);

    // Live mode needs endpoint + (API key OR managed identity)
    this.useMockMode = !this.endpoint || (!this.apiKey && !this.useManagedIdentity);
    this._client = null;

    if (this.useMockMode) {
      logger.info('AIFoundryService initialized in MOCK mode (Azure credentials not configured)');
    } else {
      logger.info('AIFoundryService initialized', {
        endpoint: this.endpoint,
        deploymentId: this.deploymentId,
        auth: this.apiKey ? 'apiKey' : 'managedIdentity'
      });
    }
  }

  /**
   * Generate assessment schema from natural language prompt
   * 
   * @param {string} userPrompt - Natural language description of assessment
   * @returns {Promise<Object>} Generated assessment schema
   */
  async generateAssessmentSchema(userPrompt) {
    if (!userPrompt || typeof userPrompt !== 'string') {
      throw new Error('User prompt must be a non-empty string');
    }

    const systemPrompt = `You are an expert assessment designer.
Given a natural language description, generate a structured assessment schema.
Return ONLY valid JSON matching this format:
{
  "name": "Assessment Title",
  "description": "Brief description",
  "sections": [
    {
      "title": "Section Title",
      "description": "Section description",
      "questions": [
        {
          "id": "q1",
          "text": "Question text",
          "type": "likert|multiple-choice|text|checkbox",
          "options": ["Option 1", "Option 2", ...] // for multiple-choice/checkbox
        }
      ]
    }
  ],
  "rubric": {
    "scoringType": "sum|average|weighted",
    "sections": {
      "Section Title": {
        "weight": 0.5,
        "levels": {
          "low": { "min": 0, "max": 2, "description": "..." },
          "medium": { "min": 3, "max": 6, "description": "..." },
          "high": { "min": 7, "max": 10, "description": "..." }
        }
      }
    }
  }
}`;

    if (this.useMockMode) {
      return this._generateMockAssessmentSchema(userPrompt);
    }

    try {
      const response = await this._callAzureOpenAI(userPrompt, systemPrompt);
      return this._parseAssessmentSchema(response);
    } catch (error) {
      logger.error('Error generating assessment schema from Azure OpenAI', { error, userPrompt });
      throw error;
    }
  }

  /**
   * Execute a custom prompt against the AI model
   * 
   * @param {string} prompt - Prompt text
   * @param {Object} options - Configuration options
   * @returns {Promise<string>} Model response
   */
  async executePrompt(prompt, options = {}) {
    if (!prompt || typeof prompt !== 'string') {
      throw new Error('Prompt must be a non-empty string');
    }

    if (this.useMockMode) {
      return this._generateMockResponse(prompt);
    }

    try {
      return await this._callAzureOpenAI(prompt, options.system || '', options);
    } catch (error) {
      logger.error('Error executing prompt on Azure OpenAI', { error, prompt });
      throw error;
    }
  }

  /**
   * Generate mock assessment schema for development
   * @private
   */
  _generateMockAssessmentSchema(userPrompt) {
    logger.debug('Generating mock assessment schema', { userPrompt });
    
    // Extract keywords to customize mock response
    const keywords = userPrompt.toLowerCase();
    const hasMaturity = keywords.includes('maturity') || keywords.includes('assessment');
    const hasDevOps = keywords.includes('devops') || keywords.includes('infrastructure');
    const hasAI = keywords.includes('ai') || keywords.includes('artificial');

    let assessmentName = 'Custom Assessment';
    let sections = [
      {
        title: 'Foundational Knowledge',
        description: 'Assess core understanding',
        questions: [
          {
            id: 'q1',
            text: 'What is the primary focus area?',
            type: 'multiple-choice',
            options: ['Capability 1', 'Capability 2', 'Capability 3']
          },
          {
            id: 'q2',
            text: 'Rate your current maturity level',
            type: 'likert',
            options: ['Novice', 'Intermediate', 'Advanced', 'Expert']
          }
        ]
      },
      {
        title: 'Practical Application',
        description: 'Assess real-world implementation',
        questions: [
          {
            id: 'q3',
            text: 'Describe your experience with implementation',
            type: 'text'
          },
          {
            id: 'q4',
            text: 'Select applicable tools and practices',
            type: 'checkbox',
            options: ['Tool A', 'Tool B', 'Tool C', 'Tool D']
          }
        ]
      }
    ];

    if (hasMaturity) {
      assessmentName = 'Maturity Assessment';
    }
    if (hasDevOps) {
      assessmentName = 'DevOps Maturity Assessment';
      sections[0].title = 'DevOps Foundations';
      sections[1].title = 'CI/CD & Automation';
    }
    if (hasAI) {
      assessmentName = 'AI & ML Capability Assessment';
    }

    return Promise.resolve({
      name: assessmentName,
      description: `Assessment generated from prompt: "${userPrompt.substring(0, 60)}..."`,
      sections,
      rubric: {
        scoringType: 'weighted',
        sections: {
          'Foundational Knowledge': {
            weight: 0.4,
            levels: {
              low: { min: 0, max: 3, description: 'Limited understanding' },
              medium: { min: 4, max: 7, description: 'Solid foundational knowledge' },
              high: { min: 8, max: 10, description: 'Expert-level understanding' }
            }
          },
          'Practical Application': {
            weight: 0.6,
            levels: {
              low: { min: 0, max: 3, description: 'Minimal real-world application' },
              medium: { min: 4, max: 7, description: 'Moderate practical experience' },
              high: { min: 8, max: 10, description: 'Extensive hands-on expertise' }
            }
          }
        }
      }
    });
  }

  /**
   * Generate mock response for arbitrary prompts
   * @private
   */
  _generateMockResponse(prompt) {
    logger.debug('Generating mock response', { prompt });
    
    const responses = {
      default: `Mock response to: "${prompt.substring(0, 50)}..."\n\nThis is a placeholder response. In production, this would be powered by Azure OpenAI GPT-4o.`,
      generate: `Generated assessment schema based on your prompt.`,
      analyze: `Analysis complete. Key findings: This feature is under development and will provide detailed analysis once Azure OpenAI integration is complete.`,
      summarize: `Summary of your request: The system would summarize content here using AI.`
    };

    const key = Object.keys(responses).find(k => prompt.toLowerCase().includes(k)) || 'default';
    return Promise.resolve(responses[key]);
  }

  /**
   * Lazy Azure OpenAI client (API key or Entra managed identity)
   * @private
   */
  async _getClient() {
    if (this._client) {
      return this._client;
    }

    // eslint-disable-next-line import/no-extraneous-dependencies, global-require
    const { AzureOpenAI } = require('openai');
    const common = {
      endpoint: this.endpoint,
      deployment: this.deploymentId,
      apiVersion: this.apiVersion
    };

    if (this.apiKey && !this.useManagedIdentity) {
      this._client = new AzureOpenAI({ ...common, apiKey: this.apiKey });
      return this._client;
    }

    // eslint-disable-next-line global-require
    const { DefaultAzureCredential, getBearerTokenProvider } = require('@azure/identity');
    const credentialOptions = {};
    if (process.env.AZURE_CLIENT_ID) {
      credentialOptions.managedIdentityClientId = process.env.AZURE_CLIENT_ID;
    }
    const credential = new DefaultAzureCredential(credentialOptions);
    const azureADTokenProvider = getBearerTokenProvider(
      credential,
      'https://cognitiveservices.azure.com/.default'
    );
    this._client = new AzureOpenAI({ ...common, azureADTokenProvider });
    return this._client;
  }

  /**
   * Call Azure OpenAI chat completions
   * @private
   */
  async _callAzureOpenAI(userPrompt, systemPrompt = '', options = {}) {
    const client = await this._getClient();
    const messages = [];
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push({ role: 'user', content: userPrompt });

    const completion = await client.chat.completions.create({
      model: this.deploymentId,
      messages,
      temperature: options.temperature ?? 0.2,
      max_tokens: options.maxTokens ?? 2000
    });

    const content = completion?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Azure OpenAI returned an empty completion');
    }
    return content;
  }

  /**
   * Parse and validate assessment schema from model response
   * @private
   */
  _parseAssessmentSchema(response) {
    try {
      // If response is a string, try to extract JSON
      const jsonMatch = typeof response === 'string' 
        ? response.match(/\{[\s\S]*\}/)
        : null;
      
      const schema = jsonMatch ? JSON.parse(jsonMatch[0]) : response;
      
      // Validate required fields
      if (!schema.name || !schema.sections || !Array.isArray(schema.sections)) {
        throw new Error('Invalid schema: missing required fields');
      }

      return schema;
    } catch (error) {
      logger.error('Error parsing assessment schema', { error, response });
      throw new Error(`Failed to parse assessment schema: ${error.message}`);
    }
  }

  /**
   * Health check: verify connection to AI Foundry
   */
  async healthCheck() {
    if (this.useMockMode) {
      return { status: 'ok', mode: 'mock', message: 'Mock mode active' };
    }

    try {
      await this.executePrompt('Health check');
      return { status: 'ok', mode: 'production', endpoint: this.endpoint };
    } catch (error) {
      return { 
        status: 'unhealthy', 
        mode: 'production', 
        error: error.message,
        endpoint: this.endpoint 
      };
    }
  }
}

module.exports = AIFoundryService;
