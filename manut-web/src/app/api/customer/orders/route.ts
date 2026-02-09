import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import { generateTransactionNo } from '@/lib/utils'

const prisma = new PrismaClient()

// Validation schema for order creation
const createOrderSchema = z.object({
    customerName: z.string().min(1),
    customerPhone: z.string().min(8),
    customerEmail: z.string().email().optional(),
    storeId: z.number().int(),
    tableId: z.number().int().optional().nullable(),
    items: z.array(z.object({
        productId: z.number().int(),
        quantity: z.number().int().positive(),
        price: z.number().min(0),
        modifiers: z.array(z.any()).optional()
    })).min(1),
    orderType: z.enum(['DINE_IN', 'TAKEAWAY', 'DELIVERY']),
    notes: z.string().optional(),
    totalAmount: z.number().min(0),
    promotionId: z.number().int().optional().nullable(),
    discount: z.number().min(0).optional().default(0)
})

/**
 * POST /api/customer/orders
 * Create new order from mobile app
 * Can be used for:
 * - Table ordering (QR code scan)
 * - Takeaway pre-order
 * - Delivery order (requires payment integration)
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const validatedData = createOrderSchema.parse(body)

        // Create or find customer
        let customer = await prisma.customer.findFirst({
            where: {
                phone: validatedData.customerPhone
            }
        })

        if (!customer) {
            customer = await prisma.customer.create({
                data: {
                    name: validatedData.customerName,
                    phone: validatedData.customerPhone,
                    email: validatedData.customerEmail || null
                }
            })
        }

        // Calculate totals
        const subtotal = validatedData.items.reduce((sum, item) => {
            const basePrice = item.price * item.quantity
            const modifierPrice = (item.modifiers || []).reduce((modSum: number, mod: any) => {
                return modSum + (Number(mod.price) * item.quantity)
            }, 0)
            return sum + basePrice + modifierPrice
        }, 0)

        // Verify discount doesn't exceed total (Basic check)
        const finalTotal = subtotal - validatedData.discount
        // Note: validatedData.totalAmount typically comes from frontend calculation. 
        // We should ideally rely on backend calc, but for this step we trust frontend slightly or just use calculated.

        // Create transaction
        const transaction = await prisma.$transaction(async (tx) => {
            const transactionNo = generateTransactionNo()

            const newTransaction = await tx.transaction.create({
                data: {
                    transactionNo,
                    customerId: customer!.id,
                    storeId: validatedData.storeId,
                    cashierId: 1, // System user for mobile orders
                    subtotal: subtotal,
                    discount: validatedData.discount,
                    tax: 0,
                    total: finalTotal > 0 ? finalTotal : 0,
                    status: 'PENDING', // Will be COMPLETED after payment
                    tableId: validatedData.tableId,
                    items: {
                        create: validatedData.items.map(item => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            price: item.price,
                            subtotal: item.price * item.quantity,
                            modifiers: item.modifiers || undefined,
                            costPrice: 0 // Will be updated by staff
                        }))
                    },
                    payment: {
                        create: {
                            method: 'E_WALLET', // Default for mobile orders
                            amount: finalTotal > 0 ? finalTotal : 0,
                            status: 'PENDING' // Waiting for payment confirmation
                        }
                    }
                }
            })

            // Update table status if dine-in
            if (validatedData.tableId && validatedData.orderType === 'DINE_IN') {
                await tx.table.update({
                    where: { id: validatedData.tableId },
                    data: { status: 'OCCUPIED' }
                })
            }

            return newTransaction
        })

        return NextResponse.json({
            success: true,
            data: {
                orderId: transaction.id,
                transactionNo: transaction.transactionNo,
                totalAmount: Number(transaction.total),
                status: transaction.status,
                message: 'Order placed successfully! Please proceed to payment.'
            }
        }, { status: 201 })

    } catch (error) {
        if (error instanceof z.ZodError) {
            console.error('Validation error:', JSON.stringify(error.issues, null, 2))
            return NextResponse.json(
                {
                    error: 'Invalid order data',
                    details: error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
                },
                { status: 400 }
            )
        }

        console.error('Customer order error:', error)
        return NextResponse.json(
            {
                error: 'Failed to create order',
                details: error instanceof Error ? error.message : String(error)
            },
            { status: 500 }
        )
    }
}

/**
 * GET /api/customer/orders
 * Get customer orders by phone number
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const phone = searchParams.get('phone')
        const orderId = searchParams.get('orderId')

        if (!phone && !orderId) {
            return NextResponse.json(
                { error: 'Phone number or order ID required' },
                { status: 400 }
            )
        }

        let where: any = {}

        if (orderId) {
            where.id = parseInt(orderId)
        } else if (phone) {
            where.customer = {
                phone: phone
            }
        }

        const orders = await prisma.transaction.findMany({
            where,
            include: {
                items: {
                    include: {
                        product: {
                            select: {
                                name: true,
                                imageUrl: true
                            }
                        }
                    }
                },
                payment: {
                    select: {
                        method: true,
                        amount: true,
                        status: true
                    }
                },
                table: {
                    select: {
                        name: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 20 // Last 20 orders
        })

        return NextResponse.json({
            success: true,
            data: orders.map(order => ({
                id: order.id,
                transactionNo: order.transactionNo,
                status: order.status,
                total: Number(order.total),
                createdAt: order.createdAt,
                table: order.table?.name,
                items: order.items.map(item => ({
                    productName: item.product.name,
                    quantity: item.quantity,
                    price: Number(item.price),
                    modifiers: item.modifiers
                })),
                payment: {
                    method: order.payment?.method,
                    status: order.payment?.status
                }
            }))
        })

    } catch (error) {
        console.error('Get customer orders error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch orders' },
            { status: 500 }
        )
    }
}
