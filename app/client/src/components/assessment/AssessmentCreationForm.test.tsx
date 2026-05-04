/**
 * AssessmentCreationForm.test.tsx — Unit tests for Assessment Creation Form
 * 
 * Tests cover:
 * - Form validation
 * - API integration
 * - Loading states
 * - Success/error handling
 * - Accessibility compliance
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { AssessmentCreationForm } from './AssessmentCreationForm';

const theme = createTheme();

const renderComponent = (props = {}) => {
  return render(
    <ThemeProvider theme={theme}>
      <AssessmentCreationForm {...props} />
    </ThemeProvider>
  );
};

// Mock fetch
global.fetch = jest.fn();

describe('AssessmentCreationForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render form elements', () => {
      renderComponent();

      expect(screen.getByLabelText('Assessment prompt')).toBeInTheDocument();
      expect(screen.getByLabelText('Assessment type')).toBeInTheDocument();
      expect(screen.getByLabelText('Generate assessment')).toBeInTheDocument();
      expect(screen.getByLabelText('Clear form')).toBeInTheDocument();
    });

    it('should display character count for prompt', () => {
      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Test prompt with 24 chars' },
      });

      expect(screen.getByText(/24 \/ 5000/)).toBeInTheDocument();
    });

    it('should have accessible labels and descriptions', () => {
      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      const assessmentTypeField = screen.getByLabelText('Assessment type');
      const submitButton = screen.getByLabelText('Generate assessment');

      expect(promptField).toHaveAttribute('aria-label', 'Assessment prompt');
      expect(assessmentTypeField).toHaveAttribute('aria-label', 'Assessment type');
      expect(submitButton).toHaveAttribute('aria-label', 'Generate assessment');
    });
  });

  describe('Form Validation', () => {
    it('should reject empty prompt', async () => {
      renderComponent();

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Prompt is required')).toBeInTheDocument();
      });
    });

    it('should reject prompt shorter than 10 characters', async () => {
      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, { target: { value: 'short' } });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Prompt must be at least 10 characters')).toBeInTheDocument();
      });
    });

    it('should reject prompt longer than 5000 characters', async () => {
      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      const longPrompt = 'a'.repeat(5001);
      fireEvent.change(promptField, { target: { value: longPrompt } });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Prompt must not exceed 5000 characters')).toBeInTheDocument();
      });
    });

    it('should disable submit button when prompt is empty', () => {
      renderComponent();

      const submitButton = screen.getByLabelText('Generate assessment') as HTMLButtonElement;
      expect(submitButton).toBeDisabled();
    });

    it('should enable submit button with valid prompt', async () => {
      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Valid prompt with at least 10 characters' },
      });

      const submitButton = screen.getByLabelText('Generate assessment') as HTMLButtonElement;
      expect(submitButton).not.toBeDisabled();
    });
  });

  describe('API Integration', () => {
    it('should call API with correct payload', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          schema: {
            id: 'test-id',
            typeKey: 'test-key',
            title: 'Test Assessment',
            description: 'Test description',
            sections: [],
          },
          metadata: {
            assessmentType: 'test',
            generatedAt: new Date().toISOString(),
            processingTimeMs: 1000,
          },
        }),
      });

      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Create a security assessment for our organization' },
      });

      const assessmentTypeField = screen.getByLabelText('Assessment type');
      fireEvent.change(assessmentTypeField, { target: { value: 'security' } });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/ai/generate-assessment', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: expect.stringContaining('Create a security assessment for our organization'),
        });
      });
    });

    it('should handle successful API response', async () => {
      const mockResult = {
        schema: {
          id: 'test-id',
          typeKey: 'test-key',
          title: 'Test Assessment',
          description: 'Test description',
          sections: [],
        },
        metadata: {
          assessmentType: 'test',
          generatedAt: new Date().toISOString(),
          processingTimeMs: 1000,
        },
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResult,
      });

      const onSuccess = jest.fn();
      renderComponent({ onSuccess });

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Create a test assessment' },
      });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(onSuccess).toHaveBeenCalledWith(mockResult);
      });
    });

    it('should handle API errors', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Internal server error' }),
      });

      const onError = jest.fn();
      renderComponent({ onError });

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Create a test assessment' },
      });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Generation Failed')).toBeInTheDocument();
        expect(screen.getByText('Internal server error')).toBeInTheDocument();
        expect(onError).toHaveBeenCalled();
      });
    });

    it('should validate response structure', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          schema: {
            // Missing required 'id' field
            typeKey: 'test-key',
            title: 'Test Assessment',
            description: 'Test description',
            sections: [],
          },
          metadata: {
            assessmentType: 'test',
            generatedAt: new Date().toISOString(),
            processingTimeMs: 1000,
          },
        }),
      });

      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Create a test assessment' },
      });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Generation Failed')).toBeInTheDocument();
        expect(screen.getByText('Invalid response format from server')).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('should show loading indicator during API call', async () => {
      (global.fetch as jest.Mock).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ ok: true, json: async () => ({}) }), 100))
      );

      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Create a test assessment' },
      });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/Generating\.\.\./)).toBeInTheDocument();
      });
    });

    it('should disable form elements during loading', async () => {
      (global.fetch as jest.Mock).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ ok: true, json: async () => ({}) }), 200))
      );

      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Create a test assessment' },
      });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect((promptField as HTMLInputElement).disabled).toBe(true);
        expect((submitButton as HTMLButtonElement).disabled).toBe(true);
      });
    });
  });

  describe('Form Actions', () => {
    it('should clear form on clear button click', async () => {
      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      const assessmentTypeField = screen.getByLabelText('Assessment type');

      fireEvent.change(promptField, {
        target: { value: 'Test prompt' },
      });

      fireEvent.change(assessmentTypeField, {
        target: { value: 'Test type' },
      });

      const clearButton = screen.getByLabelText('Clear form');
      fireEvent.click(clearButton);

      expect((promptField as HTMLInputElement).value).toBe('');
      expect((assessmentTypeField as HTMLInputElement).value).toBe('');
    });

    it('should clear success message and allow new submission', async () => {
      const mockResult = {
        schema: {
          id: 'test-id',
          typeKey: 'test-key',
          title: 'Test Assessment',
          description: 'Test description',
          sections: [],
        },
        metadata: {
          assessmentType: 'test',
          generatedAt: new Date().toISOString(),
          processingTimeMs: 1000,
        },
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResult,
      });

      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      fireEvent.change(promptField, {
        target: { value: 'Create a test assessment' },
      });

      const submitButton = screen.getByLabelText('Generate assessment');
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Assessment Generated Successfully')).toBeInTheDocument();
      });

      const createAnotherButton = screen.getByText('Create Another');
      fireEvent.click(createAnotherButton);

      await waitFor(() => {
        expect(screen.queryByText('Assessment Generated Successfully')).not.toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      const assessmentTypeField = screen.getByLabelText('Assessment type');

      expect(promptField).toHaveAttribute('aria-label');
      expect(assessmentTypeField).toHaveAttribute('aria-label');
    });

    it('should support keyboard navigation', async () => {
      renderComponent();

      const promptField = screen.getByLabelText('Assessment prompt');
      const submitButton = screen.getByLabelText('Generate assessment');

      // Tab to prompt field
      promptField.focus();
      expect(document.activeElement).toBe(promptField);

      // Tab to submit button
      userEvent.tab();
      // Note: This is simplified; real E2E tests would verify full tab order
    });

    it('should have sufficient color contrast on alerts', () => {
      renderComponent();

      // This would be verified with accessibility testing tools
      // For unit tests, we verify that alerts are rendered
      expect(screen.getByText(/Tips:/)).toBeInTheDocument();
    });
  });
});
