import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Zap, Upload, Box, Activity, LogOut, Plus,
  CheckCircle, Clock, AlertCircle, Loader2,
  ChevronRight, Server, Cpu
} from 'lucide-react'
import toast, { Toaster } from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { modelsAPI, deployAPI } from '../api'
import AnimatedBackground from '../components/AnimatedBackground'
import GlassCard from '../components/GlassCard'
import { cn } from '../lib/utils'

const STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
  uploaded: { color: 'text-blue-400 bg-blue-400/10', icon: CheckCircle, label: 'Ready' },
  building: { color: 'text-amber-400 bg-amber-400/10', icon: Loader2, label: 'Building' },
  live:     { color: 'text-emerald-400 bg-emerald-400/10', icon: Activity, label: 'Live' },
  failed:   { color: 'text-red-400 bg-red-400/10', icon: AlertCircle, label: 'Failed' },
  queued:   { color: 'text-white/40 bg-white/5', icon: Clock, label: 'Queued' },
}

const FRAMEWORK_COLORS: Record<string, string> = {
  sklearn:    'from-orange-500/20 to-orange-600/10 border-orange-500/20',
  tensorflow: 'from-yellow-500/20 to-yellow-600/10 border-yellow-500/20',
  pytorch:    'from-red-500/20 to-red-600/10 border-red-500/20',
  onnx:       'from-blue-500/20 to-blue-600/10 border-blue-500/20',
}

export default function Dashboard() {
  const [models, setModels] = useState<any[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadPct, setUploadPct] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [deploying, setDeploying] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'models' | 'activity'>('models')
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('smartml_user') || '{}')

