// src/lib/utils/syncUtils.ts

/**
 * Placeholder function for resolving data conflicts between local and server versions.
 * Implement custom logic based on application needs (e.g., last-write-wins, specific field merging).
 *
 * NOTE: Firestore's offline persistence handles many data conflicts automatically,
 * typically using a "last write wins" strategy based on server timestamps for document writes.
 * This function is more relevant for complex merge scenarios or resolving conflicts
 * before executing queued *actions* (not just document writes).
 *
 * @param localData The data object from the local cache/offline storage. Expected to have an 'updatedAt' timestamp (number).
 * @param serverData The data object fetched from the server (Firestore). Expected to have an 'updatedAt' timestamp (number).
 * @returns The merged data object based on the defined conflict resolution strategy.
 */
export const resolveConflict = (localData: any, serverData: any): any => {
  console.warn(
    "Using placeholder conflict resolution (last-write-wins based on updatedAt). Firestore handles most document sync conflicts. Implement custom logic here if needed for specific merge rules or offline actions."
  );

  // Basic validation
  if (!localData?.updatedAt || !serverData?.updatedAt) {
    console.warn("Conflict resolution skipped: Missing 'updatedAt' timestamp in local or server data. Defaulting to server data.");
    // Default to server data if timestamps are missing for comparison
    return serverData || localData || {};
  }

  // Example: Last write wins based on timestamp
  if (localData.updatedAt >= serverData.updatedAt) {
    console.log("Conflict resolved: Using local data (newer).");
    return localData;
  } else {
    console.log("Conflict resolved: Using server data (newer).");
    return serverData;
  }

  // Alternative: Field-level merge (more complex)
  /*
  const merged = {
    ...serverData, // Start with server data
    ...localData,  // Overwrite with local data for most fields
    // Explicitly handle specific fields if needed
    // e.g., comments: mergeCommentLists(localData.comments, serverData.comments),
    updatedAt: Math.max(localData.updatedAt, serverData.updatedAt) // Use the latest timestamp
  };
  return merged;
  */
};

// Note: The usage mentioned by the user:
// `await db.collection("estimates").doc(docId).set(data, { merge: true });`
// uses Firestore's built-in field-level merge strategy when writing.
// The `resolveConflict` function above would typically be used *before* writing,
// when you've fetched both local and server versions and need to decide *what* data to write.
// For example, in an offline sync scenario where you manually compare cached data with server data.
