import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
// import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { PrismaClient } from '@prisma/client'
import { parsePaginationParams, createPaginatedResponse } from '@/lib/api-helpers'
import { generateTransactionNo } from '@/lib/utils'

const prisma = new PrismaClient()

export const dynamic = 'force-dynamic'
export const revalidate = 0

// Transaction creation schema
const createTransactionSchema = z.object({
    customerId: z.number().int().optional().nullable(),
    customerName: z.string().optional(),
    customerPhone: z.string().optional(),
    items: z.array(z.object({
        productId: z.number().int(),
        quantity: z.number().int().positive(),
        price: z.coerce.number().positive(),
        modifiers: z.array(z.any()).optional().nullable(),
    })).min(1, 'Minimal 1 item harus ada'),
    subtotal: z.coerce.number().optional(),
    discount: z.coerce.number().min(0).optional(),
    tax: z.coerce.number().min(0).optional(),
    total: z.coerce.number().optional(),
    paymentMethod: z.enum(['CASH', 'DEBIT_CARD', 'CREDIT_CARD', 'E_WALLET', 'BANK_TRANSFER', 'QRIS']),
    paymentAmount: z.coerce.number().optional(),
    pointsRedeemed: z.coerce.number().int().min(0).optional(),
    pointsValue: z.coerce.number().min(0).optional(),
    promotionId: z.number().int().optional().nullable(),
    promoDiscount: z.coerce.number().min(0).optional(),
    shiftId: z.number().int().optional().nullable(),
    tableId: z.number().int().optional().nullable(),
})

