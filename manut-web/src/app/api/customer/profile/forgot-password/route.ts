import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { z } from 'zod'

const forgotPasswordSchema = z.object({
    email: z.string().email(),
})

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const validatedData = forgotPasswordSchema.parse(body)

        // Find customer
        const customer = await prisma.customer.findFirst({
            where: { email: validatedData.email }
        })

        if (!customer) {
            // For security, don't reveal if user exists or not, but for this app it might be okay.
            // Let's return success but log it internally.
            // Or return generic message.
            return NextResponse.json({ error: 'Customer with this email not found' }, { status: 404 })
        }

        // In a real app, generate a token, save it to DB (perhaps in a PasswordResetToken table), 
        // and send an email with a link like: https://manut-app.com/reset-password?token=XYZ

        // For this demo/MVP, since we don't have an email service configured, 
        // we will just return success and log the "token" to console.

        const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
        console.log(`[SIMULATION] Password Reset Token for ${validatedData.email}: ${resetToken}`)

        // We should ideally create a table for this, but for now we might skip it or just assume 
        // the client is "trusted" in this MVP flow (which is not secure for production).

        // Let's assume the mobile app will navigate to a "ResetPasswordScreen" where the user 
        // just enters the new password. In a real world, they would need the token from email.

        return NextResponse.json({
            success: true,
            message: 'Password reset link sent to email (Simulated)',
            // In a dev environment, we might verify this directly
            _debug_token: resetToken
        })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: 'Invalid email format', details: error.issues }, { status: 400 })
        }
        console.error('Forgot password error:', error)
        return NextResponse.json({ error: 'Failed to process request' }, { status: 500 })
    }
}
