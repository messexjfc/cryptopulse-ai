import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
const SEARCH_API_KEY = Deno.env.get("SEARCH_API_KEY"); // Brave Search or SerpAPI key (optional)

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

async function searchWeb(query: string): Promise<string> {
  if (!SEARCH_API_KEY) {
    return "";
  }

  try {
    // Using Brave Search API — swap endpoint/parsing for SerpAPI or Tavily if preferred
    const response = await fetch(
      `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=5`,
      {
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip",
          "X-Subscription-Token": SEARCH_API_KEY,
        },
      }
    );

    if (!response.ok) {
      console.error("Search API error:", response.status);
      return "";
    }

    const data = await response.json();
    const results = data.web?.results || [];
    const summaries = results
      .slice(0, 5)
      .map(
        (r: { title: string; description: string; url: string }) =>
          `- ${r.title}: ${r.description} (${r.url})`
      )
      .join("\n");

    return summaries
      ? `\n\n--- REAL-TIME WEB CONTEXT ---\n${summaries}\n--- END WEB CONTEXT ---\n\n`
      : "";
  } catch (error) {
    console.error("Search error:", error);
    return "";
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify user authentication
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      global: { headers: { Authorization: authHeader || "" } },
    });
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const {
      prompt,
      file_urls,
      response_json_schema,
      add_context_from_internet,
    } = await req.json();

    // Build the prompt with optional web context
    let fullPrompt = prompt;

    if (add_context_from_internet) {
      // Extract a search query from the prompt (first 200 chars as search context)
      const searchQuery = prompt.slice(0, 200).replace(/\n/g, " ");
      const webContext = await searchWeb(searchQuery);
      if (webContext) {
        fullPrompt = webContext + fullPrompt;
      }
    }

    if (response_json_schema) {
      fullPrompt += `\n\nYou MUST respond with valid JSON matching this schema:\n${JSON.stringify(response_json_schema, null, 2)}\n\nRespond ONLY with the JSON object, no markdown code blocks or extra text.`;
    }

    // Build messages content array for Claude API
    const content: Array<Record<string, unknown>> = [];

    // Add images if provided
    if (file_urls && file_urls.length > 0) {
      for (const url of file_urls) {
        content.push({
          type: "image",
          source: { type: "url", url },
        });
      }
    }

    // Add the text prompt
    content.push({ type: "text", text: fullPrompt });

    // Call Anthropic Claude API
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY!,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 4096,
        messages: [{ role: "user", content }],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Anthropic API error:", response.status, errorBody);
      return new Response(
        JSON.stringify({
          error: `LLM API error: ${response.status}`,
          details: errorBody,
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const result = await response.json();

    // Extract text content from Claude response
    const textContent = result.content?.find(
      (c: { type: string }) => c.type === "text"
    )?.text;

    if (!textContent) {
      return new Response(
        JSON.stringify({ error: "No text response from LLM" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Try to parse as JSON
    try {
      const parsed = JSON.parse(textContent);
      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch {
      // If the response has JSON inside markdown code blocks, extract it
      const jsonMatch = textContent.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1].trim());
          return new Response(JSON.stringify(parsed), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        } catch {
          // Fall through to raw response
        }
      }

      return new Response(
        JSON.stringify({ raw_response: textContent }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  } catch (error) {
    console.error("Edge function error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
