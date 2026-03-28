import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export default async function Home() {
  const session = await getServerSession(authOptions)
  const user = session?.user

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center relative overflow-hidden">
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 mt-20"></div>
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 mt-40"></div>
        <div className="absolute -bottom-8 left-1/2 w-96 h-96 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
      </div>

      <div className="z-10 text-center max-w-3xl px-6">
        <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 tracking-tight mb-6 mt-10">
          Find your photos <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">in seconds.</span>
        </h1>
        <p className="text-lg md:text-xl text-gray-600 mb-10 max-w-2xl mx-auto font-medium">
          AI-powered event photo delivery. Just snap a selfie and let our face recognition system automatically find every photo you are in securely.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
          {user ? (
             <Link href="/my-photos" className="w-full sm:w-auto px-8 py-3.5 border border-transparent text-base font-semibold rounded-full shadow-md text-white bg-indigo-600 hover:bg-indigo-700 transition-all hover:scale-105">
               Go to My Photos
             </Link>
          ) : (
            <>
              <Link href="/signup" className="w-full sm:w-auto px-8 py-3.5 border border-transparent text-base font-semibold rounded-full shadow-md text-white bg-indigo-600 hover:bg-indigo-700 transition-all hover:scale-105">
                Get Started
              </Link>
              <Link href="/login" className="w-full sm:w-auto px-8 py-3.5 border border-gray-300 text-base font-semibold rounded-full shadow-sm text-gray-700 bg-white hover:bg-gray-50 transition-all">
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
