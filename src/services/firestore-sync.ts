// services/firestore-sync.ts
import { db, auth } from '@/lib/firebase/config'; // Import db and auth from your config
import type { ProjectFile } from '@/types/project'; // Import ProjectFile type
import { collection, doc, setDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore'; // Import Firestore v9 functions

export class FirestoreSync {
  /**
   * Syncs a local project file to Firestore.
   * Uses setDoc with merge:true to create or update the document.
   * Associates the project with the currently logged-in user.
   *
   * @param project The local ProjectFile object to sync.
   * @returns The updated ProjectFile object, with firestoreSync flag set to true on success.
   * @throws If the user is not authenticated or Firestore is unavailable.
   */
  static async syncProject(project: ProjectFile): Promise<ProjectFile> {
    const currentUser = auth?.currentUser;
    if (!currentUser) {
      throw new Error("User not authenticated. Cannot sync project.");
    }
    if (!db) {
        throw new Error("Firestore database is not available.");
    }

    // Ensure project has a userId associated with it
    const projectDataToSync = {
      ...project,
      userId: currentUser.uid, // Set or overwrite userId
      _firestoreUpdated: serverTimestamp() // Use server timestamp for reliable ordering
    };

    // Remove the potentially client-only firestoreSync flag before saving
    delete projectDataToSync.firestoreSync;

    try {
      const projectRef = doc(db, 'projects', project.id); // Assume project ID is the doc ID
      await setDoc(projectRef, projectDataToSync, { merge: true });

      console.log(`Project ${project.id} synced successfully to Firestore for user ${currentUser.uid}`);
      // Return the original project data but mark sync as true
      return { ...project, firestoreSync: true, modified: new Date() /* Update modified locally */ };
    } catch (error) {
      console.error(`Sync failed for project ${project.id} - queuing for retry`, error);
      // In a real queue system, you'd add this task to the queue here
      // For now, just return the project marked as not synced
      return { ...project, firestoreSync: false };
    }
  }

  /**
   * Retrieves all projects associated with a specific user ID from Firestore.
   *
   * @param userId The Firebase UID of the user whose projects to fetch.
   * @returns A promise that resolves to an array of ProjectFile objects.
   * @throws If the userId is invalid or Firestore is unavailable.
   */
  static async getCloudProjects(userId: string): Promise<ProjectFile[]> {
     if (!userId) {
        throw new Error("User ID is required to fetch cloud projects.");
     }
     if (!db) {
        throw new Error("Firestore database is not available.");
    }

    try {
        const projectsCollectionRef = collection(db, 'projects');
        const q = query(projectsCollectionRef, where('userId', '==', userId));
        const snapshot = await getDocs(q);

        const projects = snapshot.docs.map(d => {
            const data = d.data();
            // Convert Firestore timestamps back to Dates if necessary
            const convertTimestamp = (ts: any): Date => ts?.toDate ? ts.toDate() : (ts instanceof Date ? ts : new Date());

            return {
                ...data,
                id: d.id, // Ensure ID is included
                created: convertTimestamp(data.created),
                modified: convertTimestamp(data.modified),
                 _firestoreUpdated: convertTimestamp(data._firestoreUpdated), // Convert sync timestamp
                firestoreSync: true // Mark as synced since it came from cloud
            } as ProjectFile; // Cast to ProjectFile
        });
        console.log(`Fetched ${projects.length} projects from Firestore for user ${userId}`);
        return projects;
    } catch (error) {
        console.error(`Failed to get cloud projects for user ${userId}:`, error);
        throw error; // Re-throw the error to be handled by the caller
    }
  }
}
