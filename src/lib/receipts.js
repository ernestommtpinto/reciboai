import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function todayPt() {
  return new Intl.DateTimeFormat('pt-PT').format(new Date());
}

function cleanJson(text = '') {
  return String(text)
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
}

function asNumber(value) {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  return Number(String(value).replace(/\s/g, '').replace('€', '').replace(',', '.')) || 0;
}

function normaliseVatRates(vatRates) {
  const source = Array.isArray(vatRates) ? vatRates : [];
  const map = { '6': 0, '13': 0, '23': 0 };

  for (const row of source) {
    const rate = String(row?.rate ?? row?.taxa ?? '').replace('%', '').trim();
    const vat = asNumber(row?.vat ?? row?.iva ?? row?.amount ?? row?.valor);
    if (['6', '13', '23'].includes(rate)) map[rate] += vat;
  }

  return [
    { rate: 6, vat: map['6'] },
    { rate: 13, vat: map['13'] },
    { rate: 23, vat: map['23'] },
  ];
}

function totalVat(vatRates, fallbackVat) {
  const sum = normaliseVatRates(vatRates).reduce((acc, row) => acc + asNumber(row.vat), 0);
  return sum > 0 ? sum : asNumber(fallbackVat);
}

function guessCategory(text = '') {
  const value = text.toLowerCase();
  if (/(galp|bp|repsol|cepsa|prio|combust|gasolina|gasóleo|gasoleo|posto|energia)/.test(value)) return 'Combustível';
  if (/(continente|pingo doce|lidl|auchan|mercadona|minipreço|aldi|supermercado|aliment|restaurante|café|cafe|talho|padaria)/.test(value)) return 'Alimentação';
  if (/(uber|bolt|cp|metro|táxi|taxi|comboio|autocarro|transporte|bilhete|parking|estacionamento)/.test(value)) return 'Transportes';
  if (/(fnac|worten|staples|papelaria|material|escritório|escritorio|papel|tinteiro|computador|teclado|rato|monitor)/.test(value)) return 'Material de escritório';
  if (/(serviço|servico|consultoria|software|assinatura|subscrição|subscricao|hosting|domínio|dominio|contabilidade|advogado)/.test(value)) return 'Serviços';
  if (/(hotel|alojamento|booking|airbnb|viagem)/.test(value)) return 'Viagens';
  if (/(farmácia|farmacia|saúde|saude|clínica|clinica)/.test(value)) return 'Saúde';
  return 'Outros';
}

export function listenReceipts(uid, callback) {
  if (!uid) return () => {};
  const ref = collection(db, 'users', uid, 'receipts');
  const q = query(ref, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => callback(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))),
    (error) => {
      console.warn('Não foi possível carregar recibos:', error.message);
      callback([]);
    },
  );
}

async function callGemini({ apiKey, model, prompt, mimeType, base64 }) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.05,
          response_mime_type: 'application/json',
        },
      }),
    },
  );

  const raw = await response.text();
  console.log(`Gemini response (${model}):`, raw);

  if (!response.ok) {
    throw new Error(`Gemini ${model} respondeu ${response.status}: ${raw.slice(0, 500)}`);
  }

  return JSON.parse(raw);
}

