/**
 * Mercenta Automated Email Engine (Novu / Resend compatible).
 * Localized watchlist alert templates across all 10 supported languages,
 * with a working "Send Test Alert Email" path. Simulates delivery when no
 * email API key is configured; calls the live Resend API otherwise.
 */
import { getStorage, decryptValue } from './db.ts';

export type AlertKind = 'buy_box_change' | 'hijacker' | 'stockout' | 'price_drop';
export type EmailLocale = 'en' | 'ja' | 'de' | 'fr' | 'es' | 'it' | 'pt' | 'ar' | 'hi' | 'nl';

export const SUPPORTED_EMAIL_LOCALES: EmailLocale[] = [
  'en', 'ja', 'de', 'fr', 'es', 'it', 'pt', 'ar', 'hi', 'nl',
];

interface AlertTemplate {
  subject: (asin: string) => string;
  heading: string;
  body: (asin: string, detail: string) => string;
  cta: string;
}

type TemplateSet = Record<AlertKind, AlertTemplate>;

const TEMPLATES: Record<EmailLocale, TemplateSet> = {
  en: {
    buy_box_change: {
      subject: (asin) => `Buy Box change detected on ${asin}`,
      heading: 'Buy Box Alert',
      body: (asin, d) => `The Buy Box owner for ${asin} has changed. ${d}`,
      cta: 'Open Pulse Tracker',
    },
    hijacker: {
      subject: (asin) => `Possible hijacker on your listing ${asin}`,
      heading: 'Hijacker Alert',
      body: (asin, d) => `New unauthorized sellers appeared on ${asin}. ${d}`,
      cta: 'Review Sellers Now',
    },
    stockout: {
      subject: (asin) => `Low stock warning for ${asin}`,
      heading: 'Stockout Risk',
      body: (asin, d) => `Estimated inventory for ${asin} is running low. ${d}`,
      cta: 'View Stock Estimate',
    },
    price_drop: {
      subject: (asin) => `Price drop detected on ${asin}`,
      heading: 'Price Drop Alert',
      body: (asin, d) => `The price on ${asin} dropped below your threshold. ${d}`,
      cta: 'See Price History',
    },
  },
  ja: {
    buy_box_change: {
      subject: (asin) => `${asin} のカート獲得者が変更されました`,
      heading: 'カートボックス通知',
      body: (asin, d) => `${asin} のカート獲得者が変わりました。${d}`,
      cta: 'Pulseトラッカーを開く',
    },
    hijacker: {
      subject: (asin) => `${asin} に相乗り出品者の可能性`,
      heading: '相乗り出品アラート',
      body: (asin, d) => `${asin} に新しい無許可出品者が出現しました。${d}`,
      cta: '出品者を確認',
    },
    stockout: {
      subject: (asin) => `${asin} の在庫残りわずか`,
      heading: '在庫切れリスク',
      body: (asin, d) => `${asin} の推定在庫が少なくなっています。${d}`,
      cta: '在庫推定を見る',
    },
    price_drop: {
      subject: (asin) => `${asin} の価格下落を検出`,
      heading: '価格下落通知',
      body: (asin, d) => `${asin} の価格がしきい値を下回りました。${d}`,
      cta: '価格履歴を見る',
    },
  },
  de: {
    buy_box_change: {
      subject: (asin) => `Buy-Box-Wechsel bei ${asin} erkannt`,
      heading: 'Buy-Box-Warnung',
      body: (asin, d) => `Der Buy-Box-Inhaber für ${asin} hat sich geändert. ${d}`,
      cta: 'Pulse Tracker öffnen',
    },
    hijacker: {
      subject: (asin) => `Möglicher Hijacker auf ${asin}`,
      heading: 'Hijacker-Warnung',
      body: (asin, d) => `Neue nicht autorisierte Verkäufer auf ${asin}. ${d}`,
      cta: 'Verkäufer prüfen',
    },
    stockout: {
      subject: (asin) => `Niedriger Lagerbestand bei ${asin}`,
      heading: 'Stockout-Risiko',
      body: (asin, d) => `Der geschätzte Bestand für ${asin} wird knapp. ${d}`,
      cta: 'Bestandsschätzung ansehen',
    },
    price_drop: {
      subject: (asin) => `Preissenkung bei ${asin} erkannt`,
      heading: 'Preisalarm',
      body: (asin, d) => `Der Preis für ${asin} fiel unter Ihren Schwellenwert. ${d}`,
      cta: 'Preisverlauf ansehen',
    },
  },
  fr: {
    buy_box_change: {
      subject: (asin) => `Changement de Buy Box détecté sur ${asin}`,
      heading: 'Alerte Buy Box',
      body: (asin, d) => `Le détenteur de la Buy Box pour ${asin} a changé. ${d}`,
      cta: 'Ouvrir Pulse Tracker',
    },
    hijacker: {
      subject: (asin) => `Vendeur non autorisé possible sur ${asin}`,
      heading: 'Alerte Hijacker',
      body: (asin, d) => `De nouveaux vendeurs non autorisés sur ${asin}. ${d}`,
      cta: 'Vérifier les vendeurs',
    },
    stockout: {
      subject: (asin) => `Stock faible pour ${asin}`,
      heading: 'Risque de rupture',
      body: (asin, d) => `Le stock estimé pour ${asin} est faible. ${d}`,
      cta: 'Voir l’estimation du stock',
    },
    price_drop: {
      subject: (asin) => `Baisse de prix détectée sur ${asin}`,
      heading: 'Alerte de prix',
      body: (asin, d) => `Le prix de ${asin} est passé sous votre seuil. ${d}`,
      cta: 'Voir l’historique des prix',
    },
  },
  es: {
    buy_box_change: {
      subject: (asin) => `Cambio de Buy Box detectado en ${asin}`,
      heading: 'Alerta de Buy Box',
      body: (asin, d) => `El propietario de la Buy Box de ${asin} ha cambiado. ${d}`,
      cta: 'Abrir Pulse Tracker',
    },
    hijacker: {
      subject: (asin) => `Posible vendedor no autorizado en ${asin}`,
      heading: 'Alerta de Hijacker',
      body: (asin, d) => `Nuevos vendedores no autorizados en ${asin}. ${d}`,
      cta: 'Revisar vendedores',
    },
    stockout: {
      subject: (asin) => `Inventario bajo para ${asin}`,
      heading: 'Riesgo de agotamiento',
      body: (asin, d) => `El inventario estimado de ${asin} se está agotando. ${d}`,
      cta: 'Ver estimación de stock',
    },
    price_drop: {
      subject: (asin) => `Bajada de precio detectada en ${asin}`,
      heading: 'Alerta de precio',
      body: (asin, d) => `El precio de ${asin} cayó por debajo de tu umbral. ${d}`,
      cta: 'Ver historial de precios',
    },
  },
  it: {
    buy_box_change: {
      subject: (asin) => `Cambio Buy Box rilevato su ${asin}`,
      heading: 'Avviso Buy Box',
      body: (asin, d) => `Il proprietario della Buy Box per ${asin} è cambiato. ${d}`,
      cta: 'Apri Pulse Tracker',
    },
    hijacker: {
      subject: (asin) => `Possibile hijacker su ${asin}`,
      heading: 'Avviso Hijacker',
      body: (asin, d) => `Nuovi venditori non autorizzati su ${asin}. ${d}`,
      cta: 'Controlla i venditori',
    },
    stockout: {
      subject: (asin) => `Scorte in esaurimento per ${asin}`,
      heading: 'Rischio esaurimento',
      body: (asin, d) => `Le scorte stimate per ${asin} si stanno esaurendo. ${d}`,
      cta: 'Vedi stima scorte',
    },
    price_drop: {
      subject: (asin) => `Calo di prezzo rilevato su ${asin}`,
      heading: 'Avviso prezzo',
      body: (asin, d) => `Il prezzo di ${asin} è sceso sotto la soglia. ${d}`,
      cta: 'Vedi cronologia prezzi',
    },
  },
  pt: {
    buy_box_change: {
      subject: (asin) => `Mudança de Buy Box detectada em ${asin}`,
      heading: 'Alerta de Buy Box',
      body: (asin, d) => `O dono da Buy Box de ${asin} mudou. ${d}`,
      cta: 'Abrir Pulse Tracker',
    },
    hijacker: {
      subject: (asin) => `Possível vendedor não autorizado em ${asin}`,
      heading: 'Alerta de Hijacker',
      body: (asin, d) => `Novos vendedores não autorizados em ${asin}. ${d}`,
      cta: 'Revisar vendedores',
    },
    stockout: {
      subject: (asin) => `Estoque baixo para ${asin}`,
      heading: 'Risco de ruptura',
      body: (asin, d) => `O estoque estimado de ${asin} está acabando. ${d}`,
      cta: 'Ver estimativa de estoque',
    },
    price_drop: {
      subject: (asin) => `Queda de preço detectada em ${asin}`,
      heading: 'Alerta de preço',
      body: (asin, d) => `O preço de ${asin} caiu abaixo do seu limite. ${d}`,
      cta: 'Ver histórico de preços',
    },
  },
  ar: {
    buy_box_change: {
      subject: (asin) => `تغيير في صندوق الشراء لـ ${asin}`,
      heading: 'تنبيه صندوق الشراء',
      body: (asin, d) => `تغيّر مالك صندوق الشراء للمنتج ${asin}. ${d}`,
      cta: 'افتح Pulse Tracker',
    },
    hijacker: {
      subject: (asin) => `بائع غير مصرح به محتمل على ${asin}`,
      heading: 'تنبيه بائع غير مصرح',
      body: (asin, d) => `ظهر بائعون غير مصرح بهم على ${asin}. ${d}`,
      cta: 'راجع البائعين',
    },
    stockout: {
      subject: (asin) => `تحذير انخفاض المخزون لـ ${asin}`,
      heading: 'خطر نفاد المخزون',
      body: (asin, d) => `المخزون المقدر لـ ${asin} ينخفض. ${d}`,
      cta: 'عرض تقدير المخزون',
    },
    price_drop: {
      subject: (asin) => `انخفاض سعر ${asin}`,
      heading: 'تنبيه السعر',
      body: (asin, d) => `انخفض سعر ${asin} دون الحد المحدد. ${d}`,
      cta: 'عرض سجل الأسعار',
    },
  },
  hi: {
    buy_box_change: {
      subject: (asin) => `${asin} पर Buy Box बदलाव का पता चला`,
      heading: 'Buy Box अलर्ट',
      body: (asin, d) => `${asin} का Buy Box मालिक बदल गया है। ${d}`,
      cta: 'Pulse Tracker खोलें',
    },
    hijacker: {
      subject: (asin) => `${asin} पर संभावित अनधिकृत विक्रेता`,
      heading: 'हाईजैकर अलर्ट',
      body: (asin, d) => `${asin} पर नए अनधिकृत विक्रेता दिखे। ${d}`,
      cta: 'विक्रेता देखें',
    },
    stockout: {
      subject: (asin) => `${asin} के लिए कम स्टॉक चेतावनी`,
      heading: 'स्टॉक खत्म होने का जोखिम',
      body: (asin, d) => `${asin} का अनुमानित स्टॉक कम हो रहा है। ${d}`,
      cta: 'स्टॉक अनुमान देखें',
    },
    price_drop: {
      subject: (asin) => `${asin} पर कीमत गिरावट`,
      heading: 'मूल्य अलर्ट',
      body: (asin, d) => `${asin} की कीमत आपकी सीमा से नीचे गई। ${d}`,
      cta: 'मूल्य इतिहास देखें',
    },
  },
  nl: {
    buy_box_change: {
      subject: (asin) => `Buy Box-wijziging gedetecteerd op ${asin}`,
      heading: 'Buy Box-melding',
      body: (asin, d) => `De Buy Box-eigenaar van ${asin} is gewijzigd. ${d}`,
      cta: 'Open Pulse Tracker',
    },
    hijacker: {
      subject: (asin) => `Mogelijke hijacker op ${asin}`,
      heading: 'Hijacker-melding',
      body: (asin, d) => `Nieuwe ongeautoriseerde verkopers op ${asin}. ${d}`,
      cta: 'Verkopers controleren',
    },
    stockout: {
      subject: (asin) => `Lage voorraad voor ${asin}`,
      heading: 'Voorraadrisico',
      body: (asin, d) => `De geschatte voorraad van ${asin} raakt op. ${d}`,
      cta: 'Voorraadschatting bekijken',
    },
    price_drop: {
      subject: (asin) => `Prijsdaling gedetecteerd op ${asin}`,
      heading: 'Prijsmelding',
      body: (asin, d) => `De prijs van ${asin} zakte onder je drempel. ${d}`,
      cta: 'Prijsgeschiedenis bekijken',
    },
  },
};

