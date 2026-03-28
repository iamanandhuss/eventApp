'use client'

import { useState, useRef } from 'react'
import { getFaceEmbedding } from '@/lib/faceRecognition'
import { useRouter } from 'next/navigation'

export default function SelfieUploader({ userId }: { userId: string }) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const router = useRouter()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
      setError(null)
    }
  }

  const handleUpload = async () => {
    if (!file || !imgRef.current) return
    
    setLoading(true)
    setError(null)
    
    try {
      // 1. Extract Face Embedding from the image loaded in the DOM
      const embedding = await getFaceEmbedding(imgRef.current)
      
      // 2. Send embedding to server
      const response = await fetch('/api/register-face', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ embedding })
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to register face')
      }
      
      // 3. Success -> Refresh page to show gallery
      router.refresh()
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Failed to extract face. Please ensure your face is clearly visible, well-lit, and front-facing.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center">
      <div className="w-full mb-4 text-center">
        <label className="block text-sm font-medium text-gray-700 mb-4">Select a photo from your device</label>
        <input 
          type="file" 
          accept="image/*" 
          onChange={handleFileChange}
          className="block w-full text-sm text-gray-500
            file:mr-4 file:py-2.5 file:px-4
            file:rounded-full file:border-0
            file:text-sm file:font-semibold
            file:bg-indigo-50 file:text-indigo-700
            hover:file:bg-indigo-100 transition-colors mx-auto max-w-xs"
        />
      </div>

      {file && (
        <div className="mb-4 text-center">
          <div className="relative inline-block mt-4 mb-6 ring-4 ring-indigo-50 rounded-lg overflow-hidden">
            <img 
              ref={imgRef}
              src={URL.createObjectURL(file)} 
              alt="Selfie preview" 
              className="max-w-xs h-auto object-cover max-h-64 rounded shadow-sm"
              crossOrigin="anonymous"
            />
          </div>
          {error && <p className="text-red-700 text-sm mb-4 bg-red-50 border border-red-100 p-3 rounded-md max-w-xs mx-auto">{error}</p>}
          <button
            onClick={handleUpload}
            disabled={loading}
            className="w-full max-w-xs bg-indigo-600 text-white py-2.5 px-6 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            {loading ? 'Analyzing Face...' : 'Register My Face'}
          </button>
        </div>
      )}
    </div>
  )
}
