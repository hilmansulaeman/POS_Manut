'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import { toast } from 'sonner'
import { Plus, Search, User, Edit2, Trash2, Shield, Mail, CheckCircle, XCircle, ShieldCheck, Key } from 'lucide-react'

interface Staff {
    id: number
    name: string
    email: string
    role: string
    isActive: boolean
    password?: string
}

export default function StaffPage() {
    const [staff, setStaff] = useState<Staff[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')

    // Modal State
    const [showModal, setShowModal] = useState(false)
    const [editingStaff, setEditingStaff] = useState<Staff | null>(null)
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'STAFF'
    })

    useEffect(() => {
        fetchStaff()
    }, [])

    const fetchStaff = async () => {
        try {
            setLoading(true)
            const response = await apiClient.get('/users')
            const data = response.data

            if (Array.isArray(data)) {
                setStaff(data)
            } else if (data && Array.isArray(data.data)) {
                setStaff(data.data)
            } else {
                console.warn('Unexpected staff response format:', data)
                setStaff([])
            }
        } catch (error) {
            console.error('Error fetching staff:', error)
            toast.error('Failed to load staff list')
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            if (editingStaff) {
                const updateData: any = {
                    name: formData.name,
                    email: formData.email,
                    role: formData.role
                }
                if (formData.password) {
                    updateData.password = formData.password
                }

                await apiClient.put(`/users/${editingStaff.id}`, updateData)
                toast.success('Staff updated successfully')
            } else {
                await apiClient.post('/users', formData)
                toast.success('Staff created successfully')
            }
            setShowModal(false)
            fetchStaff()
            resetForm()
        } catch (error: any) {
            console.error('Submit error:', error)
            toast.error(error.response?.data?.message || 'Operation failed')
        }
    }

    const handleDelete = async (id: number) => {
        if (!confirm('Are you sure you want to deactivate this staff member?')) return

        try {
            await apiClient.delete(`/users/${id}`)
            toast.success('Staff deactivated')
            fetchStaff()
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to deactivate staff')
        }
    }

    const resetForm = () => {
        setFormData({
            name: '',
            email: '',
            password: '',
            role: 'STAFF'
        })
        setEditingStaff(null)
    }

    const handleEdit = (staff: Staff) => {
        setEditingStaff(staff)
        setFormData({
            name: staff.name,
            email: staff.email,
            password: '',
            role: staff.role
        })
        setShowModal(true)
    }

    const filteredStaff = staff.filter(s =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.email.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="pb-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-black text-gray-900">Staff Management</h1>
                    <p className="text-gray-600 mt-2 font-medium">Manage user accounts, roles, and access permissions</p>
                </div>
                <button
                    onClick={() => {
                        resetForm()
                        setShowModal(true)
                    }}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-5 py-2.5 rounded-xl transition font-black shadow-lg shadow-[#313131]/10 text-sm uppercase tracking-widest"
                >
                    <Plus size={20} />
                    <span>Add New Staff</span>
                </button>
            </div>

            {/* Actions Bar */}
            <div className="flex flex-col md:flex-row gap-4 mb-8">
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center flex-1 max-w-md focus-within:ring-2 focus-within:ring-[#313131] transition-all">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search staff by name or email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-transparent outline-none font-bold text-gray-900 placeholder:text-gray-400"
                        />
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50/50 border-b border-gray-100">
                            <tr>
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Team Member</th>
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Assignment</th>
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Access Status</th>
                                <th className="px-8 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="px-8 py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-12 h-12 border-4 border-gray-100 border-t-[#313131] rounded-full animate-spin" />
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Retrieving staff data...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredStaff.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-8 py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="bg-gray-50 p-6 rounded-full">
                                                <User className="text-gray-200" size={48} />
                                            </div>
                                            <p className="text-gray-900 font-black text-lg">No staff members found</p>
                                            <p className="text-gray-400 text-sm">Create an account to grant system access to your team.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredStaff.map((user) => (
                                    <tr key={user.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-[#313131] group-hover:text-white transition-all shadow-inner">
                                                    <User size={24} />
                                                </div>
                                                <div>
                                                    <div className="font-black text-gray-900 text-lg leading-tight mb-1">{user.name}</div>
                                                    <div className="text-xs text-gray-400 font-bold flex items-center gap-1">
                                                        <Mail size={12} /> {user.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest
                                                ${user.role === 'MANAGER' ? 'bg-purple-50 text-purple-700 ring-1 ring-purple-100' :
                                                    user.role === 'CASHIER' ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100' :
                                                        'bg-gray-100 text-gray-700 ring-1 ring-gray-200'}`}>
                                                <ShieldCheck size={12} />
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest
                                                ${user.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                                                {user.isActive ? <CheckCircle size={12} /> : <XCircle size={12} />}
                                                {user.isActive ? 'Authorized' : 'Suspended'}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex items-center justify-end gap-3">
                                                <button
                                                    onClick={() => handleEdit(user)}
                                                    className="p-3 text-gray-400 hover:text-[#313131] hover:bg-white hover:shadow-sm rounded-2xl transition-all border border-transparent hover:border-gray-100"
                                                    title="Edit Account"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(user.id)}
                                                    disabled={!user.isActive}
                                                    className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all border border-transparent hover:border-red-100 disabled:opacity-20"
                                                    title="Suspend Account"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Account Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                        <div className="p-10 border-b border-gray-100 bg-[#313131] text-white flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-black">{editingStaff ? 'Edit Staff Account' : 'New Staff Account'}</h2>
                                <p className="text-white/60 text-[10px] font-black uppercase tracking-widest mt-1">Credentials & Permissions</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all group">
                                <Plus size={24} className="rotate-45 group-hover:scale-110 transition-transform" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-10 space-y-8">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Team Member Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900"
                                        placeholder="Enter full name"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Work Email Address</label>
                                    <div className="relative">
                                        <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                        <input
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="w-full pl-14 pr-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900"
                                            placeholder="staff@manut-app.com"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">System Role</label>
                                    <div className="relative">
                                        <Shield className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                        <select
                                            value={formData.role}
                                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                            className="w-full pl-14 pr-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900 appearance-none cursor-pointer"
                                        >
                                            <option value="STAFF">Standard Staff</option>
                                            <option value="CASHIER">Point of Sale (Cashier)</option>
                                            <option value="MANAGER">Store Manager</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                                        {editingStaff ? 'Access Key (Leave blank to keep)' : 'Access Key (Password)'}
                                    </label>
                                    <div className="relative">
                                        <Key className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                        <input
                                            type="password"
                                            required={!editingStaff}
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            className="w-full pl-14 pr-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900"
                                            placeholder={editingStaff ? "••••••••" : "Min. 6 characters"}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 px-6 py-5 border-2 border-gray-100 text-gray-400 rounded-3xl font-black transition-all uppercase tracking-widest text-[10px] hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-[2] px-6 py-5 bg-[#313131] hover:bg-[#535353] text-white rounded-3xl font-black transition-all shadow-xl shadow-[#313131]/10 uppercase tracking-[0.2em] text-[10px]"
                                >
                                    {editingStaff ? 'Update Credentials' : 'Create Access'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