// ---------------------------------------------------------------------------
// Rendering + delivery
// ---------------------------------------------------------------------------

export interface RenderedEmail {
  subject: string;
  html: string;
  locale: EmailLocale;
  kind: AlertKind;
}

export function renderAlertEmail(params: {
  kind: AlertKind;
  locale: EmailLocale;
  asin: string;
  detail: string;
  appUrl?: string;
}): RenderedEmail {
  const locale = SUPPORTED_EMAIL_LOCALES.includes(params.locale) ? params.locale : 'en';
  const tpl = TEMPLATES[locale][params.kind];
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const appUrl = params.appUrl ?? 'https://pulse.mercenta.co.uk';
  const html = `<!doctype html>
<html lang="${locale}" dir="${dir}">
<body style="margin:0;background:#000000;color:#FFFFFF;font-family:system-ui,Segoe UI,Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px;">
    <div style="font-weight:800;font-size:18px;letter-spacing:0.5px;margin-bottom:24px;">Pulse <span style="opacity:0.6;">by Mercenta</span></div>
    <div style="background:#0F0F0F;border:1px solid #262626;border-radius:14px;padding:28px 24px;">
      <h1 style="margin:0 0 12px;font-size:20px;">${tpl.heading}</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;opacity:0.9;">${tpl.body(params.asin, params.detail)}</p>
      <a href="${appUrl}/app" style="display:inline-block;background:#FFFFFF;color:#000000;font-weight:700;font-size:13px;padding:10px 18px;border-radius:8px;text-decoration:none;">${tpl.cta}</a>
    </div>
    <p style="margin-top:20px;font-size:11px;opacity:0.5;">Mercenta Partners Ltd · You can disable alerts in Pulse settings.</p>
  </div>
</body>
</html>`;
  return { subject: tpl.subject(params.asin), html, locale, kind: params.kind };
}

