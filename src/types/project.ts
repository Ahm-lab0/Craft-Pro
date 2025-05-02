// types/project.ts

// Define the structure for project data, potentially stored locally or synced
export interface ProjectFile {
  id: string; // Unique identifier for the project file
  name: string; // Name of the project
  created: Date; // Date when the project file was created
  modified: Date; // Date when the project file was last modified
  data: {
    estimates: any[]; // Array to hold associated estimate data (consider a stricter type later)
    tasks: any[]; // Array to hold associated task data (consider a stricter type later)
    notes: string; // General notes for the project
    // Add other project-specific fields as needed, e.g., client info, status
    clientId?: string;
    status?: string;
  };
  firestoreSync?: boolean; // Optional flag to track cloud synchronization status
}
