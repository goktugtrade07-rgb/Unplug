export function coachFriendlyError(status: number): string {
  switch (status) {
    case 400:
      return 'Mesaj boş olamaz.';
    case 429:
      return 'AI koç şu an meşgul. Birkaç saniye sonra tekrar deneyin.';
    case 503:
      return 'AI koç yapılandırılmamış. Lütfen daha sonra tekrar deneyin.';
    default:
      return 'AI koça ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.';
  }
}

export async function readCoachReply(response: Response): Promise<string> {
  if (!response.ok) {
    // Do not assume the body is JSON. HTML/text error pages must not crash the app.
    return Promise.reject(new Error(coachFriendlyError(response.status)));
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Error('AI koç yanıtı okunamadı. Lütfen tekrar deneyin.');
  }

  let data: { reply?: unknown };
  try {
    data = (await response.json()) as { reply?: unknown };
  } catch {
    throw new Error('AI koç yanıtı okunamadı. Lütfen tekrar deneyin.');
  }

  if (typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('AI koç boş bir yanıt döndürdü. Lütfen tekrar deneyin.');
  }
  return data.reply.trim();
}
