import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * GET /api/customer/loyalty?phone=08xxxxx
 * Get customer loyalty points and transaction history
 * Public endpoint (phone number verification)
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const phone = searchParams.get('phone')

        if (!phone) {
            return NextResponse.json(
                { error: 'Phone number required' },
                { status: 400 }
            )
        }

        // Find customer
        const customer = await prisma.customer.findFirst({
            where: {
                phone: phone
            },
            include: {
                loyaltyPoints: true,
                loyaltyLogs: {
                    orderBy: {
                        createdAt: 'desc'
                    },
                    take: 50, // Last 50 loyalty activities
                    include: {
                        transaction: {
                            select: {
                                transactionNo: true,
                                total: true
                            }
                        }
                    }
                },
                transactions: {
                    where: {
                        status: 'COMPLETED'
                    },
                    select: {
                        id: true,
                        transactionNo: true,
                        total: true,
                        createdAt: true
                    },
                    orderBy: {
                        createdAt: 'desc'
                    },
                    take: 10 // Last 10 completed transactions
                }
            }
        })

        if (!customer) {
            return NextResponse.json({
                success: true,
                data: {
                    customer: null,
                    points: 0,
                    message: 'No loyalty account found. Make your first purchase to start earning points!'
                }
            })
        }

        // Calculate some statistics
        const totalSpent = await prisma.transaction.aggregate({
            where: {
                customerId: customer.id,
                status: 'COMPLETED'
            },
            _sum: {
                total: true
            },
            _count: {
                id: true
            }
        })

        return NextResponse.json({
            success: true,
            data: {
                customer: {
                    id: customer.id,
                    name: customer.name,
                    phone: customer.phone,
                    email: customer.email,
                    joinedAt: customer.createdAt
                },
                loyalty: {
                    currentPoints: customer.loyaltyPoints?.points || 0,
                    lifetimePoints: (customer.loyaltyLogs
                        ?.filter(log => log.delta > 0)
                        .reduce((sum, log) => sum + log.delta, 0) || 0),
                    pointsUsed: Math.abs(customer.loyaltyLogs
                        ?.filter(log => log.delta < 0)
                        .reduce((sum, log) => sum + log.delta, 0) || 0)
                },
                statistics: {
                    totalTransactions: totalSpent._count.id,
                    totalSpent: Number(totalSpent._sum.total || 0),
                    averageOrderValue: totalSpent._count.id > 0
                        ? Number(totalSpent._sum.total || 0) / totalSpent._count.id
                        : 0
                },
                recentActivity: customer.loyaltyLogs?.map(log => ({
                    id: log.id,
                    type: log.reason,
                    points: log.delta,
                    transactionNo: log.transaction?.transactionNo,
                    date: log.createdAt
                })),
                recentOrders: customer.transactions.map(txn => ({
                    id: txn.id,
                    transactionNo: txn.transactionNo,
                    amount: Number(txn.total),
                    date: txn.createdAt
                }))
            }
        })

    } catch (error) {
        console.error('Customer loyalty error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch loyalty data' },
            { status: 500 }
        )
    }
}