export interface SendResult {
  ok: boolean;
  mode: 'live' | 'simulated';
  detail: string;
}

async function getEmailApiKey(): Promise<string | null> {
  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (encryptionKey) {
    try {
      const cfg = await getStorage().getServiceConfig('email_engine');
      if (cfg?.encrypted_value) {
        const parsed = JSON.parse(decryptValue(cfg.encrypted_value, encryptionKey)) as { apiKey?: string };
        if (parsed.apiKey) return parsed.apiKey;
      }
    } catch {
      // Fall through to .env
    }
  }
  return process.env.EMAIL_API_KEY ?? null;
}

/** Sends a rendered alert email through Resend; simulates when no live key exists. */
export async function sendAlertEmail(to: string, email: RenderedEmail): Promise<SendResult> {
  const apiKey = await getEmailApiKey();
  const isTestKey = !apiKey || apiKey === 'test' || apiKey.startsWith('test-');
  if (isTestKey) {
    return {
      ok: true,
      mode: 'simulated',
      detail: `Simulated delivery to ${to}: "${email.subject}" (${email.locale}/${email.kind}).`,
    };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Pulse Alerts <alerts@mercenta.co.uk>',
        to: [to],
        subject: email.subject,
        html: email.html,
      }),
    });
    if (!res.ok) {
      return { ok: false, mode: 'live', detail: `Resend API error: ${res.status}` };
    }
    return { ok: true, mode: 'live', detail: `Delivered to ${to} via Resend.` };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, mode: 'live', detail: `Email delivery failed: ${message}` };
  }
}
