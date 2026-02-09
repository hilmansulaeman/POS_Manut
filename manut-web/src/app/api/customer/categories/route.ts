import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * GET /api/customer/categories
 * Public endpoint for browsing categories
 * Used for filtering menu
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const storeId = searchParams.get('storeId')

        const where: any = {}

        if (storeId) {
            where.storeId = parseInt(storeId)
        }

        const categories = await prisma.category.findMany({
            where,
            select: {
                id: true,
                name: true,
                slug: true,
                _count: {
                    select: {
                        products: {
                            where: {
                                isActive: true // Only count active products
                            }
                        }
                    }
                }
            },
            orderBy: {
                name: 'asc'
            }
        })

        // Transform response
        const transformedCategories = categories.map(cat => ({
            id: cat.id,
            name: cat.name,
            slug: cat.slug,
            productCount: cat._count.products
        }))

        return NextResponse.json({
            success: true,
            data: transformedCategories
        })

    } catch (error) {
        console.error('Customer categories error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch categories' },
            { status: 500 }
        )
    }
}
