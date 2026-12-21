export async function onRequestPost({ request, env }) {
  try {
    const { prompt } = await request.json();

    if (!prompt || !prompt.trim()) {
      return new Response("Prompt is required", {
        status: 400
      });
    }

    if (!env.AI) {
      return new Response("AI binding is missing", {
        status: 500
      });
    }

    const result = await env.AI.run(
      "@cf/black-forest-labs/flux-1-schnell",
      {
        prompt: prompt.trim(),
        steps: 4
      }
    );

    const binary = atob(result.image);
    const bytes = Uint8Array.from(
      binary,
      c => c.charCodeAt(0)
    );

    return new Response(bytes, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "no-store"
      }
    });

  } catch (error) {
    return Response.json({
      error: error.message
    }, {
      status: 500
    });
  }
}
