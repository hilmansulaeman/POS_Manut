import { NextRequest, NextResponse } from 'next/server'
// import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export const dynamic = 'force-dynamic'

// GET /api/tables - List all tables
export async function GET(req: NextRequest) {
    try {
        const user = await getCurrentUser(req)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const tables = await prisma.table.findMany({
            where: {
                storeId: user.storeId
            },
            include: {
                // Include active transaction info if any
                transactions: {
                    where: { status: 'PENDING' },
                    take: 1,
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        transactionNo: true,
                        customer: { select: { name: true } },
                        _count: { select: { items: true } }
                    }
                }
            },
            orderBy: {
                name: 'asc'
            }
        })

        return NextResponse.json({ success: true, data: tables })

    } catch (error) {
        console.error('List tables error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// POST /api/tables - Create new table
export async function POST(req: NextRequest) {
    try {
        const user = await getCurrentUser(req)
        if (!user || user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN' && user.role !== 'MANAGER') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { name, capacity, location } = body

        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 })
        }

        const table = await prisma.table.create({
            data: {
                storeId: user.storeId!,
                name,
                capacity: Number(capacity || 2),
                location,
                status: 'AVAILABLE'
            }
        })

        return NextResponse.json({ success: true, data: table })

    } catch (error) {
        console.error('Create table error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
