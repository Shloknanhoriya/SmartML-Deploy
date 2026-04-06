import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate, Link } from 'react-router-dom'
import { Zap, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react'
import toast, { Toaster } from 'react-hot-toast'
import { authAPI } from '../api'
import AnimatedBackground from '../components/AnimatedBackground'
import GlassCard from '../components/GlassCard'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async () => {
    if (!email || !password) return toast.error('Fill in all fields')
    setLoading(true)
    try {
      const res = await authAPI.login({ email, password })
      localStorage.setItem('smartml_token', res.data.token)
      localStorage.setItem('smartml_user', JSON.stringify(res.data.user))
      toast.success('Welcome back!')
      setTimeout(() => navigate('/dashboard'), 500)
    } catch {
      toast.error('Invalid email or password')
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
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        {/* Logo */}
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            <h1 className="text-2xl font-bold mb-1">Welcome back</h1>
            <p className="text-white/40 text-sm mb-8">Sign in to deploy your ML models</p>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-white/50 mb-2 block uppercase tracking-wider">Email</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleLogin()}
                    placeholder="you@example.com"
                    className="w-full bg-white/5 border border-white/8 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-indigo-500/50 focus:bg-white/8 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-white/50 mb-2 block uppercase tracking-wider">Password</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleLogin()}
                    placeholder="••••••••"
                    className="w-full bg-white/5 border border-white/8 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-indigo-500/50 focus:bg-white/8 transition-all"
                  />
                </div>
              </div>

              <motion.button
                onClick={handleLogin}
                disabled={loading}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white font-medium py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <>Sign in <ArrowRight size={15} /></>}
              </motion.button>
            </div>

            <p className="text-center text-white/30 text-sm mt-6">
              No account?{' '}
              <Link to="/register" className="text-indigo-400 hover:text-indigo-300 transition-colors">
                Create one
              </Link>
            </p>
          </motion.div>
        </GlassCard>
      </motion.div>
    </div>
  )
}