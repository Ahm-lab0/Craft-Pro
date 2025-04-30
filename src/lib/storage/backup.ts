import CryptoJS from 'crypto-js';

/**
 * Encrypts data using AES-256.
 *
 * @param data The object to encrypt.
 * @param password The secret key for encryption. Must be strong and managed securely.
 * @returns The encrypted string (ciphertext) or null if encryption fails.
 */
export function encryptData(data: object, password: string): string | null {
  if (!password) {
    console.error('Encryption Error: Password/Secret key is required.');
    return null;
  }
  try {
    const jsonData = JSON.stringify(data);
    return CryptoJS.AES.encrypt(jsonData, password).toString();
  } catch (error) {
    console.error('Encryption failed:', error);
    return null;
  }
}

/**
 * Decrypts data previously encrypted with AES-256.
 *
 * @param ciphertext The encrypted string to decrypt.
 * @param password The secret key used for encryption. Must match the key used to encrypt.
 * @returns The original decrypted object or null if decryption fails.
 */
export function decryptData(ciphertext: string, password: string): object | null {
  if (!password) {
    console.error('Decryption Error: Password/Secret key is required.');
    return null;
  }
  if (!ciphertext) {
     console.error('Decryption Error: Ciphertext cannot be empty.');
    return null;
  }
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, password);
    const decryptedJson = bytes.toString(CryptoJS.enc.Utf8);
    if (!decryptedJson) {
        // This often happens if the password is wrong or the ciphertext is corrupted
        console.error('Decryption Error: Failed to convert decrypted bytes to Utf8 string. Check password or ciphertext integrity.');
        return null;
    }
    return JSON.parse(decryptedJson);
  } catch (error) {
    console.error('Decryption failed:', error);
    // Common causes: wrong password, corrupted ciphertext, non-JSON original data
    return null;
  }
}

// --- Example Usage (Illustrative) ---
/*
// In a component or service where you manage local backups:

import { encryptData, decryptData } from './backup';

const estimatesToSave = [{ id: '1', clientName: 'Test Client', total: 100 }];
const encryptionKey = process.env.NEXT_PUBLIC_ENCRYPTION_KEY; // Fetch from env vars

// --- Saving ---
if (encryptionKey) {
  const encrypted = encryptData(estimatesToSave, encryptionKey);
  if (encrypted) {
    try {
      localStorage.setItem('encryptedEstimatesBackup', encrypted);
      console.log('Estimates backed up securely.');
    } catch (e) {
      console.error('Failed to save encrypted backup to localStorage:', e);
      // Handle storage quota exceeded or other localStorage errors
    }
  } else {
    console.error('Could not encrypt data for backup.');
    // Handle encryption failure (e.g., notify user, log error)
  }
} else {
  console.warn('NEXT_PUBLIC_ENCRYPTION_KEY not set. Backup will not be encrypted.');
  // Optionally save unencrypted backup (less secure) or disable backup
  // try {
  //   localStorage.setItem('unencryptedEstimatesBackup', JSON.stringify(estimatesToSave));
  // } catch(e) { console.error('Failed to save unencrypted backup:', e); }
}


// --- Loading ---
if (encryptionKey) {
  const encryptedBackup = localStorage.getItem('encryptedEstimatesBackup');
  if (encryptedBackup) {
    const decrypted = decryptData(encryptedBackup, encryptionKey);
    if (decrypted) {
      console.log('Decrypted estimates:', decrypted);
      // Use the decrypted data
    } else {
      console.error('Failed to decrypt backup. Data might be corrupted or key incorrect.');
      // Handle decryption failure (e.g., clear corrupted data, notify user)
    }
  } else {
    console.log('No encrypted backup found.');
  }
} else {
   console.warn('NEXT_PUBLIC_ENCRYPTION_KEY not set. Cannot load encrypted backup.');
   // Optionally try loading unencrypted backup if implemented
   // const unencryptedBackup = localStorage.getItem('unencryptedEstimatesBackup');
   // if (unencryptedBackup) { try { const data = JSON.parse(unencryptedBackup); console.log('Loaded unencrypted backup:', data) } catch(e) { console.error('Failed to parse unencrypted backup:', e)} }
}

*/

// --- Security Considerations ---
// 1. Key Management: NEXT_PUBLIC_ENCRYPTION_KEY is exposed client-side.
//    For production, use server-side encryption or user-derived keys for better security.
//    NEVER commit the actual key to version control.
// 2. Storage Security: LocalStorage is not inherently secure. While encryption helps,
//    consider the sensitivity of the data and potential risks.
// 3. Error Handling: Implement robust error handling for encryption/decryption failures.
