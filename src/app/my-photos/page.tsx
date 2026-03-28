import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import PhotoGallery from './PhotoGallery'
import SelfieUploaderClient from './SelfieUploaderClient'

export default async function MyPhotosPage() {
  const session = await getServerSession(authOptions)
  
  if (!session?.user || !(session.user as any).id) {
    redirect('/login')
  }

  const userId = (session.user as any).id

  // Check if user has an embedding (registered face) using raw SQL
  // We MUST cast it to text because Prisma natively cannot deserialize the custom pgvector binary types
  const dbResult = await prisma.$queryRawUnsafe(
    `SELECT face_embedding::text FROM "User" WHERE id = $1`,
    userId
  ) as any[]

  const hasRegisteredFace = dbResult.length > 0 && dbResult[0].face_embedding !== null

  return (
    <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center border-b pb-5 mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Event Photos</h1>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-500 font-medium">{session.user.email || 'User'}</span>
          <form action="/api/auth/signout" method="post">
            <button className="text-sm border border-gray-300 rounded px-3 py-1.5 hover:bg-gray-50 transition-colors font-medium">Sign out</button>
          </form>
        </div>
      </div>

      {!hasRegisteredFace ? (
        <div className="bg-yellow-50 border border-yellow-200 p-8 rounded-xl mb-8 shadow-sm">
          <h2 className="text-xl font-bold text-yellow-800 mb-2">Registration Required</h2>
          <p className="text-sm text-yellow-700 max-w-2xl">
            Please upload a clear selfie to register your face. This is used to find your photos securely across all events.
            We use purely mathematical representations (embeddings) to match you, ensuring your privacy.
          </p>
          <div className="mt-8 bg-white p-6 rounded-lg shadow-sm border border-yellow-100 inline-block w-full max-w-lg">
            <SelfieUploaderClient userId={userId} />
          </div>
        </div>
      ) : (
        <div>
          <div className="bg-green-50 border border-green-200 p-4 rounded-lg mb-8 flex items-center shadow-sm">
            <span className="text-lg mr-3">✅</span>
            <div>
              <p className="text-sm text-green-800 font-semibold">Face Registered Successfully</p>
              <p className="text-xs text-green-700 mt-0.5">We will automatically find your photos in new events.</p>
            </div>
          </div>
          <h2 className="text-2xl font-bold mb-6 text-gray-900 border-b pb-2 inline-block border-indigo-100">Your Gallery</h2>
          <PhotoGallery userId={userId} />
        </div>
      )}
    </div>
  )
}
