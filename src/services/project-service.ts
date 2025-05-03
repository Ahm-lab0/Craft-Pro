// src/services/project-service.ts
'use server'; // Mark as server-only if using Firebase Admin SDK

// Use client SDK imports for now, switch to admin if needed for server actions/API routes
import { db, auth } from "@/lib/firebase/config"; // Use client SDK
import {
  collection,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  deleteDoc, // Added for potential future use
  Timestamp // Import Timestamp for type checking/conversion
} from "firebase/firestore";
import type { Project, ProjectCreate, ProjectTask, ProjectMilestone } from "@/types/project"; // Import Project types

// --- Helper function to convert Timestamps ---
const convertTimestampToDate = (timestamp: any): Date | undefined => {
    if (!timestamp) return undefined;
    if (timestamp instanceof Date) return timestamp;
    if (timestamp instanceof Timestamp) return timestamp.toDate(); // Firebase Client SDK Timestamp
    // Add check for Admin SDK Timestamp if necessary (won't happen in client components)
    // if (typeof timestamp === 'object' && timestamp !== null && typeof timestamp.toDate === 'function') return timestamp.toDate();
    return undefined; // Return undefined for invalid formats
};

/**
 * Fetches a single project document by its ID.
 * Assumes client-side execution.
 *
 * @param projectId The ID of the project to fetch.
 * @returns A promise resolving to the Project object or null if not found.
 * @throws If Firestore is unavailable or query fails.
 */
export const getProject = async (projectId: string): Promise<Project | null> => {
  if (!db) throw new Error("Firestore is not initialized.");
  if (!projectId) throw new Error("Project ID is required.");

  try {
    const docRef = doc(db, "projects", projectId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      console.log("Project not found:", projectId);
      return null;
    }

    const data = docSnap.data();
    const project: Project = {
      id: docSnap.id,
      name: data.name,
      clientId: data.clientId,
      status: data.status,
      aiMetadata: data.aiMetadata,
      userId: data.userId,
      createdAt: convertTimestampToDate(data.createdAt),
      updatedAt: convertTimestampToDate(data.updatedAt),
      startDate: convertTimestampToDate(data.startDate),
      endDate: convertTimestampToDate(data.endDate),
      phases: data.phases,
    };
    return project;
  } catch (error: any) {
     console.error(`Error fetching project ${projectId}:`, error);
     throw new Error(`Failed to fetch project: ${error.message}`);
  }
};

/**
 * Fetches all projects belonging to the currently authenticated user.
 * Assumes client-side execution.
 *
 * @returns A promise resolving to an array of Project objects.
 * @throws If user is not authenticated, Firestore is unavailable, or query fails.
 */
export const getAllProjects = async (userId: string): Promise<Project[]> => {
    if (!db) throw new Error("Firestore is not initialized.");
    if (!userId) throw new Error("User ID is required to fetch projects.");


    try {
        const projectsQuery = query(
        collection(db, "projects"),
        where("userId", "==", userId) // Filter by user ID
        // Optionally add orderBy('createdAt', 'desc')
        );
        const querySnapshot = await getDocs(projectsQuery);

        const projects: Project[] = querySnapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
            id: docSnap.id,
            name: data.name,
            clientId: data.clientId,
            status: data.status,
            aiMetadata: data.aiMetadata,
            userId: data.userId,
            createdAt: convertTimestampToDate(data.createdAt),
            updatedAt: convertTimestampToDate(data.updatedAt),
            startDate: convertTimestampToDate(data.startDate),
            endDate: convertTimestampToDate(data.endDate),
            phases: data.phases,
            };
        });
        return projects;
    } catch (error: any) {
        console.error(`Error fetching projects for user ${userId}:`, error);
        throw new Error(`Failed to fetch projects: ${error.message}`);
    }
};


/**
 * Creates a new project document in Firestore.
 * Assumes client-side execution and requires an authenticated user.
 *
 * @param project The project data to create (excluding ID, timestamps). Must include userId.
 * @returns A promise resolving to the ID of the newly created project.
 * @throws If user is not authenticated, Firestore is unavailable, or write fails.
 */
export const createProject = async (project: ProjectCreate): Promise<string> => {
  if (!db) throw new Error("Firestore is not initialized.");
  if (!auth?.currentUser?.uid) throw new Error("User must be authenticated to create a project.");
   if (!project.userId || project.userId !== auth.currentUser.uid) {
       throw new Error("Project data must include the correct authenticated user ID.");
   }

  try {
    const projectsCollection = collection(db, "projects");
    const docRef = await addDoc(projectsCollection, {
      ...project,
      createdAt: serverTimestamp(), // Use server timestamp
      updatedAt: serverTimestamp()  // Use server timestamp
    });
    console.log(`Project created with ID: ${docRef.id}`);
    return docRef.id;
  } catch (error: any) {
      console.error("Error creating project:", error);
      throw new Error(`Failed to create project: ${error.message}`);
  }
};

