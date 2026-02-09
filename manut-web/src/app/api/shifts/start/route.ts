
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
    try {
        const user = await getCurrentUser(req)
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        // Check if user already has an open shift
        const existingShift = await prisma.shift.findFirst({
            where: {
                cashierId: user.id,
                storeId: user.storeId,
                status: 'OPEN'
            }
        })

        if (existingShift) {
            return NextResponse.json({
                error: 'Anda masih memiliki shift yang belum ditutup',
                shift: existingShift
            }, { status: 400 })
        }

        const body = await req.json()
        const { initialCash } = body

        const shift = await prisma.shift.create({
            data: {
                storeId: user.storeId!,
                cashierId: user.id,
                initialCash: Number(initialCash || 0),
                status: 'OPEN',
                startTime: new Date()
            }
        })

        return NextResponse.json({ success: true, data: shift })

    } catch (error) {
        console.error('Start Shift Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
