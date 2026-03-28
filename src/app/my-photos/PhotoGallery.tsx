'use client'

import { useEffect, useState } from 'react'

export default function PhotoGallery({ userId }: { userId: string }) {
  const [photos, setPhotos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchPhotos() {
      try {
        const res = await fetch('/api/my-photos')
        if (res.ok) {
          const { data } = await res.json()
          setPhotos(data || [])
        } else {
          console.error("Error fetching photos")
        }
      } catch (error) {
        console.error("Error fetching photos:", error)
      } finally {
        setLoading(false)
      }
    }
    
    fetchPhotos()
  }, [])

  if (loading) {
    return <div className="text-gray-500 text-center py-20 flex flex-col items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-4"></div>
      Loading your memories...
    </div>
  }

  if (photos.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="text-5xl mb-4">📸</div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">No photos found yet</h3>
        <p className="text-gray-500 max-w-md mx-auto">We haven't found your face in any processed event photos yet. Keep an eye out when new events are uploaded!</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {photos.map((photo) => (
        <div key={photo.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden group">
          <div className="aspect-w-4 aspect-h-3 w-full overflow-hidden bg-gray-100 relative">
            <img 
              src={photo.drive_url} 
              alt="Event photo containing you" 
              className="w-full h-56 object-cover group-hover:scale-105 transition-transform duration-500 ease-in-out"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </div>
          <div className="p-4 bg-white relative">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {photo.events?.name || 'Unknown Event'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {photo.events?.date ? new Date(photo.events.date).toLocaleDateString() : ''}
            </p>
            <a href={photo.drive_url} target="_blank" rel="noopener noreferrer" className="absolute right-4 top-4 text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded hover:bg-indigo-100 transition-colors">
              View Original
            </a>
          </div>
        </div>
      ))}
    </div>
  )
}
