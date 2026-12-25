export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  var mode = req.body.mode;
  var prompt = req.body.prompt;
  var imageBase64 = req.body.imageBase64;
  var apiKey = process.env.VSEGPT_API_KEY;
  var baseUrl = 'https://' + 'api.vsegpt.ru/v1';

  if (!apiKey) return res.status(500).json({ error: 'API ключ не настроен' });

  function callAI(model, sys, userMsg) {
    return fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model,
        messages: [{ role: 'system', content: sys }, { role: 'user', content: userMsg }]
      })
    }).then(function(r) { return r.json(); });
  }

  try {
    if (mode === 'image') {
      var imgRes = await fetch(baseUrl + '/images/generations', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'flux-dev', prompt: prompt, n: 1, size: '1024x1024' })
      });
      var imgData = await imgRes.json();
      if (imgData.error) throw new Error(imgData.error.message);
      return res.status(200).json({ imageUrl: imgData.data[0].url });
    }

    if (mode === 'god' && !imageBase64) {
      var step1 = await callAI('openai/gpt-5.2', 'Ты флагманский аналитик ChatGPT 5.2. Реши задачу с максимальной логикой и точностью на русском.', prompt);
      if (step1.error) throw new Error(step1.error.message);
      var draft = step1.choices[0].message.content;

      var step2 = await callAI('anthropic/claude-4.6-sonnet', 'Ты главный эксперт Claude 4.6 Sonnet в Vortex AI. Проверь черновик от GPT-5.2, улучши код и выдай идеальный финальный ответ на русском.', 'Задача: ' + prompt + '\n\nЧерновик: ' + draft);
      if (step2.error) throw new Error(step2.error.message);
      return res.status(200).json({ reply: step2.choices[0].message.content });
    }

    var modelName = mode === 'god' ? 'anthropic/claude-4.6-sonnet' : 'google/gemini-3.0-pro';
    var sysPrompt = mode === 'translate'
      ? 'Ты профессиональный переводчик. Переведи текст максимально естественно, сохраняя сленг и смысл.'
      : 'Ты Vortex AI на базе Gemini 3.0 Pro — мощный и быстрый ИИ-помощник. Отвечай чётко на русском языке.';

    var content = imageBase64
      ? [{ type: 'text', text: prompt || 'Подробно разбери это изображение.' }, { type: 'image_url', image_url: { url: imageBase64 } }]
      : prompt;

    var chatData = await callAI(modelName, sysPrompt, content);
    if (chatData.error) throw new Error(chatData.error.message);
    return res.status(200).json({ reply: chatData.choices[0].message.content });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Ошибка сервера' });
  }
}