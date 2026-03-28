import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  const formData = await request.formData()
  const name = formData.get('name') as string
  const date = formData.get('date') as string

  if (!name || !date) {
    return NextResponse.json({ error: 'Name and date are required' }, { status: 400 })
  }

  const session = await getServerSession(authOptions)

  if (!session?.user || !(session.user as any).id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await prisma.event.create({
      data: {
        name,
        date: new Date(date),
        createdById: (session.user as any).id,
      }
    })

    return NextResponse.redirect(new URL('/admin', request.url), { status: 303 })
  } catch (error) {
    console.error('Failed to create event:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
