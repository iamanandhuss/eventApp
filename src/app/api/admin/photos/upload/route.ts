import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { uploadToGoogleDrive } from '@/lib/googleDrive'

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user || !(session.user as any).id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const eventId = formData.get('eventId') as string
    const embeddingsString = formData.get('embeddings') as string

    if (!file || !eventId) {
      return NextResponse.json({ error: 'Missing file or eventId' }, { status: 400 })
    }

    console.log(`[Upload] File: ${file.name} (${file.type}, ${file.size} bytes), Event: ${eventId}`)

    const embeddings: number[][] = JSON.parse(embeddingsString || '[]')
    console.log(`[Upload] Embeddings detected: ${embeddings.length} face(s)`)

    // 1. Convert File to Buffer for Google Drive
    const buffer = Buffer.from(await file.arrayBuffer())
    console.log(`[Upload] Buffer size: ${buffer.length} bytes`)
    
    // 2. Upload to Google Drive
    console.log(`[Upload] Uploading to Google Drive...`)
    let driveFile: any
    try {
      driveFile = await uploadToGoogleDrive(buffer, file.name, file.type)
      console.log(`[Upload] Drive file created: id=${driveFile.id}, webContentLink=${driveFile.webContentLink}`)
    } catch (driveErr: any) {
      console.error(`[Upload] DRIVE ERROR:`, driveErr?.message || driveErr)
      return NextResponse.json({ error: `Google Drive upload failed: ${driveErr?.message}` }, { status: 500 })
    }

    const isMock = driveFile.id?.startsWith('mock') || driveFile.id?.startsWith('error')
    if (isMock) {
      console.warn(`[Upload] WARNING: Using mock/fallback Drive URL — real Drive upload did not succeed`)
    }

    const driveUrl = driveFile.webContentLink || `https://drive.google.com/uc?id=${driveFile.id}&export=view`

    // 3. Save to Prisma 'Photo'
    const photo = await prisma.photo.create({
      data: {
        eventId,
        drive_url: driveUrl,
        drive_file_id: driveFile.id || 'mock-id',
        uploadedById: (session.user as any).id,
        face_embeddings: embeddings, // Save embeddings JSON
      }
    })

    console.log(`[Upload] Photo saved to DB: id=${photo.id}, url=${driveUrl}`)

    // 4. Perform Face Matching using pgvector
    const MATCH_THRESHOLD = 0.6
    let matchCount = 0

    for (const embedding of embeddings) {
      const embeddingArrayStr = `[${embedding.join(',')}]`
      
      try {
        const matchData = (await prisma.$queryRawUnsafe(
          `SELECT "id", "face_embedding" <-> $1::vector AS distance
           FROM "User"
           WHERE "face_embedding" IS NOT NULL
             AND "face_embedding" <-> $1::vector < $2
           ORDER BY distance ASC
           LIMIT 1`,
          embeddingArrayStr,
          MATCH_THRESHOLD
        )) as any[]

        if (matchData && matchData.length > 0 && matchData[0].id) {
          matchCount++
          const matchedUserId = matchData[0].id
          const distance = matchData[0].distance
          console.log(`[Upload] Face matched to user ${matchedUserId} (distance: ${distance.toFixed(3)})`)

          await prisma.faceMatch.create({
            data: {
              userId: matchedUserId,
              photoId: photo.id,
              confidence_score: 1.0 - distance
            }
          })
        }
      } catch (matchError: any) {
        console.error('[Upload] Match error:', matchError?.message)
        continue
      }
    }

    console.log(`[Upload] Done. ${matchCount}/${embeddings.length} face(s) matched.`)
    return NextResponse.json({ 
      success: true, 
      photoId: photo.id,
      driveId: driveFile.id,
      isMock,
      matchCount
    })
  } catch (error: any) {
    console.error('[Upload] Unexpected error:', error?.message, error?.stack)
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 })
  }
}

