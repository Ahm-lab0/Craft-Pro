// services/file-service.ts
import type { ProjectFile } from '@/types/project'; // Import the ProjectFile type

// Define the type for the File System Access API handles if needed for older TS versions
// Modern TS should have these built-in with 'dom' lib in tsconfig.json
// declare global {
//   interface Window {
//     showOpenFilePicker(options?: any): Promise<FileSystemFileHandle[]>;
//     showSaveFilePicker(options?: any): Promise<FileSystemFileHandle>;
//   }
//   interface FileSystemFileHandle {
//     createWritable(): Promise<FileSystemWritableFileStream>;
//     getFile(): Promise<File>;
//     name: string;
//   }
//   interface FileSystemWritableFileStream {
//     write(data: any): Promise<void>;
//     close(): Promise<void>;
//   }
// }


export class ProjectFileService {
  private static FILE_EXTENSION = '.cproj';

  /**
   * Prompts the user to select a location and saves a new project file.
   * @returns A promise that resolves to the newly created ProjectFile object.
   * @throws If the user cancels the file picker or if saving fails.
   */
  static async createNewProject(): Promise<ProjectFile | null> {
    // Check if the API is available
    if (!window.showSaveFilePicker) {
        console.error("File System Access API (showSaveFilePicker) is not supported in this browser.");
        alert("Your browser does not support the required File System features. Please use a modern browser like Chrome or Edge.");
        return null;
    }

    try {
        const handle = await window.showSaveFilePicker({
        types: [{
            description: 'QuoteCraft Pro Project', // Updated App Name
            accept: {'application/json': [this.FILE_EXTENSION]},
        }],
        suggestedName: `New Project${this.FILE_EXTENSION}`, // Suggest a name
        });

        const newProject: ProjectFile = {
        id: crypto.randomUUID(), // Use built-in crypto for UUID
        name: handle.name.replace(this.FILE_EXTENSION, ''),
        created: new Date(),
        modified: new Date(),
        data: { estimates: [], tasks: [], notes: '' } // Initialize data structure
        };

        await this.saveToDisk(handle, newProject);
        console.log(`New project created and saved: ${handle.name}`);
        return newProject;
    } catch (error: any) {
         // Handle user cancellation gracefully (AbortError)
         if (error.name === 'AbortError') {
            console.log("User cancelled the 'Save File' operation.");
            return null; // Return null if user cancels
         }
         console.error("Error creating new project file:", error);
         alert(`Failed to create project file: ${error.message}`);
         return null; // Return null on other errors
    }
  }

  /**
   * Saves the project data to the specified file handle.
   * @param handle The FileSystemFileHandle to save to.
   * @param project The ProjectFile data to save.
   * @throws If writing to the file fails.
   */
  static async saveToDisk(handle: FileSystemFileHandle, project: ProjectFile) {
    try {
        const writable = await handle.createWritable();
        // Update modified timestamp before saving
        project.modified = new Date();
        await writable.write(JSON.stringify(project, null, 2)); // Pretty print JSON
        await writable.close();
        console.log(`Project saved successfully: ${handle.name}`);
    } catch (error: any) {
        console.error("Error saving project to disk:", error);
        alert(`Failed to save project file: ${error.message}`);
        throw error; // Re-throw error to be handled by caller if needed
    }
  }

