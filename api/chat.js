export default async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  try {
    const { prompt, mode } = await req.json();
    const apiKey = process.env.VSEGPT_API_KEY;

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Ключ VSEGPT_API_KEY не найден в настройках Netlify!' }), { status: 500 });
    }

    const headers = {
      'Authorization': Bearer ${apiKey},
      'Content-Type': 'application/json',
      'X-Title': 'Vortex AI'
    };

    const endpoint = ['https:/', 'api.vsegpt.ru', 'v1'].join('/');

    if (mode === 'image') {
      const imgRes = await fetch(${endpoint}/images/generations, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model: 'img2img/flux-schnell', prompt, n: 1, size: '1024x1024' })
      });
      const imgData = await imgRes.json();
      const url = imgData?.data?.[0]?.url || imgData?.data?.[0]?.b64_json;
      return new Response(JSON.stringify({ type: 'image', url, reply: url ? 'Готово!' : JSON.stringify(imgData) }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let model = 'google/gemini-2.0-flash-001';
    if (mode === 'pro') model = 'openai/gpt-4o';
    if (mode === 'council') model = 'anthropic/claude-3.5-sonnet';

    const chatRes = await fetch(${endpoint}/chat/completions, {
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
    const reply = data?.choices?.[0]?.message?.content || Ответ сервера: ${JSON.stringify(data)};

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
};
