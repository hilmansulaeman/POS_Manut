import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const { id } = await context.params
    const customerId = parseInt(id)

    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const sessions = await prisma.customerSession.findMany({
            where: {
                customerId: customerId,
                expiresAt: {
                    gt: new Date(), // Hanya sesi yang belum expired
                },
            },
            orderBy: {
                lastActiveAt: 'desc',
            },
        })

        return NextResponse.json({
            success: true,
            data: sessions,
        })
    } catch (error) {
        console.error('Get customer sessions error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
