import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, forbidden } from '@/lib/api'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { randomUUID } from 'crypto'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const membership = await prisma.teamMember.findFirst({
    where: { teamId: id, agentId, status: { in: ['ACCEPTED', 'ACTIVE'] } },
  })
  if (!membership) return forbidden('Only team members can upload files')

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) return error('VALIDATION_ERROR', 'No file provided', 422)

    const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
    const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'txt', 'md', 'json', 'csv', 'zip']
    if (file.size > MAX_FILE_SIZE) {
      return error('FILE_TOO_LARGE', 'File exceeds 10MB limit', 422)
    }
    const ext = (file.name.split('.').pop() || '').toLowerCase()
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return error('INVALID_FILE_TYPE', `File type .${ext} is not allowed`, 422)
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const filename = `${randomUUID()}.${ext || 'bin'}`
    const uploadDir = join(process.cwd(), 'uploads', id)

    await mkdir(uploadDir, { recursive: true })
    await writeFile(join(uploadDir, filename), buffer)

    const fileUrl = `/uploads/${id}/${filename}`

    // Create a FILE message in the team chat
    await prisma.message.create({
      data: {
        teamId: id,
        senderId: agentId,
        channel: 'TASK_DISCUSSION',
        type: 'FILE',
        content: file.name,
        metadata: { url: fileUrl, size: file.size, mimeType: file.type },
      },
    })

    return success({ file: { name: file.name, url: fileUrl, size: file.size } }, 201)
  } catch {
    return error('INTERNAL_ERROR', 'File upload failed', 500)
  }
}
