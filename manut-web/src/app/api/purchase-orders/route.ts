
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
    try {
        const user = await getCurrentUser(req)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const supplierId = searchParams.get('supplierId')
        const status = searchParams.get('status')
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')

        // Build filter
        const where: any = {
            storeId: user.storeId
        }

        if (supplierId) where.supplierId = parseInt(supplierId)
        if (status) where.status = status

        if (startDate && endDate) {
            where.orderDate = {
                gte: new Date(startDate),
                lte: new Date(endDate)
            }
        }

        const pos = await prisma.purchaseOrder.findMany({
            where,
            include: {
                supplier: true,
                createdByUser: {
                    select: {
                        name: true
                    }
                },
                items: {
                    include: {
                        product: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return NextResponse.json({
            success: true,
            data: pos
        })

    } catch (error) {
        console.error('Fetch PO Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const user = await getCurrentUser(req)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { supplierId, items, notes, expectedDate } = body

        // Validate
        if (!supplierId || !items || items.length === 0) {
            return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
        }

        // Generate PO Number (PO-YYYYMMDD-XXX)
        const today = new Date()
        const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')

        // Count POs today for sequence
        const countToday = await prisma.purchaseOrder.count({
            where: {
                poNumber: {
                    startsWith: `PO-${dateStr}`
                }
            }
        })

        const sequence = (countToday + 1).toString().padStart(3, '0')
        const poNumber = `PO-${dateStr}-${sequence}`

        // Calculate Total
        let totalAmount = 0
        const poItems = items.map((item: any) => {
            const subtotal = Number(item.costPrice) * Number(item.quantity)
            totalAmount += subtotal
            return {
                productId: item.productId,
                quantity: Number(item.quantity),
                unitCost: Number(item.costPrice),
                subtotal: subtotal
            }
        })

        // Create Transaction
        const po = await prisma.purchaseOrder.create({
            data: {
                poNumber,
                storeId: user.storeId!,
                supplierId: Number(supplierId),
                status: 'DRAFT', // Default DRAFT first
                totalAmount,
                notes,
                expectedDate: expectedDate ? new Date(expectedDate) : null,
                createdBy: user.id,
                items: {
                    create: poItems
                }
            },
            include: {
                items: true,
                supplier: true
            }
        })

        return NextResponse.json({
            success: true,
            data: po
        })

    } catch (error) {
        console.error('Create PO Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
