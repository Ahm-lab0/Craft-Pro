// src/services/index.ts
export { ProjectFileService } from './file-service';
export { FirestoreSync } from './firestore-sync';
export { FileManager } from './file-manager'; // Export the new FileManager
// Export new service functions
export { getProject, getAllProjects, createProject, archiveProject, getProjectTasks, getProjectMilestones } from './project-service';
export { getClient, getAllClients, createClient, updateClient, deleteClient } from './client-service';
export { getEstimate, getAllEstimates, createEstimate, updateEstimate, deleteEstimate, isQuoteAccepted } from './estimate-service'; // Renamed getQuote to getEstimate
export { getUserProfile, setUserProfile, updateUserProfile } from './user-service';
// Export existing services
export { getWeather } from './weather';

    