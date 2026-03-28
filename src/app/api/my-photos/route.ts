import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user || !(session.user as any).id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id

    // Fetch photos that have a FaceMatch for this user
    const matchedPhotos = await prisma.faceMatch.findMany({
      where: {
        userId: userId
      },
      include: {
        photo: {
          include: {
            event: {
              select: {
                name: true,
                date: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Format the response to match what the frontend expects
    const formattedPhotos = matchedPhotos.map((match: any) => ({
      id: match.photo.id,
      drive_url: match.photo.drive_url,
      events: {
        name: match.photo.event.name,
        date: match.photo.event.date
      }
    }))

    return NextResponse.json({ data: formattedPhotos })
  } catch (error) {
    console.error('Error fetching photos:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
