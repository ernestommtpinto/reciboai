import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import OpenAI from 'openai';
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
export const analyseReceipt = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated','Precisas de iniciar sessão.');
  const { url, mime } = request.data || {};
  if (!url) throw new HttpsError('invalid-argument','Falta o ficheiro.');
  const prompt = `Extrai dados de recibo/fatura portuguesa. Responde só JSON: supplier, nif, date YYYY-MM-DD, amount número, vat número, category, notes. Categoria curta em português europeu.`;
  const input = [{ role:'user', content:[{type:'input_text',text:prompt},{type:'input_image',image_url:url}] }];
  const response = await openai.responses.create({ model:'gpt-5.5-mini', input, text:{format:{type:'json_object'}} });
  try { return JSON.parse(response.output_text); } catch { return { supplier:'', nif:'', date:'', amount:0, vat:0, category:'Outros', notes:response.output_text }; }
});
