import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const createStaffSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email('Invalid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['MANAGER', 'CASHIER', 'STAFF'], {
        errorMap: () => ({ message: 'Invalid role' })
    })
})

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const staff = await prisma.user.findMany({
            where: {
                storeId: user.storeId,
                // Don't list myself or Super Admin in normal staff list? 
                // Maybe just list everyone in store except SUPER_ADMIN
                role: {
                    not: 'SUPER_ADMIN'
                }
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return NextResponse.json({ success: true, data: staff })
    } catch (error) {
        console.error('Fetch staff error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only Manager/Admin can create staff
        if (!['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
            return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
        }

        const body = await request.json()
        const validated = createStaffSchema.parse(body)

        // Check email exists
        const existing = await prisma.user.findUnique({
            where: { email: validated.email }
        })

        if (existing) {
            return NextResponse.json({ error: 'Email already registered' }, { status: 400 })
        }

        const hashedPassword = await bcrypt.hash(validated.password, 10)

        const newUser = await prisma.user.create({
            data: {
                name: validated.name,
                email: validated.email,
                password: hashedPassword,
                role: validated.role,
                storeId: user.storeId,
                isActive: true
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true
            }
        })

        return NextResponse.json({ success: true, data: newUser })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
        }
        console.error('Create staff error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
