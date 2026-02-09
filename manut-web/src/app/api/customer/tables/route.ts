import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export const dynamic = 'force-dynamic'

// GET /api/customer/tables - List all tables for customer selection
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url)
        const storeId = searchParams.get('storeId')

        // Default to storeId 1 if not provided for now, or error
        // Ideally mobile sends storeId. 
        const targetStoreId = storeId ? parseInt(storeId) : 1

        const tables = await prisma.table.findMany({
            where: {
                storeId: targetStoreId,
                status: 'AVAILABLE' // Only show available tables? Or all?
                // Usually for "Dine In" self-service, maybe only Available matters.
                // But user might be sitting at a table already.
                // Let's list all for now or let them choose.
            },
            orderBy: {
                name: 'asc'
            }
        })

        return NextResponse.json({ success: true, data: tables })

    } catch (error) {
        console.error('List customer tables error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
