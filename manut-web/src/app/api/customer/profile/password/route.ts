import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { z } from 'zod'
import bcrypt from 'bcryptjs'

const changePasswordSchema = z.object({
    phone: z.string(),
    currentPassword: z.string(),
    newPassword: z.string().min(6)
})

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const validatedData = changePasswordSchema.parse(body)

        // Find customer
        const customer = await prisma.customer.findFirst({
            where: { phone: validatedData.phone }
        })

        if (!customer || !customer.password) {
            return NextResponse.json({ error: 'Customer not found or invalid account' }, { status: 404 })
        }

        // Verify current password
        const isValid = await bcrypt.compare(validatedData.currentPassword, customer.password)
        if (!isValid) {
            return NextResponse.json({ error: 'Incorrect current password' }, { status: 400 })
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(validatedData.newPassword, 10)

        // Update password
        await prisma.customer.update({
            where: { id: customer.id },
            data: {
                password: hashedPassword,
                updatedAt: new Date()
            }
        })

        return NextResponse.json({
            success: true,
            message: 'Password updated successfully'
        })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: 'Invalid data', details: error.issues }, { status: 400 })
        }
        console.error('Change password error:', error)
        return NextResponse.json({ error: 'Failed to change password' }, { status: 500 })
    }
}
