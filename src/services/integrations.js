import { supabase } from '@/api/supabaseClient';

/**
 * Upload a file to Supabase Storage.
 * Replaces Base44's UploadFile({ file }) integration.
 * @param {File} file - The file to upload
 * @returns {{ file_url: string }} - Public URL of the uploaded file
 */
export async function uploadFile(file) {
  const { data: { user } } = await supabase.auth.getUser();
  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).slice(2)}.${fileExt}`;

  const { data, error } = await supabase.storage
    .from('chart-images')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) throw error;

  const { data: { publicUrl } } = supabase.storage
    .from('chart-images')
    .getPublicUrl(data.path);

  return { file_url: publicUrl };
}

/**
 * Invoke an LLM via the Supabase Edge Function.
 * Replaces Base44's InvokeLLM integration.
 * @param {{ prompt: string, file_urls?: string[], response_json_schema?: object, add_context_from_internet?: boolean }} params
 * @returns {object} - Parsed JSON response from the LLM
 */
export async function invokeLLM({ prompt, file_urls, response_json_schema, add_context_from_internet }) {
  const { data: { session } } = await supabase.auth.getSession();

  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/invoke-llm`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token || ''}`,
    },
    body: JSON.stringify({
      prompt,
      file_urls,
      response_json_schema,
      add_context_from_internet,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `LLM invocation failed: ${response.status}`);
  }

  return response.json();
}
