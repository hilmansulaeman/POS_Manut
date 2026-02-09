import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const query = searchParams.get('query')

        if (!query) {
            return NextResponse.json({ success: true, data: [] })
        }

        const customers = await prisma.customer.findMany({
            where: {
                OR: [
                    { name: { contains: query, mode: 'insensitive' } },
                    { phone: { contains: query } },
                    { email: { contains: query, mode: 'insensitive' } }
                ]
            },
            include: {
                loyaltyPoints: true,
                _count: {
                    select: { transactions: true }
                }
            },
            take: 10
        })

        return NextResponse.json({
            success: true,
            data: customers
        })
    } catch (error) {
        console.error('Customer search error:', error)
        return NextResponse.json(
            { error: 'Gagal melakukan pencarian pelanggan' },
            { status: 500 }
        )
    }
}
