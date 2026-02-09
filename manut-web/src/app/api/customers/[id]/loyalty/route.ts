import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const customerId = parseInt(id)

        const logs = await prisma.loyaltyLog.findMany({
            where: { customerId },
            include: {
                transaction: {
                    select: {
                        transactionNo: true,
                        total: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        })

        const balance = await prisma.loyaltyPoints.findUnique({
            where: { customerId }
        })

        return NextResponse.json({
            success: true,
            data: {
                balance: balance?.points || 0,
                logs
            }
        })
    } catch (error) {
        console.error('Loyalty history error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
