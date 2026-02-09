import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const limit = parseInt(searchParams.get('limit') || '20')
        const offset = parseInt(searchParams.get('offset') || '0')
        const status = searchParams.get('status') // OPEN, CLOSED, or all

        const whereClause: any = {
            storeId: user.storeId
        }

        if (status) {
            whereClause.status = status
        }

        // Fetch shifts with relations
        const shifts = await prisma.shift.findMany({
            where: whereClause,
            take: limit,
            skip: offset,
            orderBy: {
                startTime: 'desc'
            },
            include: {
                cashier: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                _count: {
                    select: {
                        transactions: true
                    }
                }
            }
        })

        const totalShifts = await prisma.shift.count({
            where: whereClause
        })

        return NextResponse.json({
            success: true,
            data: {
                shifts,
                pagination: {
                    total: totalShifts,
                    limit,
                    offset,
                    hasMore: offset + limit < totalShifts
                }
            }
        })

    } catch (error) {
        console.error('Fetch shifts error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
