import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import PhotoUploaderClient from './PhotoUploaderClient'

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return <div>Unauthorized</div>
  }
  
  const event = await prisma.event.findUnique({
    where: { id }
  })

  if (!event) return <div className="p-10 text-center">Event not found</div>

  const photos = await prisma.photo.findMany({
    where: { eventId: id },
    orderBy: { createdAt: 'desc' }
  })

  return (
    <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 border-b pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{event.name}</h1>
          <p className="text-gray-500 mt-1">{new Date(event.date).toLocaleDateString()}</p>
        </div>
        <a href="/admin" className="text-indigo-600 hover:text-indigo-800 font-medium">← Back to Events</a>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Upload Photos</h2>
        <PhotoUploaderClient eventId={event.id} />
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4 text-gray-800 text-center sm:text-left">Uploaded Photos ({photos?.length || 0})</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {photos?.map((photo: any) => (
            <div key={photo.id} className="relative bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
              <img src={photo.drive_url} alt="Event photo" className="object-cover w-full h-40" loading="lazy" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
