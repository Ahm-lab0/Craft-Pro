// types/project.ts
import type { Timestamp } from 'firebase/firestore'; // Use client-side Timestamp

// --- Structures based on Firestore Model ---

export interface ProjectTask {
  id?: string; // Firestore ID (optional on creation)
  name: string;
  start?: Timestamp | Date; // Allow Date for client-side convenience
  end?: Timestamp | Date;
  progress?: number; // Percentage 0-100
  dependencies?: string[]; // Array of task IDs
  assignee?: string; // User ID
  // Add other task fields if needed
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface ProjectMilestone {
  id?: string; // Firestore ID (optional on creation)
  name: string;
  dueDate?: Timestamp | Date;
  completed?: boolean;
  // Add other milestone fields if needed
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

// Main Project Document structure
export interface Project {
  id?: string; // Firestore ID (optional on creation)
  name: string;
  clientId?: string; // Reference to /clients/{clientId}
  status: "planning" | "active" | "archived" | "execution" | "control" | "closed"; // Added statuses from previous requests
  aiMetadata?: Record<string, any>; // Flexible map for Genkit data
  userId: string; // Added userId field as it's likely needed for rules/queries
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
  startDate?: Timestamp | Date; // Added from previous request
  endDate?: Timestamp | Date;   // Added from previous request
  phases?: Array<{name: string, progress: number}>; // Added from previous request
  // Add members field if managing members directly on the project document
  // members?: string[]; // Array of user IDs
}

// Type for creating a new project (omits ID and timestamps)
export type ProjectCreate = Omit<Project, 'id' | 'createdAt' | 'updatedAt'> & {
   createdAt?: FieldValue; // Use FieldValue for serverTimestamp on create
   updatedAt?: FieldValue;
};

// --- Types for Local File Handling (if still needed) ---

// Define the structure for project data stored locally
export interface ProjectFileData {
  estimates?: any[]; // Consider defining a stricter Estimate type
  tasks?: ProjectTask[]; // Use the defined Task type
  notes?: string;
  clientId?: string;
  status?: Project['status'];
  // Add other project-specific fields synced from Firestore or edited locally
}

// Define the overall structure of the local project file (.cproj)
export interface ProjectFile {
  id: string; // Unique identifier for the project file (matches Firestore ID if synced)
  name: string; // Name of the project
  created: Date; // Date when the project file was created/synced initially
  modified: Date; // Date when the project file was last saved locally
  data: ProjectFileData;
  firestoreSync?: boolean; // Optional flag to track cloud synchronization status
  userId?: string; // Associate with a user for potential cloud sync
  _firestoreUpdated?: Date | Timestamp; // Track last sync time from Firestore
}

// Type for Project Analysis (used in Genkit reporting flow)
export interface ProjectAnalysis {
   projectId: string;
   totalTasks: number;
   completedTasks: number;
   averageTaskDuration?: number; // in days
   milestoneCompletionRate?: number; // percentage
   budgetVariance?: number; // percentage or amount
   // Add other analysis metrics
}

    