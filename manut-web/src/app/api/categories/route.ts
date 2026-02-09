import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

// Validation schema
const categorySchema = z.object({
    name: z.string().min(1, 'Nama kategori wajib diisi'),
})

// GET /api/categories - List categories
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const storeId = user.storeId

        const where: any = {}
        if (storeId) {
            where.storeId = storeId
        }

        const categories = await prisma.category.findMany({
            where,
            include: {
                _count: {
                    select: { products: true }
                }
            },
            orderBy: { name: 'asc' }
        })

        return NextResponse.json({
            success: true,
            data: categories
        })
    } catch (error) {
        console.error('Get categories error:', error)
        return NextResponse.json(
            { error: 'Gagal mengambil data kategori' },
            { status: 500 }
        )
    }
}

// POST /api/categories - Create category
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || user.role === 'STAFF') { // Staff can't create categories
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const storeId = user.storeId
        if (!storeId) {
            return NextResponse.json({ error: 'User tidak terikat dengan toko manapun' }, { status: 400 })
        }

        const body = await request.json()
        const validatedData = categorySchema.parse(body)

        // Generate slug
        const slug = validatedData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(Math.random() * 1000)

        const category = await prisma.category.create({
            data: {
                name: validatedData.name,
                slug,
                storeId
            }
        })

        return NextResponse.json({
            success: true,
            data: category,
            message: 'Kategori berhasil dibuat'
        }, { status: 201 })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
        }
        console.error('Create category error:', error)
        return NextResponse.json(
            { error: 'Gagal membuat kategori' },
            { status: 500 }
        )
    }
}