  /**
   * Prompts the user to select a project file from disk and opens it.
   * @returns A promise that resolves to the opened ProjectFile object.
   * @throws If the user cancels the file picker or if opening/parsing fails.
   */
  static async openFromDisk(): Promise<{handle: FileSystemFileHandle, project: ProjectFile} | null> {
     // Check if the API is available
    if (!window.showOpenFilePicker) {
        console.error("File System Access API (showOpenFilePicker) is not supported in this browser.");
        alert("Your browser does not support the required File System features. Please use a modern browser like Chrome or Edge.");
        return null;
    }
    try {
        const [handle] = await window.showOpenFilePicker({
        types: [{
            description: 'QuoteCraft Pro Projects', // Updated App Name
            accept: {'application/json': [this.FILE_EXTENSION]},
        }],
        multiple: false, // Ensure only one file can be selected
        });

        const file = await handle.getFile();
        const fileContent = await file.text();
        const projectData = JSON.parse(fileContent) as ProjectFile; // Parse and cast

        // Basic validation (can be enhanced with Zod)
        if (!projectData || typeof projectData !== 'object' || !projectData.id || !projectData.name || !projectData.data) {
            throw new Error("Invalid project file format.");
        }

        // Convert date strings back to Date objects if needed (JSON stringifies dates)
        projectData.created = new Date(projectData.created);
        projectData.modified = new Date(projectData.modified);

        console.log(`Project opened successfully: ${handle.name}`);
        return { handle, project: projectData }; // Return both handle and project data
    } catch (error: any) {
        // Handle user cancellation gracefully (AbortError)
         if (error.name === 'AbortError') {
            console.log("User cancelled the 'Open File' operation.");
            return null; // Return null if user cancels
         }
        console.error("Error opening project file:", error);
        alert(`Failed to open project file: ${error.message}`);
        return null; // Return null on other errors
    }
  }
}

// --- Example Usage (in a client component) ---
/*
import { ProjectFileService } from '@/services/file-service';
import { useState } from 'react';
import type { ProjectFile } from '@/types/project';

function MyProjectComponent() {
  const [currentProject, setCurrentProject] = useState<ProjectFile | null>(null);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null);

  const handleNewProject = async () => {
    const newProject = await ProjectFileService.createNewProject();
    if (newProject) {
      // Need to get the handle back from createNewProject or re-select
      // For simplicity, let's assume we manage the handle elsewhere or re-open
      // setCurrentProject(newProject);
      // setFileHandle(??); // Handle needs to be obtained/managed
      alert(`Project ${newProject.name} created! You might need to open it again to get the handle for saving.`);
    }
  };

  const handleOpenProject = async () => {
    const result = await ProjectFileService.openFromDisk();
    if (result) {
      setCurrentProject(result.project);
      setFileHandle(result.handle); // Store the handle for future saves
      alert(`Project ${result.project.name} opened!`);
    }
  };

  const handleSaveChanges = async () => {
    if (!currentProject || !fileHandle) {
      alert("No project open or file handle not available.");
      return;
    }
    try {
      // Make modifications to currentProject.data here...
      // For example: currentProject.data.notes = "Updated notes";
      await ProjectFileService.saveToDisk(fileHandle, currentProject);
      // Update state if saveToDisk modifies the project (e.g., modified date)
      setCurrentProject({...currentProject, modified: new Date()});
      alert("Project saved successfully!");
    } catch (error) {
      // Error is already alerted in saveToDisk, maybe do additional logging
      console.error("Save failed in component:", error);
    }
  };

  return (
    <div>
      <button onClick={handleNewProject}>New Project</button>
      <button onClick={handleOpenProject}>Open Project</button>
      {currentProject && (
        <button onClick={handleSaveChanges} disabled={!fileHandle}>Save Project</button>
      )}
      {currentProject && <pre>{JSON.stringify(currentProject, null, 2)}</pre>}
    </div>
  );
}
*/

// --- Notes ---
// 1. Browser Support: The File System Access API is supported in modern Chromium-based browsers (Chrome, Edge) and partially in others. Check compatibility (e.g., on MDN) if needed.
// 2. Security: Browsers require user interaction (prompts) for file access. The API cannot access arbitrary files without permission.
// 3. Error Handling: Added basic error handling, including AbortError for user cancellations.
// 4. State Management: In a real app, you'd manage the `currentProject` and `fileHandle` in your application state (e.g., React Context, Zustand, Redux).
// 5. Type Safety: Assumes `ProjectFile` type is defined correctly in `types/project.ts`.
// 6. UUID: Uses `crypto.randomUUID()` which is standard in modern browsers/Node.js.
// 7. JSON Parsing: Includes basic validation after parsing JSON. Consider using Zod for more robust validation if the file format is complex.
