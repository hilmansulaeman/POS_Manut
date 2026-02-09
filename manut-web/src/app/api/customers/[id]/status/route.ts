import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function PATCH(
    request: NextRequest,
    context: { params: Promise<{ id: string }> } // Updated to Promise for Next.js 15+ if needed, but usually just { params }
) {
    // Await params if it's a Promise (in newer Next.js versions params is a Promise)
    const { id } = await context.params
    const customerId = parseInt(id)

    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { isBlocked } = body

        if (typeof isBlocked !== 'boolean') {
            return NextResponse.json(
                { error: 'Status isBlocked harus boolean' },
                { status: 400 }
            )
        }

        const customer = await prisma.customer.update({
            where: { id: customerId },
            data: { isBlocked },
        })

        // Jika diblokir, hapus semua sesi aktif
        if (isBlocked) {
            await prisma.customerSession.deleteMany({
                where: { customerId: customerId },
            })
        }

        return NextResponse.json({
            success: true,
            data: customer,
            message: isBlocked ? 'Customer berhasil diblokir' : 'Blokir customer dibuka',
        })
    } catch (error) {
        console.error('Update customer status error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
