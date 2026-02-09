
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
    try {
        const user = await getCurrentUser(req)
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const shift = await prisma.shift.findFirst({
            where: {
                cashierId: user.id,
                storeId: user.storeId,
                status: 'OPEN'
            },
            include: {
                cashier: { select: { name: true } },
                transactions: {
                    where: { status: 'COMPLETED' },
                    select: { total: true } // Simple aggregation preview
                }
            }
        })

        if (!shift) {
            return NextResponse.json({ success: true, data: null }) // No active shift
        }

        return NextResponse.json({ success: true, data: shift })

    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
