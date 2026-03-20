import apiClient from './client';

export interface HelpContent {
  title: string;
  sections: Array<{
    title: string;
    content: string;
    icon?: string;
  }>;
}

export const documentationApi = {
  getHelp: () => apiClient.get<HelpContent>('/api/documentation/help').then(r => r.data),
};
