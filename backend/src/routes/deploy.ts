import { Router, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import axios from 'axios'
import { v4 as uuid } from 'uuid'

const router = Router()
const prisma = new PrismaClient()

// Find a free port between 8100 and 8999
async function getFreePort(): Promise<number> {
  const deployments = await prisma.deployment.findMany({
    where: { status: { in: ['live', 'building'] } },
    select: { port: true }
  })
  const usedPorts = deployments.map(d => d.port).filter(Boolean)
  for (let port = 8100; port < 8999; port++) {
    if (!usedPorts.includes(port)) return port
  }
  throw new Error('No free ports available')
}

// POST /api/deploy
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { modelId, target = 'local' } = req.body

  if (!modelId) return res.status(400).json({ error: 'modelId is required' })

  try {
    // Check model exists and belongs to user
    const model = await prisma.mLModel.findFirst({
      where: { id: modelId, userId: req.userId }
    })
    if (!model) return res.status(404).json({ error: 'Model not found' })

    const port = await getFreePort()
    const deploymentId = uuid()

    // Create deployment record
    const deployment = await prisma.deployment.create({
      data: {
        id: deploymentId,
        modelId,
        target,
        status: 'building',
        port,
      }
    })

    // Update model status to building
    await prisma.mLModel.update({
      where: { id: modelId },
      data: { status: 'building' }
    })

    // Trigger ML service build in background (don't await)
    triggerBuild(model, deployment, port).catch(async (err) => {
      console.error('Build failed:', err.message)
      await prisma.deployment.update({
        where: { id: deploymentId },
        data: { status: 'failed' }
      })
      await prisma.mLModel.update({
        where: { id: modelId },
        data: { status: 'failed' }
      })
    })

    res.json({
      message: 'Deployment started',
      deploymentId: deployment.id,
      status: 'building',
      port
    })

  } catch (err: any) {
    console.error(err)
    res.status(500).json({ error: err.message || 'Deploy failed' })
  }
})

async function triggerBuild(model: any, deployment: any, port: number) {
  const ML_SERVICE = process.env.ML_SERVICE_URL || 'http://localhost:8000'

  // Step 1: Build the Docker image
  const buildRes = await axios.post(`${ML_SERVICE}/build`, {
    model_id: model.id,
    file_path: model.filePath,
    framework: model.framework,
    deployment_id: deployment.id
  }, { timeout: 300000 }) // 5 min timeout for build

  const { image_tag } = buildRes.data

  // Step 2: Run the container
  const runRes = await axios.post(`${ML_SERVICE}/run`, {
    image_tag,
    deployment_id: deployment.id,
    port
  }, { timeout: 60000 })

  const { container_id, endpoint } = runRes.data

  // Step 3: Mark as live
  await prisma.deployment.update({
    where: { id: deployment.id },
    data: {
      status: 'live',
      containerid: container_id,
      endpoint
    }
  })

  await prisma.mLModel.update({
    where: { id: model.id },
    data: { status: 'live' }
  })

  console.log(`✅ Model ${model.name} deployed at ${endpoint}`)
}

// GET /api/deploy/:id/status
router.get('/:id/status', authMiddleware, async (req: AuthRequest, res: Response) => {
  const deployment = await prisma.deployment.findUnique({
    where: { id: req.params.id }
  })
  if (!deployment) return res.status(404).json({ error: 'Not found' })
  res.json(deployment)
})

export default router