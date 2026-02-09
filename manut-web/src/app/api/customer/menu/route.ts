import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * GET /api/customer/menu
 * Public endpoint for browsing menu/products
 * No authentication required
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)

        // Query parameters
        const search = searchParams.get('search') || ''
        const categoryId = searchParams.get('categoryId')
        const storeId = searchParams.get('storeId')
        const page = parseInt(searchParams.get('page') || '1')
        const limit = parseInt(searchParams.get('limit') || '20')
        const skip = (page - 1) * limit

        // Build where clause
        const where: any = {
            isActive: true // Only show active products
        }

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } }
            ]
        }

        if (categoryId) {
            where.categoryId = parseInt(categoryId)
        }

        if (storeId) {
            where.storeId = parseInt(storeId)
        }

        // Fetch products with relations
        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                include: {
                    category: {
                        select: { id: true, name: true, slug: true }
                    },
                    modifierGroups: {
                        include: {
                            options: {
                                select: {
                                    id: true,
                                    name: true,
                                    price: true
                                }
                            }
                        }
                    },
                    inventory: {
                        select: {
                            quantity: true
                        }
                    }
                },
                skip,
                take: limit,
                orderBy: [
                    { name: 'asc' }
                ]
            }),
            prisma.product.count({ where })
        ])

        // Transform response for mobile app
        const transformedProducts = products.map(product => ({
            id: product.id,
            name: product.name,
            description: product.description || '',
            price: Number(product.price),
            imageUrl: product.imageUrl,
            category: product.category,
            modifierGroups: product.modifierGroups.map(group => ({
                id: group.id,
                name: group.name,
                minSelect: group.minSelect,
                maxSelect: group.maxSelect,
                options: group.options.map(option => ({
                    id: option.id,
                    name: option.name,
                    price: Number(option.price)
                }))
            })),
            // Aggregate inventory across all stores (or filter by storeId)
            inStock: product.inventory.some(inv => inv.quantity > 0)
        }))

        return NextResponse.json({
            success: true,
            data: transformedProducts,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        })

    } catch (error) {
        console.error('Customer menu error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch menu' },
            { status: 500 }
        )
    }
}
