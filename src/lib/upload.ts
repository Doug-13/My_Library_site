import { api } from './api';

type Kind = 'book-cover' | 'profile' | 'community-cover' | 'book-pdf';

/** Arquivos vão direto do navegador para o Cloudflare R2, com um endereço assinado pela API. */
async function send(kind: Kind, body: Blob, contentType: string, onProgress?: (pct: number) => void) {
  const target = await api.post<{ uploadUrl: string; publicUrl: string; key: string }>('/storage/upload-url', { kind, contentType });
  await new Promise<void>((resolve, reject) => {
    const x = new XMLHttpRequest(); // fetch não informa o progresso do envio
    x.open('PUT', target.uploadUrl);
    x.setRequestHeader('Content-Type', contentType);
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)); };
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error('O arquivo não foi aceito. Tente de novo.')));
    x.onerror = () => reject(new Error('O envio do arquivo falhou. Confira sua internet e tente de novo.'));
    x.send(body);
  });
  return target;
}

/** Reduz a imagem antes de enviar: fotos de celular têm vários megabytes. */
async function shrink(file: File, max: number): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => { throw new Error('Não foi possível abrir esta imagem. Use uma foto JPG ou PNG.'); });
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff'; // PNG transparente viraria preto em JPG
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível preparar a imagem.'))), 'image/jpeg', 0.85));
}

export async function uploadImage(kind: 'book-cover' | 'profile' | 'community-cover', file: File): Promise<string> {
  return (await send(kind, await shrink(file, kind === 'community-cover' ? 1600 : 800), 'image/jpeg')).publicUrl;
}

export async function uploadPdf(file: File, onProgress: (pct: number) => void) {
  const { publicUrl, key } = await send('book-pdf', file, 'application/pdf', onProgress);
  return { pdf_url: publicUrl, pdf_name: file.name.slice(0, 255), pdf_size: file.size, pdf_storage_path: key };
}

/** Apaga um arquivo antigo do usuário. Se falhar, ele só fica sem uso; a API ignora endereços de fora. */
export async function removeFile(url?: string | null) {
  if (url) await api.post('/storage/delete', { url }).catch(() => {});
}
