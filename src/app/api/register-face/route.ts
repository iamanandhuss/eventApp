import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    // User ID is attached to session.user in NextAuth callbacks
    if (!session?.user || !(session.user as any).id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const userId = (session.user as any).id

    const { embedding } = await request.json()

    if (!embedding || !Array.isArray(embedding) || embedding.length !== 128) {
      return NextResponse.json({ error: 'Invalid face embedding from client' }, { status: 400 })
    }

    // Convert numeric array to string format for pgvector '[0.12, 0.45, ...]'
    const embeddingString = `[${embedding.join(',')}]`

    // Update user record with the embedding so they can be matched
    // We use Prisma raw query for pgvector operations
    await prisma.$executeRawUnsafe(
      `UPDATE "User" SET face_embedding = $1::vector WHERE id = $2`,
      embeddingString,
      userId
    )

    // --- NEW: Backfill Matching ---
    // Scan all photos with stored embeddings to find matches for this new user face
    console.log(`[Backfill] Starting for user ${userId}`)
    
    // Using raw query to bypass Prisma Client sync issues with the new column
    const photosWithEmbeddings = (await prisma.$queryRawUnsafe(
      `SELECT id, face_embeddings FROM "Photo" WHERE face_embeddings IS NOT NULL`
    )) as any[]

    const MATCH_THRESHOLD = 0.6
    let matchesFound = 0

    // Simple Euclidean distance function since we have numeric arrays
    const calculateDistance = (e1: number[], e2: number[]) => {
      let sum = 0
      for (let i = 0; i < e1.length; i++) {
        sum += Math.pow(e1[i] - e2[i], 2)
      }
      return Math.sqrt(sum)
    }

    for (const photo of photosWithEmbeddings) {
      const storedEmbeddings = (photo.face_embeddings as any[]) || []
      let matchedInThisPhoto = false

      for (const photoEmbedding of storedEmbeddings) {
        if (!Array.isArray(photoEmbedding)) continue
        
        const dist = calculateDistance(embedding, photoEmbedding)
        if (dist < MATCH_THRESHOLD) {
          matchedInThisPhoto = true
          break
        }
      }

      if (matchedInThisPhoto) {
        matchesFound++
        // Create match if it doesn't exist
        await prisma.faceMatch.upsert({
          where: {
            userId_photoId: {
              userId: userId,
              photoId: photo.id
            }
          },
          update: {},
          create: {
            userId: userId,
            photoId: photo.id,
            confidence_score: 1.0 // Simple score
          }
        })
      }
    }

    console.log(`[Backfill] Completed. Found ${matchesFound} match(es).`)

    return NextResponse.json({ success: true, matchesFound })
  } catch (error: any) {
    console.error('Server error registering face:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

