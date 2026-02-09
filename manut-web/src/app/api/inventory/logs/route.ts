import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET /api/inventory/logs - Get inventory movement history (audit trail)
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const searchParams = request.nextUrl.searchParams
        const page = parseInt(searchParams.get('page') || '1')
        const limit = parseInt(searchParams.get('limit') || '20')
        const productId = searchParams.get('productId')
        const storeId = searchParams.get('storeId')
        const skip = (page - 1) * limit

        // Build filter
        const where: any = {
            entity: 'Inventory',
            OR: [
                { action: 'INVENTORY_ADJUSTMENT' },
                { action: 'STOCK_DEDUCTION' },
                { action: 'STOCK_ADDITION' },
            ],
        }

        // Get audit logs with filters
        const [logs, total] = await Promise.all([
            prisma.auditLog.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            role: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
                skip,
                take: limit,
            }),
            prisma.auditLog.count({ where }),
        ])

        return NextResponse.json({
            success: true,
            data: logs,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        })
    } catch (error) {
        console.error('Get inventory logs error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch inventory logs' },
            { status: 500 }
        )
    }
}
