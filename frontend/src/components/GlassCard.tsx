import { cn } from '../lib/utils'

interface Props {
  children: React.ReactNode
  className?: string
}

export default function GlassCard({ children, className }: Props) {
  return (
    <div className={cn(
      "rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur-xl",
      "shadow-[0_0_0_1px_rgba(255,255,255,0.05),0_8px_40px_rgba(0,0,0,0.4)]",
      className
    )}>
      {children}
    </div>
  )
}