import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { requireAuth } from '../middleware/auth';

const router = Router();
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

router.use(requireAuth);

router.post('/upload', upload.single('file'), (req: Request, res: Response) => {
  // For demo purposes, serve via /uploads
  const filename = (req.file as any)?.filename;
  if (!filename) return res.status(400).json({ error: 'No file' });
  const url = `/uploads/${filename}`;
  res.json({ url });
});

export default router;
