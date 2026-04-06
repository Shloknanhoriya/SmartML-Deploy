import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import morgan from 'morgan'
import authRoutes from './routes/auth'
import modelRoutes from './routes/models'
import deployRoutes from './routes/deploy'

dotenv.config()
const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())
app.use(morgan('dev'))  // logs every request in terminal

app.use('/api/auth', authRoutes)
app.use('/api/models', modelRoutes)
app.use('/api/deploy', deployRoutes)

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`)
})