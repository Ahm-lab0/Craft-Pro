// __tests__/services/project-service.test.ts
import { getProject, createProject, archiveProject, getAllProjects } from "@/services/project-service";
import { db, auth } from '@/lib/firebase/config'; // Mock this dependency
import { collection, doc, getDoc, addDoc, updateDoc, serverTimestamp, query, where, getDocs, Timestamp } from 'firebase/firestore';

// --- Mock Firebase Client SDK ---
// We mock the functions used by the service layer
jest.mock('@/lib/firebase/config', () => ({
  db: {
    // Mock methods used by project-service
    collection: jest.fn(),
    doc: jest.fn(),
  },
  auth: {
    // Mock currentUser or necessary auth properties
    currentUser: {
      uid: 'test-user-id',
      // emailVerified: true, // Add other needed props
      // getIdToken: jest.fn().mockResolvedValue('mock-id-token'),
    },
  },
}));

// Mock specific Firestore functions
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  getDocs: jest.fn(),
  serverTimestamp: jest.fn(() => ({ // Mock serverTimestamp to return a placeholder
      _type: 'serverTimestamp' // Or return a specific Date object for testing
  })),
   Timestamp: { // Mock Timestamp.fromDate if needed by your logic/types
     fromDate: jest.fn((date) => ({
        toDate: () => date, // Mock toDate() to return the original Date
        // Add seconds/nanoseconds if your code relies on them
        seconds: Math.floor(date.getTime() / 1000),
        nanoseconds: (date.getTime() % 1000) * 1e6,
     })),
     now: jest.fn(() => ({ toDate: () => new Date() })) // Mock Timestamp.now()
   }
}));


// --- Test Suite ---
describe("Project Service", () => {

  // Reset mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
    // Provide default mock implementations for Firestore functions
     (collection as jest.Mock).mockReturnValue({ path: 'mock-collection' }); // Return simple object for chaining
     (doc as jest.Mock).mockImplementation((db, path, id) => ({ path: `${path}/${id}` })); // Mock doc path creation
     (serverTimestamp as jest.Mock).mockReturnValue('mock-server-timestamp'); // Return placeholder
  });

  // --- Test getProject ---
  test("getProject fetches project correctly", async () => {
    const mockProjectData = {
      name: "Test Project 1",
      status: "active",
      userId: "test-user-id",
      createdAt: Timestamp.fromDate(new Date()), // Use mocked Timestamp
      // Add other fields as needed
    };
    const mockDocSnap = {
      exists: () => true,
      id: "proj1",
      data: () => mockProjectData,
    };
    (getDoc as jest.Mock).mockResolvedValue(mockDocSnap); // Mock getDoc response

    const project = await getProject("proj1");

    expect(getDoc).toHaveBeenCalledWith({ path: 'projects/proj1' }); // Check if doc was called correctly
    expect(project).toBeDefined();
    expect(project?.id).toBe("proj1");
    expect(project?.name).toBe("Test Project 1");
    expect(project?.userId).toBe("test-user-id");
  });

  test("getProject returns null if project not found", async () => {
    const mockDocSnap = { exists: () => false };
    (getDoc as jest.Mock).mockResolvedValue(mockDocSnap);

    const project = await getProject("nonexistent-proj");

    expect(getDoc).toHaveBeenCalledWith({ path: 'projects/nonexistent-proj' });
    expect(project).toBeNull();
  });

   // --- Test getAllProjects ---
   test("getAllProjects fetches projects for the user", async () => {
       const mockProject1 = { name: "Project A", userId: "test-user-id", createdAt: Timestamp.now() };
       const mockProject2 = { name: "Project B", userId: "test-user-id", createdAt: Timestamp.now() };
       const mockDocs = [
           { id: 'projA', data: () => mockProject1 },
           { id: 'projB', data: () => mockProject2 },
       ];
       const mockQuerySnapshot = {
           docs: mockDocs,
           empty: false,
           size: mockDocs.length,
       };
        (getDocs as jest.Mock).mockResolvedValue(mockQuerySnapshot);

       const projects = await getAllProjects("test-user-id");

       expect(query).toHaveBeenCalled(); // Check if query was constructed
       expect(where).toHaveBeenCalledWith("userId", "==", "test-user-id");
       expect(getDocs).toHaveBeenCalled();
       expect(projects).toHaveLength(2);
       expect(projects[0].name).toBe("Project A");
       expect(projects[1].name).toBe("Project B");
   });


  // --- Test createProject ---
  test("createProject adds a new project", async () => {
    const newProjectData = {
      name: "New Awesome Project",
      clientId: "client-abc",
      userId: "test-user-id", // Ensure userId is included
      status: "planning" as const, // Ensure status matches type
      // Add other required fields based on ProjectCreate type
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000 * 7), // 7 days later
      phases: [],
    };
    const mockDocRef = { id: "newProj123" };
    (addDoc as jest.Mock).mockResolvedValue(mockDocRef); // Mock addDoc response

    const projectId = await createProject(newProjectData);

    expect(addDoc).toHaveBeenCalledWith(
        { path: 'mock-collection' }, // From the collection mock
        expect.objectContaining({
            ...newProjectData,
            createdAt: 'mock-server-timestamp', // Check if serverTimestamp mock is used
            updatedAt: 'mock-server-timestamp',
        })
    );
    expect(projectId).toBe("newProj123");
  });

   // --- Test archiveProject ---
   test("archiveProject updates project status", async () => {
     const projectIdToArchive = "proj-to-archive";
     (updateDoc as jest.Mock).mockResolvedValue(undefined); // Mock updateDoc success

     await archiveProject(projectIdToArchive);

     expect(updateDoc).toHaveBeenCalledWith(
       { path: `projects/${projectIdToArchive}` }, // From the doc mock
       {
         status: "archived",
         updatedAt: 'mock-server-timestamp', // Check if serverTimestamp mock is used
       }
     );
   });

   // --- Test Edge Cases / Errors ---
   test("getProject throws error if Firestore is unavailable", async () => {
       // Simulate db being undefined (e.g., initialization failed)
       jest.mock('@/lib/firebase/config', () => ({ db: undefined, auth: { currentUser: { uid: 'test-user-id' } } }));
       // Re-import the service to get the version with undefined db
       const { getProject: getProjectError } = await import('@/services/project-service');

       await expect(getProjectError("proj1")).rejects.toThrow("Firestore is not initialized.");
       // Restore mock for other tests
       jest.unmock('@/lib/firebase/config');
       jest.mock('@/lib/firebase/config', () => ({ db: {}, auth: { currentUser: { uid: 'test-user-id' } } })); // Restore basic mock
   });

    test("createProject throws error if user is not authenticated", async () => {
       // Simulate unauthenticated user
       jest.mock('@/lib/firebase/config', () => ({ db: {}, auth: { currentUser: null } }));
       const { createProject: createProjectError } = await import('@/services/project-service');

       const projectData = { name: "Test", userId: "some-id", status: "planning" as const, startDate: new Date(), endDate: new Date(), phases: [] };
       await expect(createProjectError(projectData)).rejects.toThrow("User must be authenticated to create a project.");

       // Restore mock
       jest.unmock('@/lib/firebase/config');
       jest.mock('@/lib/firebase/config', () => ({ db: {}, auth: { currentUser: { uid: 'test-user-id' } } }));
   });

});

    