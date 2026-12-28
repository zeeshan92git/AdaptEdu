export type Mode = 'adaptive' | 'static';
export type Role = 'student' | 'teacher';

export interface User { id: string; name: string; email: string; role: Role; mode: Mode }

export interface Topic {
  _id: string; topicId: string; title: string; order: number;
  prerequisites: string[]; description: string; dueDate?: string;
}

export interface Resource {
  _id: string; topicId: string; title: string; url: string;
  type: 'video' | 'article' | 'practice'; source: string; license: string;
  estimatedMinutes: number; difficulty: string; order: number;
  completed?: boolean; helpful?: boolean | null;
}

export interface FocusTopic { topicId: string; score: number; reason: string }

export interface DashboardData {
  mode: Mode;
  layout: {
    widgetOrder: string[];
    focusTopics: FocusTopic[];
    collapsedTopicIds: string[];
    locked: boolean;
    autoPromoteWeak: boolean;
    recap: { active: boolean; topicId?: string | null; resourceId?: string | null; resourceTitle?: string | null; daysAway?: number };
    banner: { active: boolean; message: string };
    canUndo: boolean;
  };
  continueLearning: { topic: Topic; resource: Resource | null } | null | Record<string, unknown>;
  dueSoon: { topicId: string; title: string; dueDate: string }[];
  progressOverview: {
    topicId: string; title: string; order: number; completedResources: number;
    totalResources: number; percent: number; latestScore: number | null; isCompleted: boolean;
  }[];
}

export interface QuizQuestion { _id: string; questionCode: string; text: string; options: string[]; difficulty: string }

export interface QuizFeedback {
  questionId: string; questionCode: string; text: string; options: string[];
  selectedIndex: number | null; correctIndex: number; isCorrect: boolean; explanation: string;
}

export interface QuizResult {
  score: number; correctCount: number; total: number; feedback: QuizFeedback[];
  layoutChanged: boolean; layoutReason: string | null;
}

export interface TeacherOverview {
  classProgress: {
    id: string; name: string; mode: Mode; daysInactive: number | null; resourcesCompleted: number;
    totalResources: number; quizzesTaken: number; averageScore: number | null; weakTopics: string[];
  }[];
  struggling: TeacherOverview['classProgress'];
  topicAverages: { topicId: string; title: string; attempts: number; averageScore: number | null }[];
  topResources: { id: string; title: string; topicId: string; source: string; yes: number; no: number }[];
}
