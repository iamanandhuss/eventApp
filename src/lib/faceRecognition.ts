import * as faceapi from '@vladmandic/face-api';

let modelsLoaded = false;

export async function loadModels() {
  if (modelsLoaded) return;
  // In Next.js, public directory is served at the root
  const MODEL_URL = '/models';
  
  await Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
  ]);
  
  modelsLoaded = true;
}

/**
 * Extracts a face embedding (128d descriptor) from an HTMLImageElement
 */
export async function getFaceEmbedding(imageElement: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement) {
  await loadModels();
  
  const detection = await faceapi.detectSingleFace(imageElement)
    .withFaceLandmarks()
    .withFaceDescriptor();
    
  if (!detection) {
    throw new Error('No face detected in the image');
  }
  
  return Array.from(detection.descriptor);
}

/**
 * Extracts multiple face embeddings from an image
 */
export async function getAllFaceEmbeddings(imageElement: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement) {
  await loadModels();
  
  const detections = await faceapi.detectAllFaces(imageElement)
    .withFaceLandmarks()
    .withFaceDescriptors();
    
  return detections.map(d => Array.from(d.descriptor));
}
