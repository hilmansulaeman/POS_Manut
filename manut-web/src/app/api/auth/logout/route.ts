import { NextResponse } from 'next/server'
import { removeAuthCookie } from '@/lib/auth'

export async function POST() {
    try {
        // Remove auth cookie
        await removeAuthCookie()

        return NextResponse.json({
            success: true,
            message: 'Logout berhasil',
        })
    } catch (error) {
        console.error('Logout error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