useEffect(() => {
  loadModels()
  // Poll every 5 seconds if any model is building
  const interval = setInterval(() => {
    loadModels()
  }, 5000)
  return () => clearInterval(interval)
}, [])

  const loadModels = async () => {
    try {
      const res = await modelsAPI.list()
      setModels(res.data)
    } catch { toast.error('Failed to load models') }
  }

  const handleFile = useCallback(async (file: File) => {
    const allowed = ['.pkl', '.h5', '.onnx', '.pt', '.joblib']
    const ext = '.' + file.name.split('.').pop()?.toLowerCase()
    if (!allowed.includes(ext)) return toast.error(`Unsupported type. Use: ${allowed.join(', ')}`)

    setUploading(true)
    setUploadPct(0)
    const form = new FormData()
    form.append('model', file)
    form.append('name', file.name)
    try {
      await modelsAPI.upload(form)
      toast.success('Model uploaded successfully!')
      loadModels()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Upload failed')
    }
    setUploading(false)
    setUploadPct(0)
  }, [])

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleDeploy = async (modelId: string) => {
    setDeploying(modelId)
    try {
      await deployAPI.deploy({ modelId, target: 'local' })
      toast.success('Deployment started!')
      loadModels()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Deploy failed')
    }
    setDeploying(null)
  }

  const liveCount = models.filter(m => m.status === 'live').length
  const buildingCount = models.filter(m => m.status === 'building').length

  return (
    <div className="min-h-screen">
      <Toaster position="top-right" toastOptions={{
        style: { background: '#1a1a2e', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }
      }} />
      <AnimatedBackground />

      {/* Navbar */}
      <nav className="border-b border-white/5 bg-black/20 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
              <Zap size={16} className="text-white" />
            </div>
            <span className="font-semibold">SmartML Deploy</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-white/40">
              Hey, <span className="text-white/70">{user.username}</span>
            </div>
            <button
              onClick={() => { localStorage.clear(); navigate('/') }}
              className="flex items-center gap-2 text-white/30 hover:text-white/70 text-sm transition-colors"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-4 mb-8"
        >
          {[
            { label: 'Total Models', value: models.length, icon: Box, color: 'text-indigo-400' },
            { label: 'Live Endpoints', value: liveCount, icon: Activity, color: 'text-emerald-400' },
            { label: 'Building', value: buildingCount, icon: Cpu, color: 'text-amber-400' },
          ].map(({ label, value, icon: Icon, color }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <GlassCard className="p-5 flex items-center gap-4">
                <div className={cn("w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center", color)}>
                  <Icon size={18} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{value}</div>
                  <div className="text-xs text-white/40">{label}</div>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </motion.div>

        {/* Upload area */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <GlassCard className={cn(
            "relative overflow-hidden transition-all duration-300",
            dragOver && "border-indigo-500/50 bg-indigo-500/5"
          )}>
            <div
              className="p-8 text-center cursor-pointer"
              onDragOver={e => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => !uploading && document.getElementById('file-input')?.click()}
            >
              <input
                id="file-input"
                type="file"
                className="hidden"
                accept=".pkl,.h5,.onnx,.pt,.joblib"
                onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
              />

              <AnimatePresence mode="wait">
                {uploading ? (
                  <motion.div key="uploading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <Loader2 size={32} className="text-indigo-400 animate-spin mx-auto mb-3" />
                    <p className="text-white/70 font-medium mb-3">Uploading & detecting framework...</p>
                    <div className="max-w-xs mx-auto bg-white/5 rounded-full h-1.5 overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${uploadPct}%` }}
                        transition={{ ease: 'easeOut' }}
                      />
                    </div>
                    <p className="text-white/30 text-xs mt-2">{uploadPct}%</p>
                  </motion.div>
                ) : (
                  <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <motion.div
                      animate={dragOver ? { scale: 1.1, rotate: 5 } : { scale: 1, rotate: 0 }}
                      className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4"
                    >
                      <Upload size={24} className="text-indigo-400" />
                    </motion.div>
                    <p className="text-white/70 font-medium mb-1">
                      {dragOver ? 'Drop it!' : 'Drop your ML model here'}
                    </p>
                    <p className="text-white/30 text-sm">
                      Supports .pkl · .h5 · .onnx · .pt · .joblib — up to 500MB
                    </p>
                    <div className="flex items-center justify-center gap-2 mt-4">
                      <div className="h-px w-16 bg-white/10" />
                      <span className="text-white/20 text-xs">or click to browse</span>
                      <div className="h-px w-16 bg-white/10" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </GlassCard>
        </motion.div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-6 bg-white/5 rounded-xl p-1 w-fit">
          {(['models', 'activity'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize",
                activeTab === tab
                  ? "bg-white/10 text-white"
                  : "text-white/30 hover:text-white/60"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Models list */}
        <AnimatePresence mode="wait">
          {activeTab === 'models' && (
            <motion.div
              key="models"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {models.length === 0 ? (
                <GlassCard className="p-16 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
                    <Box size={28} className="text-white/20" />
                  </div>
                  <p className="text-white/40 font-medium">No models yet</p>
                  <p className="text-white/20 text-sm mt-1">Upload a model above to get started</p>
                </GlassCard>
              ) : (
                <div className="space-y-3">
                  {models.map((model, i) => {
                    const status = STATUS_CONFIG[model.status] || STATUS_CONFIG.queued
                    const StatusIcon = status.icon
                    const frameworkGrad = FRAMEWORK_COLORS[model.framework] || 'from-white/5 to-white/[0.02] border-white/10'

                    return (
                      <motion.div
                        key={model.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <GlassCard className={cn(
                          "p-5 bg-gradient-to-r border",
                          frameworkGrad
                        )}>
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0">
                                <Server size={18} className="text-white/40" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-sm truncate">{model.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-xs text-white/30 capitalize">{model.framework}</span>
                                  <span className="text-white/10">·</span>
                                  <span className="text-xs text-white/30">
                                    {(model.fileSize / 1024).toFixed(1)} KB
                                  </span>
                                  <span className="text-white/10">·</span>
                                  <span className="text-xs text-white/30">v{model.version}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 flex-shrink-0">
                              <span className={cn(
                                "flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg",
                                status.color
                              )}>
                                <StatusIcon
                                  size={11}
                                  className={model.status === 'building' ? 'animate-spin' : ''}
                                />
                                {status.label}
                              </span>

                              {model.status === 'uploaded' && (
                                <motion.button
                                  onClick={() => handleDeploy(model.id)}
                                  disabled={deploying === model.id}
                                  whileHover={{ scale: 1.03 }}
                                  whileTap={{ scale: 0.97 }}
                                  className="flex items-center gap-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/30 text-indigo-300 text-xs font-medium px-3 py-1.5 rounded-lg transition-all"
                                >
                                  {deploying === model.id
                                    ? <Loader2 size={11} className="animate-spin" />
                                    : <><Plus size={11} /> Deploy</>
                                  }
                                </motion.button>
                              )}

                              {model.status === 'live' && model.deployments?.[0]?.endpoint && (
                                <a
                                  href={model.deployments[0].endpoint?.replace('/predict', '/docs')}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1.5 text-emerald-400 text-xs hover:text-emerald-300 transition-colors"
                                >
                                  View endpoint <ChevronRight size={12} />
                                </a>
                              )}
                            </div>
                          </div>
                        </GlassCard>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'activity' && (
            <motion.div
              key="activity"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <GlassCard className="p-16 text-center">
                <Activity size={28} className="text-white/20 mx-auto mb-3" />
                <p className="text-white/40 font-medium">Activity log</p>
                <p className="text-white/20 text-sm mt-1">Deployment logs will appear here</p>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}