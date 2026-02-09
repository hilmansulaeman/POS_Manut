import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { writeFile } from 'fs/promises'
import { join } from 'path'

const prisma = new PrismaClient()

/**
 * POST /api/customer/upload-payment
 * Upload payment proof (bukti transfer)
 */
export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData()
        const file = formData.get('file') as File
        const orderId = formData.get('orderId') as string

        if (!file || !orderId) {
            return NextResponse.json(
                { error: 'File and order ID required' },
                { status: 400 }
            )
        }

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json(
                { error: 'Only image files (JPG, PNG, WEBP) allowed' },
                { status: 400 }
            )
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json(
                { error: 'File size must be less than 5MB' },
                { status: 400 }
            )
        }

        // Save file
        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        const filename = `payment-${orderId}-${Date.now()}.${file.name.split('.').pop()}`
        const filepath = join(process.cwd(), 'public', 'uploads', 'payments', filename)

        await writeFile(filepath, buffer)

        // Update payment record with proof
        const payment = await prisma.payment.updateMany({
            where: {
                transaction: {
                    id: parseInt(orderId)
                }
            },
            data: {
                metadata: {
                    proofUrl: `/uploads/payments/${filename}`,
                    uploadedAt: new Date().toISOString()
                },
                status: 'PENDING' // Waiting for admin approval
            }
        })

        return NextResponse.json({
            success: true,
            data: {
                proofUrl: `/uploads/payments/${filename}`,
                message: 'Payment proof uploaded successfully. Waiting for admin confirmation.'
            }
        })

    } catch (error) {
        console.error('Upload payment proof error:', error)
        return NextResponse.json(
            { error: 'Failed to upload payment proof' },
            { status: 500 }
        )
    }
}
