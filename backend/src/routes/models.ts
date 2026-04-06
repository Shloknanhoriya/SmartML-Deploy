import { Router, Response } from 'express'
import multer from 'multer'
import { v4 as uuid } from 'uuid'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import axios from 'axios'
import path from 'path'
import fs from 'fs'

const router = Router()
const prisma = new PrismaClient()

// Store files in /tmp/uploads with UUID names (security best practice)
const upload = multer({
  dest: '/tmp/smartml-uploads/',
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pkl', '.h5', '.onnx', '.pt', '.joblib']
    const ext = path.extname(file.originalname).toLowerCase()
    if (allowed.includes(ext)) cb(null, true)
    else cb(new Error(`Unsupported file type. Allowed: ${allowed.join(', ')}`))
  }
})

// POST /api/models/upload
router.post('/upload', authMiddleware, upload.single('model'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' })

    const modelName = req.body.name || req.file.originalname
    
    // Ask ML service to detect the framework
    const detectRes = await axios.post(`${process.env.ML_SERVICE_URL}/detect-framework`, {
      file_path: req.file.path,
      original_name: req.file.originalname
    })
    const { framework } = detectRes.data

    const model = await prisma.mLModel.create({
      data: {
        id: uuid(),
        name: modelName,
        framework,
        filePath: req.file.path,
        fileSize: req.file.size,
        userId: req.userId!,
        status: 'uploaded'
      }
    })

    res.status(201).json({ 
      message: 'Model uploaded successfully',
      model: { id: model.id, name: model.name, framework, status: 'uploaded' }
    })
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Upload failed' })
  }
})

// GET /api/models — list user's models
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  const models = await prisma.mLModel.findMany({
    where: { userId: req.userId },
    include: { deployments: true },
    orderBy: { createdAt: 'desc' }
  })
  res.json(models)
})

export default router