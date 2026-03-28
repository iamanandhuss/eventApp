'use client'

import dynamic from 'next/dynamic'

// face-api.js uses browser-only APIs (TextEncoder, etc.)
// ssr:false is only allowed inside 'use client' components in Next.js 15+
const SelfieUploader = dynamic(() => import('./SelfieUploader'), { ssr: false })

export default function SelfieUploaderClient({ userId }: { userId: string }) {
  return <SelfieUploader userId={userId} />
}
