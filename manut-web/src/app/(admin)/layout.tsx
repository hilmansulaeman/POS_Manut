import type { Metadata } from 'next'
import AdminSidebar from '@/components/admin/Sidebar'

export const metadata: Metadata = {
    title: 'Admin - POS Manut',
    description: 'Admin dashboard for POS Manut',
}

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="flex h-screen bg-gray-50">
            <AdminSidebar />
            <main className="flex-1 overflow-y-auto">
                <div className="p-8">
                    {children}
                </div>
            </main>
        </div>
    )
}
