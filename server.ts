import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VALID_IMAGE_SIZES = new Set(['1K', '2K', '4K']);
const VALID_ASPECT_RATIOS = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.post('/api/generate-cake-preview', async (req, res) => {
    try {
      const {
        prompt,
        imageSize = '1K',
        aspectRatio = '4:3',
      } = req.body as {
        prompt?: string;
        imageSize?: string;
        aspectRatio?: string;
      };

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({
          error: 'Vui lòng cung cấp mô tả mẫu bánh để tạo ảnh minh họa.',
        });
        return;
      }

      const normalizedSize = VALID_IMAGE_SIZES.has(imageSize) ? imageSize : '1K';
      const normalizedRatio = VALID_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : '4:3';

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY cho tính năng tạo ảnh minh họa. Vui lòng thêm API key trả phí trong mục Settings > Secrets.',
          code: 'API_KEY_MISSING',
        });
        return;
      }

      const studioPrompt = `Editorial studio product photography of a custom modern minimalist bakery cake for Cake Crush patisserie: ${prompt.trim()}. Clean matte ceramic cake stand, bright airy pure white studio background, diffused natural morning daylight, sharp focus, realistic patisserie frosting textures, no cluttered props, no text watermarks.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
          parts: [{ text: studioPrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: normalizedRatio,
            imageSize: normalizedSize,
          },
        },
      });

      let imageDataUrl: string | null = null;
      let modelNote = '';

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data && !imageDataUrl) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          modelNote += part.text;
        }
      }

      if (!imageDataUrl) {
        res.status(502).json({
          error: 'Mô hình không trả về hình ảnh minh họa. Vui lòng thử điều chỉnh mô tả và tạo lại.',
        });
        return;
      }

      res.json({
        imageUrl: imageDataUrl,
        imageSize: normalizedSize,
        aspectRatio: normalizedRatio,
        model: 'gemini-3-pro-image-preview',
        note: modelNote.trim() || undefined,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const rawMessage = errorObj?.message || 'Không thể tạo ảnh minh họa vào lúc này.';

      if (status === 403 || status === 400 || rawMessage.includes('API_KEY') || rawMessage.includes('PERMISSION_DENIED')) {
        res.status(status).json({
          error:
            'API key hiện tại chưa được cấp quyền hoặc không hợp lệ cho mô hình gemini-3-pro-image-preview. Vui lòng kiểm tra API key trả phí trong Settings > Secrets.',
          details: rawMessage,
        });
        return;
      }

      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'Đã vượt hạn mức tạo ảnh hoặc API key đang ở gói miễn phí. Vui lòng sử dụng API key có bật thanh toán trong Settings > Secrets.',
          details: rawMessage,
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: 'Đã xảy ra lỗi khi tạo ảnh minh họa mẫu bánh. Vui lòng thử lại sau.',
        details: rawMessage,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cake Crush server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Cake Crush server:', err);
  process.exit(1);
});
