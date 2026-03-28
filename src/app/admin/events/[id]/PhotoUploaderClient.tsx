'use client'

import dynamic from 'next/dynamic'

// face-api.js uses browser-only APIs (TextEncoder, etc.)
// ssr:false is only allowed inside 'use client' components in Next.js 15+
const PhotoUploader = dynamic(() => import('./PhotoUploader'), { ssr: false })

export default function PhotoUploaderClient({ eventId }: { eventId: string }) {
  return <PhotoUploader eventId={eventId} />
}
