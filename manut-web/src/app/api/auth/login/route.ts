import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { verifyPassword, createToken, setAuthCookie } from '@/lib/auth'

// Login schema validation
const loginSchema = z.object({
    email: z.string().email('Email tidak valid'),
    password: z.string().min(6, 'Password minimal 6 karakter'),
})

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()

        // Validate input
        const validatedData = loginSchema.parse(body)

        // Find user by email
        const user = await prisma.user.findUnique({
            where: { email: validatedData.email },
            include: {
                store: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        })

        if (!user) {
            return NextResponse.json(
                { error: 'Email atau password salah' },
                { status: 401 }
            )
        }

        // Check if user is active
        if (!user.isActive) {
            return NextResponse.json(
                { error: 'Akun tidak aktif' },
                { status: 403 }
            )
        }

        // Verify password
        const isValidPassword = await verifyPassword(
            validatedData.password,
            user.password
        )

        if (!isValidPassword) {
            return NextResponse.json(
                { error: 'Email atau password salah' },
                { status: 401 }
            )
        }

        // Create JWT token
        const token = await createToken({
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            storeId: user.storeId || undefined,
        })

        // Set auth cookie
        await setAuthCookie(token)

        // Return user data (without password)
        return NextResponse.json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                store: user.store,
            },
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.errors[0].message },
                { status: 400 }
            )
        }

        console.error('Login error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
