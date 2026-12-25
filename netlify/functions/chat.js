export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const bodyData = JSON.parse(event.body || '{}');
    const prompt = bodyData.prompt  bodyData.message  bodyData.text || '';
    const mode = bodyData.mode || 'fast';
    const apiKey = process.env.VSEGPT_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Ключ VSEGPT_API_KEY не найден в настройках Netlify!' })
      };
    }

    const headers = {
      'Authorization': Bearer ${apiKey},
      'Content-Type': 'application/json',
      'X-Title': 'Vortex AI'
    };

    const apiBase = 'https:/' + '/api.vsegpt.ru/v1';

    if (mode === 'image') {
      const imgRes = await fetch(${apiBase}/images/generations, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model: 'img2img/flux-schnell', prompt, n: 1, size: '1024x1024' })
      });
      const imgData = await imgRes.json();
      const url = imgData?.data?.[0]?.url || imgData?.data?.[0]?.b64_json;
      const msg = url ? 'Готово!' : (imgData?.error?.message || JSON.stringify(imgData));
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'image', url, reply: msg, answer: msg })
      };
    }

    let model = 'google/gemini-2.0-flash-001';
    if (mode === 'pro') model = 'openai/gpt-4o';
    if (mode === 'council') model = 'anthropic/claude-3.5-sonnet';

    const chatRes = await fetch(${apiBase}/chat/completions, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'Ты Vortex AI — мощный умный помощник. Отвечай чётко, по делу и на русском языке.' },
          { role: 'user', content: prompt }
        ]
      })
    });

    const data = await chatRes.json();
    const reply = data?.choices?.[0]?.message?.content  data?.error?.message  JSON.stringify(data);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply, answer: reply, text: reply })
    };
  } catch (e) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: e.message })
    };
  }
};
