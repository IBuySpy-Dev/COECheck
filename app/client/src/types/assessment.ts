export interface AssessmentAuthor {
  userName: string;
  name: string;
  upn: string;
}

export interface Assessment {
  id: string;
  title: string;
  category: string;
  status: 'draft' | 'in-progress' | 'completed' | 'submitted';
  author: string | AssessmentAuthor;
  authorEmail: string;
  created: string;
  lastUpdated: string;
  deleted?: boolean;
  unlockedForEdit?: boolean;
  unlockedBy?: string;
  unlockedAt?: string;
  sections: Record<string, AssessmentSection>;
  schema?: string;
  assessmentType?: string;
}

export interface AssessmentSection {
  title: string;
  scores: Record<string, number>;
}

export interface AssessmentInstance {
  id: string;
  userId: string;
  userDisplayName: string;
  assessmentTypeId: string;
  assessmentTypeKey: string;
  assessmentVersion: string;
  groupId: string | null;
  groupName: string | null;
  status: 'draft' | 'in-progress' | 'completed' | 'submitted';
  startedDate: string;
  lastSavedDate: string;
  completedDate: string | null;
  submittedDate: string | null;
  responses: Record<string, Record<string, number>>;
  scores: {
    overall: number;
    sections: Record<string, number>;
  };
  progress: {
    currentSection: string | null;
    completedSections: string[];
    totalSections: number;
    percentComplete: number;
  };
  metadata: {
    timeSpent: number;
    ipAddress: string;
    userAgent: string;
    sessionId: string;
  };
  deleted?: boolean;
}

export interface AssessmentType {
  id: string;
  title: string;
  description: string;
  schema: string;
  isDefault: boolean;
  isActive: boolean;
  created: string;
  creator: string;
  category?: string;
  sections: AssessmentTypeSection[];
}

export interface AssessmentTypeSection {
  key: string;
  title: string;
  description: string;
}

export interface SuggestedAction {
  title: string;
}

export interface Resource {
  title: string;
  url: string;
  type?: 'documentation' | 'training' | 'tool' | 'video' | 'article';
}

// Options-based schema (NextRung style)
export interface OptionsSchemaItem {
  value: number;
  title: string;
  suggested?: SuggestedAction[];
  suggestedActions?: string[];
  resources: Resource[] | string[];
}

// Levels-based schema (Skills style)
export interface LevelsSchemaItem {
  value: number;
  description: string;
  suggestedActions: string[];
  resources: (Resource | string)[];
}

export interface SchemaSection {
  name?: string;
  description?: string;
  type?: 'levels' | 'options';
  weight?: number;
  // For levels type
  level_0?: LevelsSchemaItem;
  level_100?: LevelsSchemaItem;
  level_200?: LevelsSchemaItem;
  level_300?: LevelsSchemaItem;
  level_400?: LevelsSchemaItem;
  // For options type (array of options)
  [key: string]: OptionsSchemaItem[] | LevelsSchemaItem | string | number | undefined;
}

export interface AssessmentSchema {
  version: number;
  scoring?: {
    type: string;
    scale: {
      min: number;
      max: number;
      normalizeTo: number;
      divideBy: number;
    };
    labels: Record<string, string>;
  };
  values: Record<string, SchemaSection>;
}

/** Extract display name from author (string or object with {userName, name, upn}) */
export function getAuthorName(author: string | AssessmentAuthor | undefined): string {
  if (!author) return 'Unknown';
  if (typeof author === 'string') return author;
  return author.name || author.userName || author.upn || 'Unknown';
}

export interface AssessmentSectionSummary {
  title: string;
  average: number;
  questionCount: number;
  scores: Record<string, number>;
}

export interface AssessmentSummary {
  id: string;
  title: string;
  status: string;
  overallScore: number;
  sections: Record<string, AssessmentSectionSummary>;
  sectionCount: number;
  created: string;
  lastUpdated: string;
}
