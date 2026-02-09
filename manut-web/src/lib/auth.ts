import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'

const secret = new TextEncoder().encode(
    process.env.NEXTAUTH_SECRET || 'your-secret-key-change-this-in-production'
)

export interface JWTPayload {
    id: number
    email: string
    name: string
    role: string
    storeId?: number
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10)
}

// Verify password
export async function verifyPassword(
    password: string,
    hashedPassword: string
): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword)
}

// Create JWT token
export async function createToken(payload: JWTPayload): Promise<string> {
    return new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('7d') // Token expires in 7 days
        .sign(secret)
}

// Verify JWT token
export async function verifyToken(token: string): Promise<JWTPayload | null> {
    try {
        const verified = await jwtVerify(token, secret)
        return verified.payload as JWTPayload
    } catch (error) {
        return null
    }
}

// Get current user from request
export async function getCurrentUser(
    request: NextRequest
): Promise<JWTPayload | null> {
    const token = request.cookies.get('token')?.value

    if (!token) {
        return null
    }

    return verifyToken(token)
}

// Get current user from cookies (server component)
export async function getCurrentUserFromCookies(): Promise<JWTPayload | null> {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value

    if (!token) {
        return null
    }

    return verifyToken(token)
}

// Set auth cookie
export async function setAuthCookie(token: string) {
    const cookieStore = await cookies()
    cookieStore.set('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
    })
}

// Remove auth cookie
export async function removeAuthCookie() {
    const cookieStore = await cookies()
    cookieStore.delete('token')
}