export async function analyseReceiptWithGemini(file) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey || apiKey.includes('COLOCA_AQUI') || apiKey.includes('A_TUA_CHAVE')) {
    throw new Error('Falta a VITE_GEMINI_API_KEY no ficheiro .env.local. Coloca a chave Gemini aí e reinicia o Vite.');
  }

  const imageDataUrl = await toBase64(file);
  const base64 = String(imageDataUrl).split(',')[1];
  const mimeType = file.type || 'image/png';

  const prompt = `
Analisa esta fatura/recibo português e devolve APENAS JSON válido, sem markdown.

Extrai os campos:
{
  "supplier": "nome do fornecedor/empresa",
  "nif": "NIF/NIPC do fornecedor se existir",
  "invoiceNumber": "número da fatura/recibo/talão se existir",
  "date": "data no formato DD/MM/AAAA",
  "amount": número total a pagar em euros,
  "vat": número total de IVA em euros,
  "vatRates": [
    { "rate": 6, "base": número da base tributável se existir, "vat": número do IVA à taxa 6% },
    { "rate": 13, "base": número da base tributável se existir, "vat": número do IVA à taxa 13% },
    { "rate": 23, "base": número da base tributável se existir, "vat": número do IVA à taxa 23% }
  ],
  "paymentMethod": "Multibanco | MB WAY | Cartão | Dinheiro | Transferência | Débito direto | Outro | Desconhecido",
  "category": "Combustível | Alimentação | Transportes | Material de escritório | Serviços | Viagens | Saúde | Outros",
  "notes": "observação curta sobre a confiança da extração"
}

Regras importantes:
- Não inventes valores.
- Se uma taxa de IVA não existir, usa base 0 e vat 0.
- Se o documento mostrar IVA incluído, calcula apenas se estiver claro.
- Usa números em amount, vat, vatRates.base e vatRates.vat.
- A categoria deve ser escolhida pelo tipo de fornecedor/produtos.
- O método de pagamento deve vir do documento; se não aparecer usa "Desconhecido".
`;

  let lastError;
  let result;
  for (const model of GEMINI_MODELS) {
    try {
      result = await callGemini({ apiKey, model, prompt, mimeType, base64 });
      break;
    } catch (error) {
      lastError = error;
      console.warn(error.message);
    }
  }

  if (!result) throw lastError || new Error('Gemini não respondeu.');

  const text = result?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const data = JSON.parse(cleanJson(text));
  const vatRates = normaliseVatRates(data.vatRates);
  const detectedCategory = data.category || guessCategory(`${data.supplier || ''} ${data.notes || ''}`);

  return {
    supplier: data.supplier || file.name.replace(/\.[^/.]+$/, '') || 'Recibo',
    nif: data.nif || '',
    invoiceNumber: data.invoiceNumber || data.invoice_number || data.numeroFatura || data.numero || '',
    date: data.date || todayPt(),
    amount: asNumber(data.amount),
    vat: totalVat(data.vatRates, data.vat),
    vatRates,
    vat6: vatRates.find((row) => row.rate === 6)?.vat || 0,
    vat13: vatRates.find((row) => row.rate === 13)?.vat || 0,
    vat23: vatRates.find((row) => row.rate === 23)?.vat || 0,
    paymentMethod: data.paymentMethod || data.payment_method || data.metodoPagamento || 'Desconhecido',
    category: detectedCategory,
    notes: data.notes || 'Extraído com Gemini.',
    fileName: file.name,
    fileType: file.type,
    fileDataUrl: imageDataUrl,
  };
}

export async function uploadAndAnalyse(uid, file) {
  if (!uid) throw new Error('Tens de iniciar sessão.');
  if (!file) throw new Error('Escolhe um ficheiro primeiro.');

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`Para o plano gratuito sem Storage, usa imagens até ${MAX_FILE_SIZE_MB}MB.`);
  }

  return analyseReceiptWithGemini(file);
}

export async function saveReceipt(uid, receipt) {
  if (!uid) throw new Error('Tens de iniciar sessão.');
  const ref = collection(db, 'users', uid, 'receipts');
  const vatRates = normaliseVatRates(receipt.vatRates || [
    { rate: 6, vat: receipt.vat6 },
    { rate: 13, vat: receipt.vat13 },
    { rate: 23, vat: receipt.vat23 },
  ]);

  const payload = {
    supplier: receipt.supplier || 'Sem fornecedor',
    nif: receipt.nif || '',
    invoiceNumber: receipt.invoiceNumber || '',
    date: receipt.date || todayPt(),
    amount: asNumber(receipt.amount),
    vat: totalVat(vatRates, receipt.vat),
    vatRates,
    vat6: asNumber(receipt.vat6 ?? vatRates.find((row) => row.rate === 6)?.vat),
    vat13: asNumber(receipt.vat13 ?? vatRates.find((row) => row.rate === 13)?.vat),
    vat23: asNumber(receipt.vat23 ?? vatRates.find((row) => row.rate === 23)?.vat),
    paymentMethod: receipt.paymentMethod || 'Desconhecido',
    category: receipt.category || 'Outros',
    notes: receipt.notes || '',
    fileName: receipt.fileName || '',
    fileType: receipt.fileType || '',
    fileDataUrl: receipt.fileDataUrl || '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await addDoc(ref, payload);
  return payload;
}

export async function removeReceipt(uid, id) {
  if (!uid || !id) return;
  await deleteDoc(doc(db, 'users', uid, 'receipts', id));
}
