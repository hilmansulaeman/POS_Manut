import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ id: string; sessionId: string }> }
) {
    const { id, sessionId } = await context.params
    const customerId = parseInt(id)
    const sessionDbId = parseInt(sessionId)

    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Pastikan sesi milik customer yang benar
        const session = await prisma.customerSession.findUnique({
            where: { id: sessionDbId },
        })

        if (!session || session.customerId !== customerId) {
            return NextResponse.json(
                { error: 'Sesi tidak ditemukan' },
                { status: 404 }
            )
        }

        await prisma.customerSession.delete({
            where: { id: sessionDbId },
        })

        return NextResponse.json({
            success: true,
            message: 'Sesi berhasil dihapus',
        })
    } catch (error) {
        console.error('Revoke customer session error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
