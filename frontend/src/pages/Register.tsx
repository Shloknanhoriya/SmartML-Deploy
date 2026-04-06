import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate, Link } from 'react-router-dom'
import { Zap, Mail, Lock, User, ArrowRight, Loader2 } from 'lucide-react'
import toast, { Toaster } from 'react-hot-toast'
import { authAPI } from '../api'
import AnimatedBackground from '../components/AnimatedBackground'
import GlassCard from '../components/GlassCard'

export default function Register() {
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleRegister = async () => {
    if (!form.username || !form.email || !form.password)
      return toast.error('Fill in all fields')
    if (form.password.length < 6)
      return toast.error('Password must be at least 6 characters')
    setLoading(true)
    try {
      await authAPI.register(form)
      toast.success('Account created! Signing you in...')
      const res = await authAPI.login({ email: form.email, password: form.password })
      localStorage.setItem('smartml_token', res.data.token)
      localStorage.setItem('smartml_user', JSON.stringify(res.data.user))
      setTimeout(() => navigate('/dashboard'), 800)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Registration failed')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Toaster position="top-right" toastOptions={{
        style: { background: '#1a1a2e', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }
      }} />
      <AnimatedBackground />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="flex items-center justify-center gap-3 mb-8"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Zap size={20} className="text-white" />
          </div>
          <span className="text-xl font-semibold tracking-tight">SmartML Deploy</span>
        </motion.div>

        <GlassCard className="p-8">
          <h1 className="text-2xl font-bold mb-1">Create account</h1>
          <p className="text-white/40 text-sm mb-8">Start deploying ML models in minutes</p>

          <div className="space-y-4">
            {[
              { label: 'Username', key: 'username', icon: User, type: 'text', placeholder: 'shlok' },
              { label: 'Email', key: 'email', icon: Mail, type: 'email', placeholder: 'you@example.com' },
              { label: 'Password', key: 'password', icon: Lock, type: 'password', placeholder: '••••••••' },
            ].map(({ label, key, icon: Icon, type, placeholder }) => (
              <div key={key}>
                <label className="text-xs font-medium text-white/50 mb-2 block uppercase tracking-wider">{label}</label>
                <div className="relative">
                  <Icon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type={type}
                    value={form[key as keyof typeof form]}
                    onChange={e => setForm({ ...form, [key]: e.target.value })}
                    placeholder={placeholder}
                    className="w-full bg-white/5 border border-white/8 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                </div>
              </div>
            ))}

            <motion.button
              onClick={handleRegister}
              disabled={loading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white font-medium py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 mt-2"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <>Create account <ArrowRight size={15} /></>}
            </motion.button>
          </div>

          <p className="text-center text-white/30 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/" className="text-indigo-400 hover:text-indigo-300 transition-colors">Sign in</Link>
          </p>
        </GlassCard>
      </motion.div>
    </div>
  )
}