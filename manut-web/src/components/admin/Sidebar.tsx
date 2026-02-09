'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
    LayoutDashboard,
    Package,
    Archive,
    Receipt,
    Users,
    UserCog,
    LogOut,
    Menu,
    X,
    Monitor,
    BarChart3,
    Settings,
    Clock,
    Tags,
    Wallet,
    Ticket,
    Percent,
    Truck,
    FileText,
    Utensils,
    TrendingUp,
    RotateCcw,
    CheckCircle
} from 'lucide-react'
import { useEffect, useState } from 'react'
import apiClient from '@/lib/api-client'
import Image from 'next/image'

const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Monitor, label: 'Buka Kasir', href: '/pos', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'] },
    { icon: Package, label: 'Products', href: '/products', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Tags, label: 'Categories', href: '/categories', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Archive, label: 'Inventory', href: '/inventory', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Receipt, label: 'Transactions', href: '/transactions', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'] },
    { icon: CheckCircle, label: 'Payment Confirmation', href: '/payment-confirmation', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'] },
    { icon: RotateCcw, label: 'Refund / Return', href: '/refunds', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Wallet, label: 'Expenses', href: '/expenses', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Ticket, label: 'Promosi', href: '/promotions', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Clock, label: 'Shifts', href: '/shifts', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'] },
    { icon: BarChart3, label: 'Laporan', href: '/reports/financial', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Users, label: 'Customers', href: '/customers', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'] },
    { icon: Truck, label: 'Suppliers', href: '/suppliers', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: FileText, label: 'Purchase Orders', href: '/purchase-orders', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: Utensils, label: 'Table Management', href: '/tables', roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
    { icon: UserCog, label: 'Staff', href: '/staff', roles: ['SUPER_ADMIN', 'ADMIN'] },
    { icon: Settings, label: 'Settings', href: '/settings', roles: ['SUPER_ADMIN', 'ADMIN'] },
]

export default function AdminSidebar() {
    const pathname = usePathname()
    const router = useRouter()
    const [isOpen, setIsOpen] = useState(false)
    const [userRole, setUserRole] = useState<string | null>(null)

    useEffect(() => {
        const fetchUserRole = async () => {
            try {
                const res = await apiClient.get('/auth/session')
                if (res.data.success) {
                    setUserRole(res.data.user.role)
                }
            } catch (error) {
                console.error('Failed to fetch role')
            }
        }
        fetchUserRole()
    }, [])

    const handleLogout = async () => {
        try {
            await apiClient.post('/auth/logout')
            router.push('/login')
        } catch (error) {
            console.error('Logout error:', error)
        }
    }

    return (
        <>
            {/* Mobile Menu Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-[#313131] text-white rounded-lg shadow-lg"
            >
                {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Overlay */}
            {isOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
          fixed lg:sticky top-0 left-0 z-40
          h-screen w-64 bg-[#313131] text-white
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
            >
                <div className="flex flex-col h-full">
                    {/* Logo */}
                    <div className="p-6 border-b border-gray-700">
                        <div className="relative w-full max-w-[167px] h-[40px]">
                            <Image
                                src="/logo.svg"
                                alt="POS Manut"
                                fill
                                className="object-contain"
                                priority
                            />
                        </div>
                        <p className="text-sm text-indigo-200 mt-2">Admin Panel</p>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                        {menuItems.filter(item => !userRole || item.roles.includes(userRole)).map((item) => {
                            const Icon = item.icon
                            const isActive = pathname === item.href

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setIsOpen(false)}
                                    className={`
                    flex items-center gap-3 px-4 py-3 rounded-lg transition-all
                    ${isActive
                                            ? 'bg-[#535353] text-white shadow-lg'
                                            : 'hover:bg-[#535353] text-white'
                                        }
                  `}
                                >
                                    <Icon size={20} />
                                    <span className="font-medium">{item.label}</span>
                                </Link>
                            )
                        })}
                    </nav>

                    {/* User Info & Logout */}
                    <div className="p-4 border-t border-gray-700">
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#535353] transition-all text-white"
                        >
                            <LogOut size={20} />
                            <span className="font-medium">Logout</span>
                        </button>
                    </div>
                </div>
            </aside>
        </>
    )
}