// GET /api/transactions - List transactions with pagination
export async function GET(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const { searchParams } = new URL(request.url)
        const { skip, take, page, limit } = parsePaginationParams(searchParams)

        // Get filter parameters
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')
        const status = searchParams.get('status')
        const cashierId = searchParams.get('cashierId')

        // Build where clause
        const where: any = {}

        // Filter by store for non-super admin
        if (currentUser.role !== 'SUPER_ADMIN' && currentUser.storeId) {
            where.storeId = currentUser.storeId
        }

        if (startDate) {
            where.createdAt = {
                ...where.createdAt,
                gte: new Date(startDate),
            }
        }

        if (endDate) {
            const end = new Date(endDate)
            end.setHours(23, 59, 59, 999)
            where.createdAt = {
                ...where.createdAt,
                lte: end,
            }
        }

        if (status) {
            where.status = status
        }

        if (cashierId) {
            where.cashierId = parseInt(cashierId)
        }

        // Get transactions with pagination
        const [transactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where,
                include: {
                    customer: {
                        select: {
                            id: true,
                            name: true,
                            phone: true,
                        },
                    },
                    cashier: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                    store: {
                        select: {
                            id: true,
                            name: true,
                            address: true,
                            phone: true,
                            receiptFooter: true,
                        },
                    },
                    items: {
                        include: {
                            product: {
                                select: {
                                    id: true,
                                    name: true,
                                    sku: true,
                                },
                            },
                        },
                    },
                    payment: true,
                },
                skip,
                take,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.transaction.count({ where }),
        ])

        const response = createPaginatedResponse(transactions, total, page, limit)

        return NextResponse.json({
            success: true,
            ...response,
        })
    } catch (error) {
        console.error('Get transactions error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}

// POST /api/transactions - Create new transaction (Cashier)
export async function POST(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // Check if user can create transactions
        if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'].includes(currentUser.role)) {
            return NextResponse.json(
                { error: 'Forbidden - Cashier access required' },
                { status: 403 }
            )
        }

        if (!currentUser.storeId) {
            return NextResponse.json(
                { error: 'User tidak terdaftar di toko manapun' },
                { status: 400 }
            )
        }

        const body = await request.json()
        console.log('📥 Received transaction request:', JSON.stringify(body, null, 2))

        // Validate input
        const validatedData = createTransactionSchema.parse(body)
        console.log('✅ Validation passed')

        // Fetch product cost prices for accurate HPP recording
        const productIds = validatedData.items.map(i => i.productId)
        const productsInfo = await prisma.product.findMany({
            where: { id: { in: productIds } },
            select: { id: true, costPrice: true }
        })
        const productCostMap = new Map(productsInfo.map(p => [p.id, Number(p.costPrice)]))

        // Calculate totals
        const subtotal = validatedData.items.reduce((sum, item) => {
            return sum + (item.price * item.quantity)
        }, 0)

        const discount = validatedData.discount || 0
        const tax = validatedData.tax || 0
        const pointsRedeemed = validatedData.pointsRedeemed || 0
        const pointsValue = validatedData.pointsValue || 0
        const promoDiscount = validatedData.promoDiscount || 0

        const total = subtotal - discount - promoDiscount + tax - pointsValue
        console.log(`💰 Calculated totals - Subtotal: ${subtotal}, Discount: ${discount}, Tax: ${tax}, Points: ${pointsValue}, Total: ${total} `)

        // Check for active shift
        const activeShift = await prisma.shift.findFirst({
            where: {
                cashierId: currentUser.id,
                storeId: currentUser.storeId,
                status: 'OPEN'
            }
        })

        if (!activeShift) {
            return NextResponse.json(
                { error: 'Anda belum membuka shift. Silakan buka shift terlebih dahulu.' },
                { status: 400 }
            )
        }

        // Use interactive transaction for sequential operations
        const transaction = await prisma.$transaction(async (tx) => {
            try {
                // 1. Generate Transaction No
                const transactionNo = generateTransactionNo()
                console.log(`🔢 Generated transaction number: ${transactionNo} `)

                // 2. Create Transaction Header
                console.log('📝 Creating transaction header...')
                const newTransaction = await tx.transaction.create({
                    data: {
                        transactionNo,
                        customerId: validatedData.customerId ?? null,
                        cashierId: currentUser.id,
                        storeId: currentUser.storeId!,
                        shiftId: activeShift.id, // Link to active shift
                        subtotal,
                        discount,
                        tax,
                        pointsRedeemed,
                        pointsValue,
                        promoDiscount,
                        promotionId: validatedData.promotionId,
                        total,
                        status: 'COMPLETED', // Or PENDING if Pay Later
                        tableId: validatedData.tableId,
                    },
                })

                // Update Table Status if applicable
                if (validatedData.tableId) {
                    await tx.table.update({
                        where: { id: validatedData.tableId },
                        data: { status: 'OCCUPIED' }
                    })
                }
                console.log(`✅ Transaction header created with ID: ${newTransaction.id} `)

                // 3. Create Transaction Items
                console.log(`📦 Creating ${validatedData.items.length} transaction items...`)
                for (const item of validatedData.items) {
                    console.log(`  - Creating item for productId: ${item.productId}, quantity: ${item.quantity} `)
                    await tx.transactionItem.create({
                        data: {
                            transactionId: newTransaction.id,
                            productId: item.productId,
                            quantity: item.quantity,
                            price: item.price,
                            subtotal: item.price * item.quantity,
                            costPrice: productCostMap.get(item.productId) || 0,
                            modifiers: item.modifiers ?? undefined,
                        }
                    })
                }
                console.log('✅ All transaction items created')

                // 4. Create Payment Record
                console.log(`💳 Creating payment record(${validatedData.paymentMethod})...`)
                await tx.payment.create({
                    data: {
                        transactionId: newTransaction.id,
                        method: validatedData.paymentMethod,
                        amount: total,
                        status: 'PAID',
                    },
                })
                console.log('✅ Payment record created')

                // 5. Update Inventory
                console.log('📊 Updating inventory...')
                for (const item of validatedData.items) {
                    console.log(`  - Updating inventory for productId: ${item.productId}, storeId: ${currentUser.storeId} `)
                    // Use update instead of updateMany to get the new balance
                    const updatedInventory = await tx.inventory.update({
                        where: {
                            productId_storeId: {
                                productId: item.productId,
                                storeId: currentUser.storeId!,
                            }
                        },
                        data: {
                            quantity: {
                                decrement: item.quantity,
                            },
                        },
                    })

                    // Log Movement
                    await tx.stockMovement.create({
                        data: {
                            storeId: currentUser.storeId!,
                            productId: item.productId,
                            type: 'SALE',
                            quantity: -item.quantity, // Out
                            balanceAfter: updatedInventory.quantity,
                            reference: transactionNo,
                            notes: 'Transaction Sale',
                            createdBy: currentUser.id
                        }
                    })
                    console.log(`  - Updated inventory.New Qty: ${updatedInventory.quantity} `)
                }
                console.log('✅ Inventory updated')

                // 6. Update Loyalty Points (if customer exists)
                if (validatedData.customerId) {
                    console.log('💎 Processing loyalty points...')
                    // Deduct redeemed points first
                    if (pointsRedeemed > 0) {
                        const currentPoints = await tx.loyaltyPoints.findUnique({
                            where: { customerId: validatedData.customerId }
                        })

                        if (!currentPoints || currentPoints.points < pointsRedeemed) {
                            throw new Error('Poin tidak mencukupi')
                        }

                        await tx.loyaltyPoints.update({
                            where: { customerId: validatedData.customerId },
                            data: { points: { decrement: pointsRedeemed } }
                        })

                        // Log redemption
                        await tx.loyaltyLog.create({
                            data: {
                                customerId: validatedData.customerId!,
                                delta: -pointsRedeemed,
                                reason: 'REDEMPTION',
                                transactionId: newTransaction.id
                            }
                        })
                        console.log(`➖ Deducted ${pointsRedeemed} points from customer ${validatedData.customerId} `)
                    }

                    // Then add newly earned points (based on new total after redemption)
                    // Change rate to 1 point per 1000 IDR
                    const pointsEarned = Math.floor(total / 1000)
                    if (pointsEarned > 0) {
                        console.log(`🎁 Customer ${validatedData.customerId} earned ${pointsEarned} points`)
                        await tx.loyaltyPoints.upsert({
                            where: { customerId: validatedData.customerId },
                            create: {
                                customerId: validatedData.customerId,
                                points: pointsEarned
                            },
                            update: {
                                points: { increment: pointsEarned }
                            }
                        })

                        // Log earning
                        await tx.loyaltyLog.create({
                            data: {
                                customerId: validatedData.customerId!,
                                delta: pointsEarned,
                                reason: 'PURCHASE',
                                transactionId: newTransaction.id
                            }
                        })
                    }
                    console.log('✅ Loyalty points processed')
                }

                // 7. Return full object for response
                console.log('🔍 Fetching complete transaction data...')
                const completeTransaction = await tx.transaction.findUnique({
                    where: { id: newTransaction.id },
                    include: {
                        items: {
                            include: {
                                product: true
                            }
                        },
                        payment: true,
                        customer: {
                            include: {
                                loyaltyPoints: true,
                                loyaltyLogs: true
                            }
                        }
                    }
                })
                console.log('✅ Transaction completed successfully!')
                return completeTransaction

            } catch (error) {
                console.error('❌ Transaction processing failed:', error)
                throw error
            }
        })

        return NextResponse.json({
            success: true,
            data: transaction,
            message: 'Transaksi berhasil dibuat',
        }, { status: 201 })
    } catch (error) {
        if (error instanceof z.ZodError) {
            console.error('❌ Zod validation error:', JSON.stringify(error.format(), null, 2))
            return NextResponse.json(
                {
                    error: 'Input tidak valid',
                    details: error.issues.map(i => `${i.path.join('.')}: ${i.message} `)
                },
                { status: 400 }
            )
        }

        console.error('❌ Create transaction error:', error)
        return NextResponse.json(
            {
                error: 'Terjadi kesalahan server',
                details: error instanceof Error ? error.message : String(error)
            },
            { status: 500 }
        )
    }
}

