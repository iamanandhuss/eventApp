import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions)

  // Verify role/auth
  if (!session?.user) {
    return <div>Unauthorized</div> // Minimal protection for MVP
  }

  // Fetch events using Prisma
  const events = await prisma.event.findMany({
    orderBy: { date: 'desc' }
  })

  return (
    <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center mb-8 border-b pb-4">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Create New Event</h2>
        <form action="/api/admin/events" method="POST" className="flex space-x-4">
          <input 
            type="text" 
            name="name" 
            required 
            placeholder="Event Name" 
            className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-4 py-2 border"
          />
          <input 
            type="date" 
            name="date" 
            required 
            className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-4 py-2 border"
          />
          <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 font-medium">
            Create
          </button>
        </form>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4 text-gray-800">All Events</h2>
        <div className="grid gap-4">
          {events?.map((event: any) => (
            <div key={event.id} className="bg-white p-5 rounded-lg shadow-sm border border-gray-100 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-lg text-gray-800">{event.name}</h3>
                <p className="text-sm text-gray-500">{new Date(event.date).toLocaleDateString()}</p>
              </div>
              <Link 
                href={`/admin/events/${event.id}`}
                className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium px-4 py-2 rounded transition-colors"
              >
                Manage Photos
              </Link>
            </div>
          ))}
          {(!events || events.length === 0) && (
            <div className="text-gray-500 p-8 text-center bg-gray-50 rounded-lg">No events created yet.</div>
          )}
        </div>
      </div>
    </div>
  )
}