/**
 * Updates the status of a project to "archived".
 * Assumes client-side execution.
 *
 * @param projectId The ID of the project to archive.
 * @returns A promise that resolves when the update is complete.
 * @throws If Firestore is unavailable or update fails.
 */
export const archiveProject = async (projectId: string): Promise<void> => {
   if (!db) throw new Error("Firestore is not initialized.");
   if (!projectId) throw new Error("Project ID is required to archive.");

  try {
    const projectRef = doc(db, "projects", projectId);
    await updateDoc(projectRef, {
      status: "archived",
      updatedAt: serverTimestamp() // Update timestamp
    });
    console.log(`Project ${projectId} archived.`);
  } catch (error: any) {
      console.error(`Error archiving project ${projectId}:`, error);
      throw new Error(`Failed to archive project: ${error.message}`);
  }
};

// --- Functions for Subcollections (Tasks, Milestones) ---

/**
 * Fetches all tasks for a given project.
 * @param projectId The ID of the parent project.
 * @returns A promise resolving to an array of ProjectTask objects.
 */
export const getProjectTasks = async (projectId: string): Promise<ProjectTask[]> => {
    if (!db) throw new Error("Firestore is not initialized.");
    if (!projectId) throw new Error("Project ID is required to fetch tasks.");

    try {
        const tasksQuery = query(
            collection(db, "projects", projectId, "tasks"),
            orderBy("start", "asc") // Example ordering
        );
        const querySnapshot = await getDocs(tasksQuery);
        return querySnapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data(),
            start: convertTimestampToDate(docSnap.data().start),
            end: convertTimestampToDate(docSnap.data().end),
            createdAt: convertTimestampToDate(docSnap.data().createdAt),
            updatedAt: convertTimestampToDate(docSnap.data().updatedAt),
        } as ProjectTask));
    } catch (error: any) {
        console.error(`Error fetching tasks for project ${projectId}:`, error);
        throw new Error(`Failed to fetch tasks: ${error.message}`);
    }
};

/**
 * Fetches all milestones for a given project.
 * @param projectId The ID of the parent project.
 * @returns A promise resolving to an array of ProjectMilestone objects.
 */
export const getProjectMilestones = async (projectId: string): Promise<ProjectMilestone[]> => {
     if (!db) throw new Error("Firestore is not initialized.");
     if (!projectId) throw new Error("Project ID is required to fetch milestones.");

    try {
        const milestonesQuery = query(
            collection(db, "projects", projectId, "milestones"),
            orderBy("dueDate", "asc") // Example ordering
        );
        const querySnapshot = await getDocs(milestonesQuery);
        return querySnapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data(),
            dueDate: convertTimestampToDate(docSnap.data().dueDate),
            createdAt: convertTimestampToDate(docSnap.data().createdAt),
            updatedAt: convertTimestampToDate(docSnap.data().updatedAt),
        } as ProjectMilestone));
    } catch (error: any) {
        console.error(`Error fetching milestones for project ${projectId}:`, error);
        throw new Error(`Failed to fetch milestones: ${error.message}`);
    }
};

// Add functions for creating/updating/deleting tasks and milestones as needed.
// Example:
// export const createTask = async (projectId: string, taskData: Omit<ProjectTask, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => { ... }
// export const updateTaskProgress = async (projectId: string, taskId: string, progress: number): Promise<void> => { ... }

// Consider adding a hook for real-time updates (e.g., useProjectData)
// This example uses one-time fetches. For real-time, use onSnapshot within a hook.
export function useProject(projectId: string): { project: Project | null; loading: boolean; error: Error | null } {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!db || !projectId) {
        setLoading(false);
        setError(new Error("Project ID or Firestore DB not available."));
        return;
    }
    setLoading(true);
    setError(null);

    const projectRef = doc(db, "projects", projectId);
    const unsubscribe = onSnapshot(projectRef, (docSnap) => {
      if (docSnap.exists()) {
         const data = docSnap.data();
         setProject({
            id: docSnap.id,
            name: data.name,
            clientId: data.clientId,
            status: data.status,
            aiMetadata: data.aiMetadata,
            userId: data.userId,
            createdAt: convertTimestampToDate(data.createdAt),
            updatedAt: convertTimestampToDate(data.updatedAt),
            startDate: convertTimestampToDate(data.startDate),
            endDate: convertTimestampToDate(data.endDate),
            phases: data.phases,
         });
         setError(null);
      } else {
        setProject(null);
        setError(new Error("Project not found."));
      }
       setLoading(false);
    }, (err) => {
        console.error(`Error listening to project ${projectId}:`, err);
        setError(err);
        setProject(null);
        setLoading(false);
    });

    return () => unsubscribe(); // Cleanup listener
  }, [projectId]);

  return { project, loading, error };
}

    