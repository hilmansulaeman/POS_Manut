import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import prisma from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        // Get current user from JWT token
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // Fetch full user data from database
        const user = await prisma.user.findUnique({
            where: { id: currentUser.id },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                storeId: true,
                store: {
                    select: {
                        id: true,
                        name: true,
                        address: true,
                        phone: true,
                    },
                },
                createdAt: true,
            },
        })

        if (!user || !user.isActive) {
            return NextResponse.json(
                { error: 'User tidak ditemukan atau tidak aktif' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            success: true,
            user,
        })
    } catch (error) {
        console.error('Session error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
