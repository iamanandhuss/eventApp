'use client'

import { useState } from 'react'
import { getAllFaceEmbeddings } from '@/lib/faceRecognition'
import { useRouter } from 'next/navigation'

export default function PhotoUploader({ eventId }: { eventId: string }) {
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0, status: '' })
  const router = useRouter()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      setFiles(Array.from(e.target.files))
    }
  }

  // Helper to load image into DOM to get embeddings
  const processImage = (file: File): Promise<number[][]> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.src = URL.createObjectURL(file)
      img.onload = async () => {
        try {
          // get all faces
          const embeddings = await getAllFaceEmbeddings(img)
          URL.revokeObjectURL(img.src)
          resolve(embeddings)
        } catch (e) {
          URL.revokeObjectURL(img.src)
          reject(e)
        }
      }
      img.onerror = () => reject(new Error('Failed to load image'))
    })
  }

  const [errors, setErrors] = useState<string[]>([])

  const handleUpload = async () => {
    if (files.length === 0) return
    
    setUploading(true)
    setErrors([])
    setProgress({ current: 0, total: files.length, status: 'Initializing...' })

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      setProgress({ current: i + 1, total: files.length, status: `Extracting faces from ${file.name}...` })
      
      try {
        // 1. Extract ALL faces from the photo
        let embeddings: number[][] = []
        try {
          embeddings = await processImage(file)
        } catch (faceErr: any) {
          // Face extraction failed — still upload so photo is visible in gallery
          console.warn('Face extraction failed for', file.name, faceErr.message)
          setErrors(prev => [...prev, `⚠️ No face detected in ${file.name}, uploading without matching.`])
        }
        
        // 2. Upload to server regardless
        setProgress({ current: i + 1, total: files.length, status: `Uploading ${file.name}...` })
        const formData = new FormData()
        formData.append('file', file)
        formData.append('eventId', eventId)
        formData.append('embeddings', JSON.stringify(embeddings))

        const res = await fetch('/api/admin/photos/upload', {
          method: 'POST',
          body: formData,
        })

        if (!res.ok) {
          const body = await res.json().catch(() => ({ error: 'Unknown error' }))
          setErrors(prev => [...prev, `❌ Failed to upload ${file.name}: ${body.error}`])
        }
      } catch (err: any) {
        setErrors(prev => [...prev, `❌ Error processing ${file.name}: ${err.message}`])
      }
    }

    setUploading(false)
    setFiles([])
    setProgress({ current: files.length, total: files.length, status: 'Upload complete!' })
    router.refresh()
  }

  return (
    <div>
      <input 
        type="file" 
        multiple 
        accept="image/*" 
        onChange={handleFileChange}
        disabled={uploading}
        className="block w-full text-sm text-gray-500
          file:mr-4 file:py-2.5 file:px-4
          file:rounded-md file:border-0
          file:text-sm file:font-semibold
          file:bg-indigo-50 file:text-indigo-700
          hover:file:bg-indigo-100 transition-colors mb-4 border border-gray-200 rounded-md"
      />
      
      {files.length > 0 && (
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 font-medium disabled:opacity-50 transition-colors w-full sm:w-auto shadow-sm"
        >
          {uploading ? 'Processing...' : `Upload ${files.length} Photos`}
        </button>
      )}

      {uploading && (
        <div className="mt-4 p-5 bg-gray-50 rounded-lg border border-gray-100">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold text-gray-700">Uploading Photos</span>
            <span className="text-sm font-medium text-indigo-600">{Math.round((progress.current / progress.total) * 100)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2 overflow-hidden">
            <div 
              className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300 ease-out" 
              style={{ width: `${(progress.current / progress.total) * 100}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 font-medium tracking-wide">{progress.status}</p>
        </div>
      )}
      
      {!uploading && progress.current > 0 && progress.current === progress.total && (
        <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center shadow-sm">
          <span className="text-green-600 text-xl mr-3">✅</span>
          <div>
            <p className="text-sm font-semibold text-green-800">All photos uploaded and processed successfully.</p>
            <p className="text-xs text-green-700 mt-0.5">They are now available in the event gallery.</p>
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg shadow-sm">
          <p className="text-sm font-semibold text-yellow-800 mb-2">Upload Notes:</p>
          {errors.map((e, i) => (
            <p key={i} className="text-xs text-yellow-700 mb-1">{e}</p>
          ))}
        </div>
      )}
    </div>
  )
}
