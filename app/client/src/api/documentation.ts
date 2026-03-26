import apiClient from './client';

export interface HelpContent {
  title: string;
  sections: Array<{
    title: string;
    content: string;
    icon?: string;
  }>;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
  order: number;
  category?: string;
}

export interface GuideItem {
  typeKey: string;
  title: string;
  description: string;
  categoryCount: number;
}

export interface GettingStartedItem {
  id: string;
  title: string;
  summary: string;
  icon: string;
  content: string;
}

export const documentationApi = {
  getHelp: () => apiClient.get<HelpContent>('documentation/help').then(r => r.data),
  getFaqs: () => apiClient.get<FaqItem[]>('documentation/faqs').then(r => r.data),
  getGuides: () => apiClient.get<GuideItem[]>('documentation/guides').then(r => r.data),
  getGettingStarted: () => apiClient.get<GettingStartedItem[]>('documentation/getting-started').then(r => r.data),
};

export const faqApi = {
  getAll: () => apiClient.get<FaqItem[]>('admin/faqs').then(r => r.data),
  create: (faq: Omit<FaqItem, 'order'>) => apiClient.post<FaqItem>('admin/faqs', faq).then(r => r.data),
  update: (id: string, faq: Partial<FaqItem>) => apiClient.put<FaqItem>(`admin/faqs/${id}`, faq).then(r => r.data),
  remove: (id: string) => apiClient.delete(`admin/faqs/${id}`).then(r => r.data),
  reorder: (faqs: FaqItem[]) => apiClient.put<FaqItem[]>('admin/faqs', { faqs }).then(r => r.data),
};
