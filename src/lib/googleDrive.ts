import { google } from 'googleapis';
import { Readable } from 'stream';

// Support both Service Account and OAuth2 Refresh Token
let auth: any;

if (process.env.GOOGLE_DRIVE_REFRESH_TOKEN && process.env.GOOGLE_DRIVE_CLIENT_ID && process.env.GOOGLE_DRIVE_CLIENT_SECRET) {
  // OAuth2 Approach (Personal Gmail Accounts)
  auth = new google.auth.OAuth2(
    process.env.GOOGLE_DRIVE_CLIENT_ID,
    process.env.GOOGLE_DRIVE_CLIENT_SECRET
  );
  auth.setCredentials({
    refresh_token: process.env.GOOGLE_DRIVE_REFRESH_TOKEN
  });
} else {
  // Service Account Approach (Workspace / Shared Drives)
  auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_DRIVE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_DRIVE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/drive.file'],
  });
}

export const drive = google.drive({ version: 'v3', auth });

/**
 * Uploads a file buffer to Google Drive
 * @param fileBuffer The image buffer to upload
 * @param filename The name of the file to save
 * @param mimeType The file mime type (e.g., 'image/jpeg')
 * @returns The uploaded file data (id, webContentLink)
 */
export async function uploadToGoogleDrive(
  fileBuffer: Buffer,
  filename: string,
  mimeType: string
) {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  const hasCredentials = process.env.GOOGLE_DRIVE_CLIENT_EMAIL && process.env.GOOGLE_DRIVE_PRIVATE_KEY && !process.env.GOOGLE_DRIVE_PRIVATE_KEY.includes('your-');

  if (!hasCredentials) {
    console.warn('Google Drive credentials missing or invalid. Returning mock URL.');
    // In a real mock scenario we'd save to public/uploads, 
    // but for now return a generic placeholder that won't break the UI.
    return {
      id: `mock-id-${Date.now()}`,
      webContentLink: `https://via.placeholder.com/600x400.png?text=Mock+Upload+${encodeURIComponent(filename)}`
    };
  }
  
  // Convert buffer to stream
  const stream = new Readable();
  stream.push(fileBuffer);
  stream.push(null);

  try {
    const response = await drive.files.create({
      // Required to allow service accounts to upload to Shared Drives
      supportsAllDrives: true,
      requestBody: {
        name: filename,
        parents: folderId ? [folderId] : undefined,
      },
      media: {
        mimeType,
        body: stream,
      },
      fields: 'id, webViewLink, webContentLink',
    });

    // Make the file public so the app can display it
    if (response.data.id) {
      await drive.permissions.create({
        fileId: response.data.id,
        // Required for files in Shared Drives
        supportsAllDrives: true,
        requestBody: {
          role: 'reader',
          type: 'anyone',
        },
      });
    }

    const driveUrl = response.data.id 
      ? `https://drive.google.com/thumbnail?id=${response.data.id}&sz=w1000`
      : `https://via.placeholder.com/600x400.png?text=Drive+Error`;

    return {
      ...response.data,
      webContentLink: driveUrl
    };
  } catch (error) {
    console.error('Error uploading to Google Drive:', error);
    // Fallback to mock on error to keep app usable
    return {
      id: `error-mock-id-${Date.now()}`,
      webContentLink: `https://via.placeholder.com/600x400.png?text=Drive+Error`
    };
  }
}
