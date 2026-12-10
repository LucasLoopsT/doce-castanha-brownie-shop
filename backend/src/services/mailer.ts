import { MailError } from '../utils/errors';

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  enviar(email: Email): Promise<void>;
}

export interface ResendMailerOptions {
  apiKey: string;
  /** Ex.: "Meu App <nao-responda@seudominio.com.br>" (domínio verificado na Resend). */
  from: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** Envio pela API HTTP da Resend (sem SDK: só `fetch`, fácil de testar e sem dependência extra). */
export function createResendMailer(opts: ResendMailerOptions): Mailer {
  const f = opts.fetchImpl ?? fetch;
  return {
    async enviar(email) {
      let res: Response;
      try {
        res = await f('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${opts.apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: opts.from, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
          signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
        });
      } catch {
        throw new MailError('Falha de rede ao chamar a Resend.');
      }
      if (!res.ok) {
        let detalhe = '';
        try {
          detalhe = ((await res.json()) as { message?: string }).message ?? '';
        } catch {
          /* corpo sem JSON */
        }
        throw new MailError(`Resend respondeu ${res.status}${detalhe ? `: ${detalhe}` : ''}`);
      }
    },
  };
}

/** Desenvolvimento: imprime o e-mail (com o código) no console em vez de enviar. A config recusa este driver em produção. */
export function createConsoleMailer(log: (msg: string) => void = console.log): Mailer {
  return {
    async enviar(email) {
      log(`[mail:console] Para: ${email.to} | ${email.subject}\n${email.text}`);
    },
  };
}

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function montarEmailDeCodigo(p: { para: string; appName: string; codigo: string; ttlMin: number }): Email {
  const subject = `${p.codigo} é o seu código de acesso — ${p.appName}`;
  const text = `Seu código de acesso ao ${p.appName}: ${p.codigo}\n\nEle vale por ${p.ttlMin} minutos e só pode ser usado uma vez.\nSe você não pediu este código, ignore esta mensagem.`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#0f172a">
<h2 style="margin:0 0 12px">${escapar(p.appName)}</h2>
<p style="margin:0 0 16px">Use o código abaixo para entrar:</p>
<p style="font-size:32px;letter-spacing:8px;font-weight:700;margin:0 0 16px">${escapar(p.codigo)}</p>
<p style="margin:0;color:#475569;font-size:14px">Ele vale por ${p.ttlMin} minutos e só pode ser usado uma vez. Se você não pediu este código, ignore esta mensagem.</p>
</div>`;
  return { to: p.para, subject, text, html };
}
