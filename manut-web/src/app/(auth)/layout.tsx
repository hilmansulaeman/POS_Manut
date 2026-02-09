import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Login - POS Manut',
    description: 'Login to POS Manut System',
}

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return children
}
