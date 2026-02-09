import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { z } from 'zod'

const updateProfileSchema = z.object({
    phone: z.string(), // Identifier
    name: z.string().min(1),
    email: z.string().email().optional().nullable(),
    newPhone: z.string().optional() // If changing phone
})

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const validatedData = updateProfileSchema.parse(body)

        // Find customer
        const customer = await prisma.customer.findFirst({
            where: { phone: validatedData.phone }
        })

        if (!customer) {
            return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
        }

        // Prepare update data
        const updateData: any = {
            name: validatedData.name,
            email: validatedData.email,
            updatedAt: new Date()
        }

        if (validatedData.newPhone) {
            // Check if new phone exists
            const existingPhone = await prisma.customer.findFirst({
                where: { phone: validatedData.newPhone }
            })
            if (existingPhone) {
                return NextResponse.json({ error: 'New phone number already in use' }, { status: 400 })
            }
            updateData.phone = validatedData.newPhone
        }

        const updatedCustomer = await prisma.customer.update({
            where: { id: customer.id },
            data: updateData
        })

        return NextResponse.json({
            success: true,
            data: {
                id: updatedCustomer.id,
                name: updatedCustomer.name,
                phone: updatedCustomer.phone,
                email: updatedCustomer.email
            }
        })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: 'Invalid data', details: error.issues }, { status: 400 })
        }
        console.error('Update profile error:', error)
        return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
    }
}
